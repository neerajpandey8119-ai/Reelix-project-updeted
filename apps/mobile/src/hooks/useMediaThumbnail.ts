import { useEffect, useState } from 'react';
import type { MediaAsset } from '@reelix/shared';
import { getCachedThumbnail, getMediaThumbnail } from '../media/thumbnails';

/**
 * Lazily resolves a grid tile's display image.
 *
 * Library ids and video frames are resolved only when a tile mounts (FlatList
 * virtualization keeps that to the visible rows). Results are cached in the
 * media service, so scrolling back is instant.
 */
export function useMediaThumbnail(asset: MediaAsset): {
  uri: string | null;
  loading: boolean;
} {
  const [uri, setUri] = useState<string | null | undefined>(() =>
    getCachedThumbnail(asset),
  );

  useEffect(() => {
    let active = true;
    const cached = getCachedThumbnail(asset);
    if (cached !== undefined) {
      setUri(cached);
      return () => {
        active = false;
      };
    }

    setUri(undefined);
    getMediaThumbnail(asset).then((result) => {
      if (active) setUri(result);
    });

    return () => {
      active = false;
    };
  }, [asset.id]);

  return {
    uri: uri ?? null,
    loading: uri === undefined,
  };
}
