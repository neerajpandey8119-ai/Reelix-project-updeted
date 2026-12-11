import * as VideoThumbnails from 'expo-video-thumbnails';
import { Asset } from 'expo-media-library';
import type { MediaAsset } from '@reelix/shared';

/**
 * Media URIs and thumbnails, with a small concurrency cap.
 *
 * `expo-video-thumbnails` is deprecated in SDK 58 in favour of
 * `expo-video`'s `generateThumbnailsAsync`, but that API only returns an
 * in-memory native image and cannot be cached to disk. A gallery grid needs
 * cheap, persistent JPEGs, so we keep using the thumbnail module until the
 * video API gains a file-export path (or we move to a custom native module).
 *
 * TODO(SDK 59): migrate to `expo-video` thumbnails (or a native module) before
 * `expo-video-thumbnails` is removed.
 */
const MAX_CONCURRENT = 3;
const THUMB_QUALITY = 0.55;
const THUMB_TIMEOUT_MS = 8_000;

/** Resolved display URI (images) or generated thumbnail file URI (videos). */
const cache = new Map<string, string | null>();
const inFlight = new Map<string, Promise<string | null>>();

let running = 0;
const waiting: Array<() => void> = [];

async function withSlot<T>(task: () => Promise<T>): Promise<T> {
  if (running >= MAX_CONCURRENT) {
    await new Promise<void>((resolve) => waiting.push(resolve));
  }

  running += 1;
  try {
    return await task();
  } finally {
    running -= 1;
    waiting.shift()?.();
  }
}

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('Thumbnail timed out')), ms);
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (error: unknown) => {
        clearTimeout(timer);
        reject(error);
      },
    );
  });
}

/**
 * Library asset ids are not always displayable:
 * - Android: the id is a `content://` URI and works directly.
 * - iOS: the id is a PHAsset identifier, so `getUri()` must resolve a file.
 * Files imported through the document picker already point at app storage.
 */
export async function resolveDisplayUri(asset: MediaAsset): Promise<string> {
  if (asset.source !== 'library') return asset.uri;
  if (asset.uri.startsWith('file://')) return asset.uri;

  return new Asset(asset.libraryAssetId ?? asset.id).getUri();
}

export function getCachedThumbnail(asset: MediaAsset): string | null | undefined {
  return cache.get(asset.id);
}

export async function getMediaThumbnail(asset: MediaAsset): Promise<string | null> {
  const cached = cache.get(asset.id);
  if (cached !== undefined) return cached;

  const pending = inFlight.get(asset.id);
  if (pending) return pending;

  const request = withSlot(async () => {
    try {
      if (asset.kind === 'image') {
        const uri = await resolveDisplayUri(asset);
        cache.set(asset.id, uri);
        return uri;
      }

      const source = await resolveDisplayUri(asset);
      const time = asset.durationMs > 1_500 ? 800 : 0;

      const result = await withTimeout(
        VideoThumbnails.getThumbnailAsync(source, {
          time,
          quality: THUMB_QUALITY,
        }),
        THUMB_TIMEOUT_MS,
      );

      cache.set(asset.id, result.uri);
      return result.uri;
    } catch (error) {
      console.warn('[media] thumbnail failed', asset.filename, error);
      // Cache the failure so a broken clip does not retry on every scroll.
      cache.set(asset.id, null);
      return null;
    } finally {
      inFlight.delete(asset.id);
    }
  });

  inFlight.set(asset.id, request);
  return request;
}

/**
 * Resolves a library asset to a durable file URI before it is written into a
 * project draft, so a draft still opens if the gallery entry moves.
 */
export async function resolveAssetForProject(asset: MediaAsset): Promise<MediaAsset> {
  if (asset.source !== 'library') return asset;

  try {
    const uri = await resolveDisplayUri(asset);
    return { ...asset, uri };
  } catch (error) {
    console.warn('[media] could not resolve asset uri', asset.filename, error);
    return asset;
  }
}
