import { useEffect, useRef } from 'react';
import { useAudioPlayer } from 'expo-audio';
import { type TimelineAudio } from '@reelix/shared';

/**
 * Music playback for the timeline preview.
 *
 * Uses `expo-audio` (SDK 58's audio module). `expo-av` was dropped because its
 * native library fails to load against RN 0.88 (`jsi::Value::asObject` symbol
 * mismatch), which crashed the app at startup.
 *
 * The soundtrack follows the preview playhead:
 * - starts/stops with preview playback and only while the playhead sits inside
 *   the audio clip's `[startMs, endMs)` window,
 * - repositions on large seeks,
 * - tracks mute and per-track volume.
 *
 * The soundtrack is preview-only for now; mixing it into the exported MP4 is
 * still pending.
 */
interface MusicPlaybackArgs {
  /** The soundtrack placed on the timeline, or none. */
  audio: TimelineAudio | null;
  /** Wall-clock playhead of the timeline preview, in ms. */
  playheadMs: number;
  /** Whether the preview is playing. */
  isPlaying: boolean;
  /** Global mute toggle from the transport bar. */
  muted: boolean;
  /** Track volume, 0..1. */
  volume: number;
}

/** Bundled stand-in soundtrack used for mock library tracks. */
const DEMO_MUSIC_ASSET = require('../assets/audio/demo-music.wav');

/** How far the playhead may jump before we'd reposition the soundtrack. */
const SEEK_JUMP_MS = 800;

/** Resolve the native audio source for a timeline entry. */
function sourceFor(audio: TimelineAudio) {
  if (audio.source === 'device' && audio.uri) {
    return { uri: audio.uri };
  }
  return DEMO_MUSIC_ASSET;
}

export function useMusicPlayback({
  audio,
  playheadMs,
  isPlaying,
  muted,
  volume,
}: MusicPlaybackArgs) {
  const player = useAudioPlayer(audio ? sourceFor(audio) : null, {
    updateInterval: 250,
  });

  const lastSyncedPlayheadRef = useRef(playheadMs);
  const lastAudioIdRef = useRef<string | null>(null);
  const playheadMsRef = useRef(playheadMs);
  playheadMsRef.current = playheadMs;

  const inRange =
    audio !== null && playheadMs >= audio.startMs && playheadMs < audio.endMs;

  // Position (ms within the soundtrack file) matching the playhead.
  const soundtrackPositionMs =
    audio && playheadMs >= audio.startMs
      ? Math.max(0, audio.trimInMs + (playheadMs - audio.startMs))
      : null;

  const soundtrackPositionRef = useRef(soundtrackPositionMs);
  soundtrackPositionRef.current = soundtrackPositionMs;

  // Volume / mute follow the transport bar and the selected track.
  useEffect(() => {
    player.volume = muted ? 0 : volume;
    player.muted = muted;
  }, [player, muted, volume]);

  // Align the soundtrack whenever a different track is selected.
  useEffect(() => {
    const track = audio;
    const trackChanged = lastAudioIdRef.current !== (track?.id ?? null);
    lastAudioIdRef.current = track?.id ?? null;
    if (!track || !trackChanged) return;

    // Looping keeps short mock tracks audible for the whole clip.
    player.loop = true;
    const startMs = Math.max(
      0,
      track.trimInMs + Math.max(0, playheadMsRef.current - track.startMs),
    );
    void player.seekTo(startMs / 1000).catch(() => undefined);
  }, [player, audio]);

  // Remember the latest playhead for the track-change effect above.
  // (Updated on every render so the track-change effect sees the current time.)

  // Reposition after a deliberate seek (scrubbing / jumping to a clip).
  useEffect(() => {
    const jump = Math.abs(playheadMs - lastSyncedPlayheadRef.current);
    lastSyncedPlayheadRef.current = playheadMs;
    if (jump <= SEEK_JUMP_MS) return;
    if (!audio || !inRange || soundtrackPositionMs === null) return;
    void player.seekTo(soundtrackPositionMs / 1000).catch(() => undefined);
  }, [playheadMs, audio, inRange, soundtrackPositionMs, player]);

  // Play only while the preview runs and the playhead is inside the clip.
  // Entering the clip mid-preview repositions the track before starting it.
  useEffect(() => {
    if (isPlaying && inRange) {
      const positionMs = soundtrackPositionRef.current;
      if (positionMs !== null) {
        void player.seekTo(positionMs / 1000).catch(() => undefined);
      }
      player.play();
      return;
    }
    player.pause();
  }, [player, isPlaying, inRange]);

  // Pause if the clip is removed.
  useEffect(() => {
    if (!audio) player.pause();
  }, [player, audio]);
}
