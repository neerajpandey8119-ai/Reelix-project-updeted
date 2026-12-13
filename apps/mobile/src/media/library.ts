import {
  AssetField,
  MediaType,
  Query,
  getPermissionsAsync,
  requestPermissionsAsync,
  type PermissionResponse,
} from 'expo-media-library';
import type { MediaAsset, MediaKind } from '@reelix/shared';

/** Gallery page size. The picker is ordered newest-first. */
export const LIBRARY_LIMIT = 300;

/** Only ask for the media we actually edit (no audio/music permissions). */
const GRANULAR_PERMISSIONS = ['photo', 'video'] as const;

export function getMediaPermission(): Promise<PermissionResponse> {
  return getPermissionsAsync(false, [...GRANULAR_PERMISSIONS]);
}

export function requestMediaPermission(): Promise<PermissionResponse> {
  return requestPermissionsAsync(false, [...GRANULAR_PERMISSIONS]);
}

function toMediaAsset(row: {
  id: string;
  filename: string | null;
  width: number | null;
  height: number | null;
  duration: number | null;
  creationTime: number | null;
  mediaType: MediaType;
}): MediaAsset {
  const kind: MediaKind = row.mediaType === MediaType.VIDEO ? 'video' : 'image';

  return {
    id: row.id,
    kind,
    // The library id is a `content://` URI on Android and displayable directly.
    // On iOS it is a PHAsset identifier, resolved lazily by the thumbnail hook.
    uri: row.id,
    filename: row.filename ?? (kind === 'video' ? 'Video' : 'Photo'),
    // The SDK 58 `Query` metadata returns MediaStore's DURATION column, which
    // is already in milliseconds (unlike `Asset.getDuration()`, in seconds).
    durationMs: kind === 'video' ? Math.max(0, Math.round(row.duration ?? 0)) : 0,
    width: row.width ?? 0,
    height: row.height ?? 0,
    source: 'library',
    libraryAssetId: row.id,
    createdAt: row.creationTime ? row.creationTime * 1000 : undefined,
  };
}

/**
 * Reads the newest photos and videos from the device library.
 *
 * `exeForMetadata` is used instead of resolving every file URI up front: on iOS
 * `getUri()` may export slow-motion/edited assets, which is far too expensive
 * for a grid. URIs are resolved lazily only for tiles that need them.
 *
 * The SDK 58 query builder has no "in" filter, so photos and videos are fetched
 * with two queries and merged into one newest-first list.
 */
export async function loadLibraryMedia(limit = LIBRARY_LIMIT): Promise<MediaAsset[]> {
  const [videos, photos] = await Promise.all([
    new Query()
      .eq(AssetField.MEDIA_TYPE, MediaType.VIDEO)
      .orderBy({ key: AssetField.CREATION_TIME, ascending: false })
      .limit(limit)
      .exeForMetadata(),
    new Query()
      .eq(AssetField.MEDIA_TYPE, MediaType.IMAGE)
      .orderBy({ key: AssetField.CREATION_TIME, ascending: false })
      .limit(limit)
      .exeForMetadata(),
  ]);

  return [...videos, ...photos]
    .sort((a, b) => (b.creationTime ?? 0) - (a.creationTime ?? 0))
    .slice(0, limit)
    .map(toMediaAsset);
}
