/**
 * Export plan: the serialisable contract between the editor and the native
 * renderers (Media3 Transformer on Android, AVFoundation on iOS).
 *
 * The plan is fully resolved up front — clip order, trim windows, speed,
 * filters, crop, cue timings and scaled text sizes — so the native side does
 * not need to know about the draft document or the design system.
 */

import { MIN_CLIP_DURATION_MS, TRANSITION_DURATION_MS, clipSpeed } from './timeline';
import {
  exportResolutionFor,
  DEFAULT_EXPORT_SETTINGS,
  type ExportSettings,
} from './exportSettings';
import type {
  AspectRatio,
  ClipTransition,
  CropMode,
  FilterId,
  MediaAsset,
  MediaKind,
  TextAlign,
  TextAnimation,
  TextFont,
  Timeline,
  TimelineClip,
  TimelineText,
} from './types';

/** 1080p output size for every project aspect ratio (short side = 1080). */
export const EXPORT_RESOLUTIONS: Record<AspectRatio, { width: number; height: number }> = {
  '9:16': { width: 1080, height: 1920 },
  '16:9': { width: 1920, height: 1080 },
  '1:1': { width: 1080, height: 1080 },
  '4:5': { width: 1080, height: 1350 },
};

export const EXPORT_FRAME_RATE = 30;

/** Text sizes in the document are authored against a 390 pt-wide frame. */
export const EXPORT_TEXT_REFERENCE_WIDTH = 390;

/**
 * Text animation timings, mirrored by the preview and the native canvas
 * renderer. Kept in the plan so both sides read the same numbers.
 */
export interface ExportTextAnimationSettings {
  fadeMs: number;
  popMs: number;
  popFadeMs: number;
  typewriterRevealFraction: number;
  typewriterMinMs: number;
}

export const EXPORT_TEXT_ANIMATION: ExportTextAnimationSettings = {
  fadeMs: 300,
  popMs: 260,
  popFadeMs: 120,
  typewriterRevealFraction: 0.6,
  typewriterMinMs: 400,
};

export interface ExportClip {
  id: string;
  assetId: string;
  /** Resolved media URI: `content://` on Android gallery media, `file://` on imports. */
  uri: string;
  kind: MediaKind;
  /** Timeline start/end, milliseconds. */
  startMs: number;
  endMs: number;
  /** Trim window inside the source asset, milliseconds. */
  trimInMs: number;
  trimOutMs: number;
  speed: number;
  filter: FilterId;
  crop: CropMode;
  transition: ClipTransition;
  /** Entrance-transition window on the project timeline. */
  transitionStartMs: number;
  transitionEndMs: number;
}

export interface ExportText {
  id: string;
  text: string;
  startMs: number;
  endMs: number;
  font: TextFont;
  color: string;
  animation: TextAnimation;
  align: TextAlign;
  x: number;
  y: number;
  /** Font size already scaled to the output width. */
  fontSizePx: number;
}

export interface ExportPlan {
  version: 1;
  aspectRatio: AspectRatio;
  width: number;
  height: number;
  frameRate: number;
  durationMs: number;
  clips: ExportClip[];
  texts: ExportText[];
  textAnimation: ExportTextAnimationSettings;
  transitionDurationMs: number;
  /** Output settings chosen for this render. */
  settings: ExportSettings;
  /** Music is UI-only until the audio step; clip audio is preserved. */
  includesTimelineAudio: false;
}

export type ExportPlanIssueCode =
  | 'empty-timeline'
  | 'missing-media'
  | 'invalid-clip'
  | 'invalid-text';

export interface ExportPlanIssue {
  code: ExportPlanIssueCode;
  message: string;
  clipId?: string;
  textId?: string;
}

export interface ExportPlanResult {
  plan: ExportPlan | null;
  issues: ExportPlanIssue[];
}

function toExportText(text: TimelineText, outputWidth: number): ExportText {
  return {
    id: text.id,
    text: text.text,
    startMs: text.startMs,
    endMs: text.endMs,
    font: text.font,
    color: text.color,
    animation: text.animation,
    align: text.align,
    x: text.x,
    y: text.y,
    fontSizePx: Math.max(1, Math.round(text.fontSize * (outputWidth / EXPORT_TEXT_REFERENCE_WIDTH))),
  };
}

