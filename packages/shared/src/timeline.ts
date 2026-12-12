/**
 * Timeline maths shared by the editor UI, the preview player and (later) the
 * native exporters. Everything here is pure so it can be reused on the web and
 * tested without React Native.
 */

import {
  DEFAULT_IMAGE_DURATION_MS,
  type AspectRatio,
  type ClipTransition,
  type CropMode,
  type FilterId,
  type Timeline,
  type TimelineAudio,
  type TimelineClip,
  type TimelineText,
} from './types';

/** Shortest clip the UI will create while trimming or splitting. */
export const MIN_CLIP_DURATION_MS = 300;
export const DEFAULT_TEXT_DURATION_MS = 3_000;
export const MIN_SPEED = 0.2;
export const MAX_SPEED = 10;
/** Entrance-transition length used by the preview and the future exporter. */
export const TRANSITION_DURATION_MS = 450;

/** Width ÷ height for each project aspect ratio. */
export const ASPECT_RATIO_VALUE: Record<AspectRatio, number> = {
  '9:16': 9 / 16,
  '16:9': 16 / 9,
  '1:1': 1,
  '4:5': 4 / 5,
};

export function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

export function createTimelineId(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
}

export function clipSpeed(clip: TimelineClip): number {
  const speed = clip.speed ?? 1;
  if (!Number.isFinite(speed) || speed <= 0) return 1;
  return clamp(speed, MIN_SPEED, MAX_SPEED);
}

/** Seconds of source media inside the trim window. */
export function clipSourceDurationMs(clip: TimelineClip): number {
  return Math.max(0, clip.trimOutMs - clip.trimInMs);
}

/** Length the clip occupies on the project timeline (speed-adjusted). */
export function clipDurationMs(clip: TimelineClip): number {
  return clipSourceDurationMs(clip) / clipSpeed(clip);
}

/**
 * Lays clips out back-to-back in array order. The video track is gapless in
 * Phase 0; the array order is the edit order.
 */
export function reflowVideoClips(clips: TimelineClip[]): TimelineClip[] {
  let cursor = 0;

  return clips.map((clip) => {
    const duration = clipDurationMs(clip);
    const next: TimelineClip = {
      ...clip,
      speed: clipSpeed(clip),
      startMs: cursor,
      endMs: cursor + duration,
    };
    cursor += duration;
    return next;
  });
}

export function timelineDurationMs(timeline: Timeline): number {
  const clipEnd = timeline.clips.reduce((max, clip) => Math.max(max, clip.endMs), 0);
  const textEnd = (timeline.texts ?? []).reduce((max, text) => Math.max(max, text.endMs), 0);
  const audioEnd = (timeline.audio ?? []).reduce((max, audio) => Math.max(max, audio.endMs), 0);
  return Math.max(clipEnd, textEnd, audioEnd);
}

export function normalizeText(text: TimelineText): TimelineText {
  const startMs = Math.max(0, text.startMs);
  const endMs = Math.max(startMs + MIN_CLIP_DURATION_MS, text.endMs);

  return {
    ...text,
    text: text.text.slice(0, 240),
    startMs,
    endMs,
    x: clamp(text.x, 0, 1),
    y: clamp(text.y, 0, 1),
    fontSize: clamp(text.fontSize, 10, 96),
  };
}

export function normalizeAudio(audio: TimelineAudio): TimelineAudio {
  const startMs = Math.max(0, audio.startMs);
  const endMs = Math.max(startMs + MIN_CLIP_DURATION_MS, audio.endMs);

  return {
    ...audio,
    startMs,
    endMs,
    trimInMs: Math.max(0, audio.trimInMs),
    volume: clamp(audio.volume, 0, 1),
  };
}

/**
 * Repairs a persisted timeline: valid trims/speeds, gapless video order,
 * text/audio guards and a duration that matches the content.
 */
export function normalizeTimeline(timeline: Timeline): Timeline {
  const clips = reflowVideoClips(
    timeline.clips
      .filter((clip) => clip.trimOutMs > clip.trimInMs && clipDurationMs(clip) >= 1)
      .map((clip) => ({
        ...clip,
        speed: clipSpeed(clip),
        trimInMs: Math.max(0, clip.trimInMs),
      })),
  );

  const texts = (timeline.texts ?? [])
    .map(normalizeText)
    .sort((a, b) => a.startMs - b.startMs);
  const audio = (timeline.audio ?? [])
    .map(normalizeAudio)
    .sort((a, b) => a.startMs - b.startMs);

  const next: Timeline = {
    ...timeline,
    version: 1,
    clips,
    texts,
    audio,
    durationMs: 0,
  };

  return { ...next, durationMs: timelineDurationMs(next) };
}

