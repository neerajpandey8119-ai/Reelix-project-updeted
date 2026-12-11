/**
 * Shared domain types. The timeline document is the contract between the RN
 * timeline UI, the preview player and the native exporters (Media3 / AVFoundation).
 */

export type AspectRatio = '9:16' | '16:9' | '1:1' | '4:5';

export const ASPECT_RATIOS: AspectRatio[] = ['9:16', '16:9', '1:1', '4:5'];

export type MediaKind = 'video' | 'image';

/** Where the media came from: the device gallery or a file provider (SD/USB). */
export type MediaSource = 'library' | 'files';

/** A source clip/photo imported into a project. */
export interface MediaAsset {
  /** Stable id: media-library asset id, or the file URI for picker imports. */
  id: string;
  kind: MediaKind;
  /** Playable/displayable URI. */
  uri: string;
  filename: string;
  /** Source duration; 0 for stills. */
  durationMs: number;
  width: number;
  height: number;
  source: MediaSource;
  /** Media-library identifier, used to re-resolve the URI on a later launch. */
  libraryAssetId?: string;
  createdAt?: number;
  sizeBytes?: number;
}

/** Stills sit on the timeline for this long by default. */
export const DEFAULT_IMAGE_DURATION_MS = 3_000;

export type TrackKind = 'video' | 'overlay' | 'text' | 'audio';

/** A clip placed on a track. Times are milliseconds on the project timeline. */
export interface TimelineClip {
  id: string;
  assetId: string;
  track: TrackKind;
  /** Start of the clip on the project timeline. */
  startMs: number;
  /** End of the clip on the project timeline. */
  endMs: number;
  /** Trim in-point inside the source asset. */
  trimInMs: number;
  /** Trim out-point inside the source asset. */
  trimOutMs: number;
}

/** Versioned timeline document. Bump `version` when the shape changes. */
export interface Timeline {
  version: 1;
  aspectRatio: AspectRatio;
  durationMs: number;
  clips: TimelineClip[];
}

export type PlanId = 'free' | 'monthly' | 'yearly' | 'lifetime';

export interface User {
  id: string;
  name: string;
  email: string;
  phone?: string;
  isGuest: boolean;
}

/** A local project draft. Originals stay on the device by default. */
export interface Draft {
  id: string;
  title: string;
  aspectRatio: AspectRatio;
  durationMs: number;
  timeline: Timeline;
  /** Source media imported into this project, in timeline order. */
  media: MediaAsset[];
  createdAt: number;
  updatedAt: number;
}