function toExportClip(
  clip: TimelineClip,
  asset: MediaAsset,
  transitionDurationMs: number,
): ExportClip {
  return {
    id: clip.id,
    assetId: clip.assetId,
    uri: asset.uri,
    kind: asset.kind,
    startMs: clip.startMs,
    endMs: clip.endMs,
    trimInMs: clip.trimInMs,
    trimOutMs: clip.trimOutMs,
    speed: clipSpeed(clip),
    filter: clip.filter ?? 'none',
    crop: clip.crop ?? 'fit',
    transition: clip.transition ?? 'none',
    transitionStartMs: clip.startMs,
    transitionEndMs: Math.min(clip.endMs, clip.startMs + transitionDurationMs),
  };
}

/**
 * Validates a timeline against its media and produces the export plan.
 *
 * Every issue is collected so the UI can explain what is missing instead of
 * failing mid-render. `timeline` is expected to be normalised already; clips
 * are still re-checked because persisted drafts may be older than the schema.
 */
export function buildExportPlan(
  timeline: Timeline,
  mediaById: ReadonlyMap<string, MediaAsset>,
  settings: ExportSettings = DEFAULT_EXPORT_SETTINGS,
): ExportPlanResult {
  const issues: ExportPlanIssue[] = [];
  const dims = exportResolutionFor(timeline.aspectRatio, settings.resolution);

  if (timeline.clips.length === 0) {
    issues.push({
      code: 'empty-timeline',
      message: 'Add at least one clip before exporting.',
    });
  }

  const clips: ExportClip[] = [];

  for (const clip of timeline.clips) {
    const asset = mediaById.get(clip.assetId);

    if (!asset) {
      issues.push({
        code: 'missing-media',
        message: 'A clip is missing its source media. Re-import it and try again.',
        clipId: clip.id,
      });
      continue;
    }

    if (!asset.uri || asset.uri.trim().length === 0) {
      issues.push({
        code: 'missing-media',
        message: 'A clip’s media could not be resolved on this device.',
        clipId: clip.id,
      });
      continue;
    }

    if (clip.endMs <= clip.startMs) {
      issues.push({
        code: 'invalid-clip',
        message: 'A clip is shorter than one frame.',
        clipId: clip.id,
      });
      continue;
    }

    if (asset.kind === 'video' && clip.trimOutMs <= clip.trimInMs) {
      issues.push({
        code: 'invalid-clip',
        message: 'A video clip has an empty trim window.',
        clipId: clip.id,
      });
      continue;
    }

    clips.push(toExportClip(clip, asset, TRANSITION_DURATION_MS));
  }

  if (issues.length > 0) {
    return { plan: null, issues };
  }

  const durationMs = clips.reduce((max, clip) => Math.max(max, clip.endMs), 0);

  const texts = (timeline.texts ?? [])
    .map((text) => {
      // If an overlay starts at/after the rendered video end (e.g. the user
      // added it with the playhead at the end), pull it back so it renders over
      // the final frames instead of being dropped from export.
      if (durationMs > 0 && text.startMs >= durationMs) {
        const lengthMs = Math.max(
          MIN_CLIP_DURATION_MS,
          Math.min(text.endMs - text.startMs, durationMs),
        );
        const endMs = durationMs;
        return { ...text, startMs: Math.max(0, endMs - lengthMs), endMs };
      }
      // Keep overlays inside the rendered range; the composition ends at the
      // last clip, so anything beyond it would never be drawn.
      if (durationMs > 0 && text.endMs > durationMs) {
        return { ...text, endMs: durationMs };
      }
      return text;
    })
    .filter((text) => text.endMs > text.startMs && text.startMs < durationMs && text.endMs > 0)
    .map((text) => toExportText(text, dims.width));

  return {
    plan: {
      version: 1,
      aspectRatio: timeline.aspectRatio,
      width: dims.width,
      height: dims.height,
      frameRate: settings.frameRate,
      durationMs,
      clips,
      texts,
      textAnimation: EXPORT_TEXT_ANIMATION,
      transitionDurationMs: TRANSITION_DURATION_MS,
      includesTimelineAudio: false,
      settings,
    },
    issues: [],
  };
}

/** Safe, human-readable output name for the cache file and the gallery. */
export function exportFileName(title: string, now: number = Date.now()): string {
  const slug = title
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);

  return `${slug || 'reelix-export'}-${now}.mp4`;
}