/** Video clip under the playhead. */
export function clipAtTime(clips: TimelineClip[], timeMs: number): TimelineClip | null {
  return clips.find((clip) => timeMs >= clip.startMs && timeMs < clip.endMs) ?? null;
}

/** Text overlays visible at the playhead. */
export function textsAtTime(
  texts: TimelineText[] | undefined,
  timeMs: number,
): TimelineText[] {
  if (!texts || texts.length === 0) return [];
  return texts.filter((text) => timeMs >= text.startMs && timeMs < text.endMs);
}

export function audioAtTime(
  audio: TimelineAudio[] | undefined,
  timeMs: number,
): TimelineAudio | null {
  if (!audio || audio.length === 0) return null;
  return audio.find((track) => timeMs >= track.startMs && timeMs < track.endMs) ?? null;
}

/** Splits the clip under `atMs` into two independent trim windows. */
export function splitTimelineAt(
  timeline: Timeline,
  clipId: string,
  atMs: number,
): { timeline: Timeline; newClipId: string } | null {
  const index = timeline.clips.findIndex((clip) => clip.id === clipId);
  if (index === -1) return null;

  const clip = timeline.clips[index];
  const localMs = atMs - clip.startMs;
  const minLocal = MIN_CLIP_DURATION_MS;
  const maxLocal = clipDurationMs(clip) - MIN_CLIP_DURATION_MS;

  if (localMs < minLocal || localMs > maxLocal) return null;

  const splitSourceMs = clip.trimInMs + localMs * clipSpeed(clip);
  const first: TimelineClip = { ...clip, trimOutMs: splitSourceMs };
  const second: TimelineClip = {
    ...clip,
    id: createTimelineId('clip'),
    trimInMs: splitSourceMs,
  };

  const clips = reflowVideoClips([
    ...timeline.clips.slice(0, index),
    first,
    second,
    ...timeline.clips.slice(index + 1),
  ]);

  return {
    timeline: normalizeTimeline({ ...timeline, clips }),
    newClipId: second.id,
  };
}

/** Applies a new trim window, clamped to the source length. */
export function trimTimelineClip(
  timeline: Timeline,
  clipId: string,
  trimInMs: number,
  trimOutMs: number,
  sourceDurationMs: number,
): Timeline {
  const sourceMax = Math.max(sourceDurationMs, MIN_CLIP_DURATION_MS);
  let nextIn = clamp(trimInMs, 0, Math.max(0, sourceMax - MIN_CLIP_DURATION_MS));
  let nextOut = clamp(trimOutMs, nextIn + MIN_CLIP_DURATION_MS, sourceMax);

  if (nextOut - nextIn < MIN_CLIP_DURATION_MS) {
    nextIn = Math.max(0, nextOut - MIN_CLIP_DURATION_MS);
  }

  const clips = reflowVideoClips(
    timeline.clips.map((clip) =>
      clip.id === clipId ? { ...clip, trimInMs: nextIn, trimOutMs: nextOut } : clip,
    ),
  );

  return normalizeTimeline({ ...timeline, clips });
}

/** Moves a clip earlier/later in the edit order. */
export function moveClipBy(
  timeline: Timeline,
  clipId: string,
  offset: number,
): Timeline {
  const index = timeline.clips.findIndex((clip) => clip.id === clipId);
  if (index === -1) return timeline;

  const target = clamp(index + offset, 0, timeline.clips.length - 1);
  if (target === index) return timeline;

  const clips = [...timeline.clips];
  const [clip] = clips.splice(index, 1);
  clips.splice(target, 0, clip);

  return normalizeTimeline({ ...timeline, clips: reflowVideoClips(clips) });
}

/**
 * Where a dragged clip would land. `centerMs` is the dragged clip's centre on
 * the timeline; the result is the insertion index among the other clips.
 * Pure and shared with the drag gesture so it can be unit-tested.
 */
export function clipInsertIndex(
  clips: TimelineClip[],
  fromIndex: number,
  centerMs: number,
): number {
  const from = clamp(Math.round(fromIndex), 0, clips.length - 1);
  if (clips.length === 0 || fromIndex < 0 || fromIndex >= clips.length) return from;

  const remaining = clips.filter((_, index) => index !== fromIndex);

  for (let index = 0; index < remaining.length; index += 1) {
    const middle = (remaining[index].startMs + remaining[index].endMs) / 2;
    if (centerMs < middle) return index;
  }

  return remaining.length;
}

