import { Image, Platform } from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
import { Directory, File, Paths } from 'expo-file-system';
import { createVideoPlayer } from 'expo-video';
import {
  DEFAULT_IMAGE_DURATION_MS,
  type MediaAsset,
} from '@reelix/shared';

const MEDIA_DIR = new Directory(Paths.document, 'reelix-media');
const VIDEO_EXTENSIONS = /\.(mp4|m4v|mov|webm|mkv|3gp|avi|ts)$/i;
const PROBE_TIMEOUT_MS = 10_000;

function ensureMediaDir(): void {
  if (!MEDIA_DIR.exists) {
    MEDIA_DIR.create({ intermediates: true, idempotent: true });
  }
}

/** Copies a picker cache file into app storage so drafts outlive the cache. */
function persistPickedFile(asset: DocumentPicker.DocumentPickerAsset): string {
  try {
    ensureMediaDir();

    const safeName =
      asset.name.replace(/[^\w.\-]+/g, '_').replace(/^_+/, '').slice(-90) || 'import';
    const target = new File(
      MEDIA_DIR,
      `${Date.now()}-${Math.random().toString(36).slice(2, 7)}-${safeName}`,
    );
    const source = new File(asset.uri);
    source.moveSync(target, { overwrite: true });
    return target.uri;
  } catch (error) {
    console.warn('[files] could not persist import, using cache copy', error);
    return asset.uri;
  }
}

function getImageSize(uri: string): Promise<{ width: number; height: number }> {
  return new Promise((resolve) => {
    Image.getSize(
      uri,
      (width, height) => resolve({ width, height }),
      () => resolve({ width: 0, height: 0 }),
    );
  });
}

/**
 * Probes a video file for duration and dimensions using a throwaway player.
 * Used for files imported from outside the gallery (SD card, USB, Downloads).
 */
export async function probeVideo(
  uri: string,
): Promise<{ durationMs: number; width: number; height: number }> {
  const player = createVideoPlayer(uri);

  try {
    if (player.status === 'error') throw new Error('Video could not be opened');

    if (player.status !== 'readyToPlay') {
      await new Promise<void>((resolve, reject) => {
        let timer: ReturnType<typeof setTimeout> | null = null;

        const finish = (error?: Error) => {
          if (timer) clearTimeout(timer);
          subscription.remove();
          if (error) reject(error);
          else resolve();
        };

        const subscription = player.addListener('statusChange', ({ status, error }) => {
          if (status === 'readyToPlay') finish();
          else if (status === 'error')
            finish(new Error(error?.message ?? 'Video could not be opened'));
        });

        timer = setTimeout(() => finish(new Error('Video probe timed out')), PROBE_TIMEOUT_MS);
      });
    }

    const size = player.videoTrack?.size;

    return {
      durationMs: Math.max(0, Math.round(player.duration * 1000)),
      width: size?.width ?? 0,
      height: size?.height ?? 0,
    };
  } finally {
    player.release();
  }
}

/**
 * Opens the system file browser (Android SAF / iOS Files), which is also how
 * users reach SD cards, USB drives and cloud providers. Picked media is moved
 * into app storage so it remains available after a restart.
 */
export async function pickMediaFiles(): Promise<MediaAsset[]> {
  const result = await DocumentPicker.getDocumentAsync({
    type: ['video/*', 'image/*'],
    multiple: true,
    copyToCacheDirectory: true,
  });

  if (result.canceled) return [];

  const assets: MediaAsset[] = [];

  for (const file of result.assets) {
    const isVideo =
      (file.mimeType ?? '').startsWith('video/') || VIDEO_EXTENSIONS.test(file.name);

    try {
      const uri = persistPickedFile(file);

      if (isVideo) {
        const probe = await probeVideo(uri);
        assets.push({
          id: uri,
          kind: 'video',
          uri,
          filename: file.name,
          durationMs: probe.durationMs,
          width: probe.width,
          height: probe.height,
          source: 'files',
          createdAt: Date.now(),
          sizeBytes: file.size,
        });
      } else {
        const size = await getImageSize(uri);
        assets.push({
          id: uri,
          kind: 'image',
          uri,
          filename: file.name,
          durationMs: DEFAULT_IMAGE_DURATION_MS,
          width: size.width,
          height: size.height,
          source: 'files',
          createdAt: Date.now(),
          sizeBytes: file.size,
        });
      }
    } catch (error) {
      console.warn('[files] skipped import', file.name, error);
    }
  }

  return assets;
}

/** True when the platform file browser can reach external storage. */
export const canBrowseExternalStorage = Platform.OS === 'android' || Platform.OS === 'ios';
