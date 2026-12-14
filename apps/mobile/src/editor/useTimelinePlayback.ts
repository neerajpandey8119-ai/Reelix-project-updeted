import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useVideoPlayer } from 'expo-video';
import {
  clipAtTime,
  clipSpeed,
  clamp,
  timelineDurationMs,
  type MediaAsset,
  type Timeline,
  type TimelineClip,
} from '@reelix/shared';

const TICK_MS = 60;
/** How far the native player may drift from the wall clock before re-seeking. */
const DRIFT_LIMIT_S = 0.35;

interface Args {
  timeline: Timeline;
  mediaById: Map<string, MediaAsset>;
}

/**
 * Drives timeline playback with one `expo-video` player.
 *
 * The wall clock is the source of truth so image stills, gaps and speed-changed
 * clips all share the same playhead. Video clips are loaded/replaced as the
 * playhead crosses clip boundaries; drift is corrected only when it is visible.
 * Music/voice-over playback and export are handled by later native modules.
 */
export function useTimelinePlayback({ timeline, mediaById }: Args) {
  const player = useVideoPlayer(null, (instance) => {
    instance.timeUpdateEventInterval = 0;
    instance.loop = false;
    instance.muted = false;
    // Mix with the soundtrack player instead of taking exclusive audio focus;
    // otherwise the two players interrupt each other during preview.
    instance.audioMixingMode = 'mixWithOthers';
  });

  const [playheadMs, setPlayheadMs] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);

  const timelineRef = useRef(timeline);
  const mediaRef = useRef(mediaById);
  const playheadRef = useRef(0);
  const playingRef = useRef(false);
  const durationRef = useRef(timelineDurationMs(timeline));
  const lastTickRef = useRef(0);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const loadedClipRef = useRef<string | null>(null);
  const syncTokenRef = useRef(0);

  const applyPlayhead = useCallback((ms: number) => {
    playheadRef.current = ms;
    setPlayheadMs(ms);
  }, []);

  const syncVideo = useCallback(
    async (atMs: number, force = false) => {
      const clip = clipAtTime(timelineRef.current.clips, atMs);
      const asset = clip ? mediaRef.current.get(clip.assetId) : undefined;

      if (!clip || !asset || asset.kind !== 'video') {
        player.pause();
        return;
      }

      const speed = clipSpeed(clip);
      const sourceSec = Math.max(
        0,
        (clip.trimInMs + (atMs - clip.startMs) * speed) / 1000,
      );
      const changed = loadedClipRef.current !== clip.id;

      if (changed || force) {
        const token = ++syncTokenRef.current;
        loadedClipRef.current = clip.id;

        try {
          await player.replaceAsync({ uri: asset.uri });
          if (token !== syncTokenRef.current) return;

          player.playbackRate = speed;
          player.currentTime = sourceSec;
          if (playingRef.current) player.play();
        } catch (error) {
          console.warn('[editor] could not load clip', asset.filename, error);
          if (token === syncTokenRef.current) loadedClipRef.current = null;
        }
        return;
      }

      player.playbackRate = speed;
      const drift = Math.abs(player.currentTime - sourceSec);

      if (playingRef.current) {
        if (drift > DRIFT_LIMIT_S) player.currentTime = sourceSec;
      } else if (force || drift > 0.08) {
        player.currentTime = sourceSec;
        player.pause();
      }
    },
    [player],
  );

  const stopClock = useCallback(
    (pausePlayer = true) => {
      playingRef.current = false;
      setIsPlaying(false);

      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
      if (pausePlayer) player.pause();
    },
    [player],
  );

  const startClock = useCallback(() => {
    if (timerRef.current) return;
    lastTickRef.current = Date.now();

    timerRef.current = setInterval(() => {
      const now = Date.now();
      const delta = now - lastTickRef.current;
      lastTickRef.current = now;

      const total = durationRef.current;
      const next = playheadRef.current + delta;

      if (next >= total) {
        applyPlayhead(total);
        stopClock(true);
        return;
      }

      applyPlayhead(next);
      void syncVideo(next);
    }, TICK_MS);
  }, [applyPlayhead, stopClock, syncVideo]);

  const play = useCallback(() => {
    const total = durationRef.current;
    if (total <= 0 || playingRef.current) return;

    let start = playheadRef.current;
    if (start >= total - 30) {
      start = 0;
      applyPlayhead(0);
    }

    playingRef.current = true;
    setIsPlaying(true);
    void syncVideo(start, true);
    startClock();
  }, [applyPlayhead, startClock, syncVideo]);

  const pause = useCallback(() => {
    if (!playingRef.current) return;
    stopClock(true);
    void syncVideo(playheadRef.current);
  }, [stopClock, syncVideo]);

  const toggle = useCallback(() => {
    if (playingRef.current) pause();
    else play();
  }, [pause, play]);

  const seek = useCallback(
    (ms: number) => {
      const total = durationRef.current;
      const next = clamp(ms, 0, total);
      applyPlayhead(next);
      if (playingRef.current) lastTickRef.current = Date.now();
      void syncVideo(next);
    },
    [applyPlayhead, syncVideo],
  );

  const seekBy = useCallback(
    (deltaMs: number) => seek(playheadRef.current + deltaMs),
    [seek],
  );

  // Keep refs and the player in sync when the document changes (trim, split,
  // remove, undo). While paused this also refreshes the visible frame.
  useEffect(() => {
    timelineRef.current = timeline;
    mediaRef.current = mediaById;

    const total = timelineDurationMs(timeline);
    durationRef.current = total;

    if (playheadRef.current > total) applyPlayhead(total);
    if (!playingRef.current) void syncVideo(playheadRef.current);
  }, [timeline, mediaById, applyPlayhead, syncVideo]);

  useEffect(
    () => () => {
      if (timerRef.current) clearInterval(timerRef.current);
      timerRef.current = null;
      try {
        player.pause();
      } catch {
        // The shared object may already be released during fast refresh.
      }
    },
    [player],
  );

  const activeClip: TimelineClip | null = useMemo(
    () => clipAtTime(timeline.clips, playheadMs),
    [timeline.clips, playheadMs],
  );

  const activeAsset = activeClip ? mediaById.get(activeClip.assetId) ?? null : null;

  return {
    player,
    playheadMs,
    isPlaying,
    activeClip,
    activeAsset,
    play,
    pause,
    toggle,
    seek,
    seekBy,
  };
}