/** Moves a clip to a new index (as returned by `clipInsertIndex`). */
export function moveClipTo(
  timeline: Timeline,
  clipId: string,
  toIndex: number,
): Timeline {
  const index = timeline.clips.findIndex((clip) => clip.id === clipId);
  if (index === -1) return timeline;

  const target = clamp(Math.round(toIndex), 0, timeline.clips.length - 1);
  if (target === index) return timeline;

  const clips = [...timeline.clips];
  const [clip] = clips.splice(index, 1);
  clips.splice(target, 0, clip);

  return normalizeTimeline({ ...timeline, clips: reflowVideoClips(clips) });
}

export function duplicateTimelineClip(timeline: Timeline, clipId: string): Timeline {
  const index = timeline.clips.findIndex((clip) => clip.id === clipId);
  if (index === -1) return timeline;

  const copy: TimelineClip = {
    ...timeline.clips[index],
    id: createTimelineId('clip'),
  };
  const clips = [...timeline.clips];
  clips.splice(index + 1, 0, copy);

  return normalizeTimeline({ ...timeline, clips: reflowVideoClips(clips) });
}

export function removeTimelineClip(timeline: Timeline, clipId: string): Timeline {
  return normalizeTimeline({
    ...timeline,
    clips: reflowVideoClips(timeline.clips.filter((clip) => clip.id !== clipId)),
  });
}

export function setClipSpeed(timeline: Timeline, clipId: string, speed: number): Timeline {
  const nextSpeed = clamp(speed, MIN_SPEED, MAX_SPEED);
  const clips = reflowVideoClips(
    timeline.clips.map((clip) =>
      clip.id === clipId ? { ...clip, speed: nextSpeed } : clip,
    ),
  );
  return normalizeTimeline({ ...timeline, clips });
}

export function setClipFilter(timeline: Timeline, clipId: string, filter: FilterId): Timeline {
  return normalizeTimeline({
    ...timeline,
    clips: timeline.clips.map((clip) =>
      clip.id === clipId ? { ...clip, filter } : clip,
    ),
  });
}

export function setClipCrop(timeline: Timeline, clipId: string, crop: CropMode): Timeline {
  return normalizeTimeline({
    ...timeline,
    clips: timeline.clips.map((clip) =>
      clip.id === clipId ? { ...clip, crop } : clip,
    ),
  });
}

export function setClipTransition(
  timeline: Timeline,
  clipId: string,
  transition: ClipTransition,
): Timeline {
  return normalizeTimeline({
    ...timeline,
    clips: timeline.clips.map((clip) =>
      clip.id === clipId ? { ...clip, transition } : clip,
    ),
  });
}

/**
 * 0 → 1 progress through the clip's entrance transition at `timeMs`. Returns 1
 * once the transition has finished (or when the clip has none).
 */
export function clipTransitionProgress(
  clip: TimelineClip,
  timeMs: number,
  durationMs = TRANSITION_DURATION_MS,
): number {
  if (!clip.transition || clip.transition === 'none') return 1;
  const local = timeMs - clip.startMs;
  if (local <= 0) return 0;
  return clamp(local / Math.max(1, durationMs), 0, 1);
}

export function upsertText(timeline: Timeline, text: TimelineText): Timeline {
  const texts = timeline.texts ?? [];
  const exists = texts.some((item) => item.id === text.id);
  const next = exists
    ? texts.map((item) => (item.id === text.id ? text : item))
    : [...texts, text];

  return normalizeTimeline({
    ...timeline,
    texts: next.sort((a, b) => a.startMs - b.startMs),
  });
}

export function removeText(timeline: Timeline, textId: string): Timeline {
  return normalizeTimeline({
    ...timeline,
    texts: (timeline.texts ?? []).filter((text) => text.id !== textId),
  });
}

/** The demo uses a single music bed, so setting audio replaces the track. */
export function setTimelineAudio(
  timeline: Timeline,
  audio: TimelineAudio | null,
): Timeline {
  return normalizeTimeline({ ...timeline, audio: audio ? [audio] : [] });
}

export function removeTimelineAudio(timeline: Timeline): Timeline {
  return normalizeTimeline({ ...timeline, audio: [] });
}

/** Builds a text overlay at a sensible default position and length. */
export function createTextOverlay(input: {
  startMs: number;
  durationMs?: number;
  text?: string;
  y?: number;
}): TimelineText {
  const startMs = Math.max(0, input.startMs);
  return {
    id: createTimelineId('text'),
    text: input.text ?? 'Your text',
    startMs,
    endMs: startMs + (input.durationMs ?? DEFAULT_TEXT_DURATION_MS),
    font: 'clean',
    color: '#FFFFFF',
    animation: 'none',
    align: 'center',
    x: 0.5,
    y: input.y ?? 0.78,
    fontSize: 28,
  };
}

/** A still's natural timeline length. */
export function stillDurationMs(): number {
  return DEFAULT_IMAGE_DURATION_MS;
}
