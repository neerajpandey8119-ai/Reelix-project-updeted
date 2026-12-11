/**
 * Shared domain types. The timeline document is the contract between the RN
 * timeline UI, the preview player and the native exporters (Media3 / AVFoundation).
 */

export type AspectRatio = '9:16' | '16:9' | '1:1' | '4:5';

export const ASPECT_RATIOS: AspectRatio[] = ['9:16', '16:9', '1:1', '4:5'];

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
  createdAt: number;
  updatedAt: number;
}
