/**
 * Export settings: resolution, frame rate and quality chosen by the user.
 * Stored per-app and threaded into the export plan so the native renderer
 * knows the target output. The native renderer renders the short side at the
 * chosen resolution (720p / 1080p verified; 4K accepted by the plan and
 * applied when the device and renderer support it).
 */

import type { AspectRatio } from './types';

export type ExportQuality = 'draft' | 'standard' | 'high';
export type ExportFrameRate = 24 | 30 | 60;

export interface ExportSettings {
  /** Short side of the output in pixels: 720, 1080 or 2160 (4K). */
  resolution: '720p' | '1080p' | '4K';
  frameRate: ExportFrameRate;
  quality: ExportQuality;
}

export const DEFAULT_EXPORT_SETTINGS: ExportSettings = {
  resolution: '1080p',
  frameRate: 30,
  quality: 'standard',
};

/** Short-side pixel target for each resolution preset. */
export const RESOLUTION_SHORT_SIDE: Record<
  ExportSettings['resolution'],
  number
> = {
  '720p': 720,
  '1080p': 1080,
  '4K': 2160,
};

export const RESOLUTION_LABELS: Record<ExportSettings['resolution'], string> = {
  '720p': '720p HD',
  '1080p': '1080p Full HD',
  '4K': '4K UHD',
};

export const FRAME_RATE_LABELS: Record<ExportFrameRate, string> = {
  24: '24 fps',
  30: '30 fps',
  60: '60 fps',
};

export const QUALITY_LABELS: Record<ExportQuality, string> = {
  draft: 'Draft (fast)',
  standard: 'Standard',
  high: 'High quality',
};

const ASPECT_RATIO_VALUE: Record<AspectRatio, number> = {
  '9:16': 9 / 16,
  '16:9': 16 / 9,
  '1:1': 1,
  '4:5': 4 / 5,
};

/**
 * Output dimensions for a project aspect ratio and resolution preset.
 * The short side matches the preset; the long side follows the aspect ratio.
 */
export function exportResolutionFor(
  aspectRatio: AspectRatio,
  resolution: ExportSettings['resolution'],
): { width: number; height: number } {
  const ratio = ASPECT_RATIO_VALUE[aspectRatio];
  const shortSide = RESOLUTION_SHORT_SIDE[resolution];
  const isPortrait = ratio < 1;
  const short = shortSide;
  const long = Math.round(short / ratio);
  return isPortrait ? { width: short, height: long } : { width: long, height: short };
}
