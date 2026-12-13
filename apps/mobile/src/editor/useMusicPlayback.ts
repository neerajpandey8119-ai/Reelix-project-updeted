import {
  useCallback,
  useEffect,
  useRef,
} from 'react';
import { Audio } from 'expo-av';
import { type TimelineAudio } from '@reelix/shared';

// Metro provides `require` for asset modules.
declare const require: (path: string) => unknown;

/**
 * Bundled stand-in soundtrack used for the mock library tracks until the
 * client's licensed audio assets are delivered (Phase 1). Device imports
 * (source: 'device') play their own URI instead.
 */
const DEMO_MUSIC_ASSET = require('../assets/audio/demo-music.wav');
const DEMO_MUSIC: string | number =
  typeof DEMO_MUSIC_ASSET === 'number'
    ? DEMO_MUSIC_ASSET
    : ((DEMO_MUSIC_ASSET as { uri?: string }).uri ?? String(DEMO_MUSIC_ASSET));

/** How far the timeline playhead may jump before we reposition the soundtrack. */
const SEEK_JUMP_MS = 800;

/** Position (ms within the soundtrack) that matches the timeline playhead. */
function soundtrackPositionFor(
  track: TimelineAudio,
  playheadMs: number,
): number | null {
  if (playheadMs < track.startMs) return null; // Music hasn't started yet.
  return Math.max(0, track.trimInMs + (playheadMs - track.startMs));
}

interface MusicPlaybackArgs {
  /** The soundtrack placed on the timeline, or none. */
  audio: TimelineAudio | null;
  /** Wall-clock playhead of the timeline preview. */
  playheadMs: number;
  /** Whether the preview is playing. */
  isPlaying: boolean;
  /** Global mute toggle from the transport bar. */
  muted: boolean;
  /** Track volume, 0..1. */
  volume: number;
}

/**
 * Plays the timeline soundtrack in sync with the preview playhead.
 *
 * The soundtrack is positioned at `trimInMs + (playhead - startMs)` so it
 * stays aligned with the video preview. It loops while the project is
 * playing. Volume and mute are applied directly to the sound.
 */
export function useMusicPlayback({
  audio,
  playheadMs,
  isPlaying,
  muted,
  volume,
}: MusicPlaybackArgs) {
  const soundRef = useRef<Audio.Sound | null>(null);
  const lastSyncedPlayheadRef = useRef(playheadMs);
  const isPlayingRef = useRef(isPlaying);
  const volumeRef = useRef(volume);
  const mutedRef = useRef(muted);

  // Keep the latest values in refs so the load effect only depends on the track.
  isPlayingRef.current = isPlaying;
  volumeRef.current = volume;
  mutedRef.current = muted;

  const uriFor = useCallback(
    (track: TimelineAudio | null): string | number | null => {
      if (!track) return null;
      if (track.source === 'device' && track.uri) return track.uri;
      return DEMO_MUSIC;
    },
    [],
  );

  // Configure audio output once so the soundtrack is audible alongside video.
  useEffect(() => {
    void Audio.setAudioModeAsync({
      allowsRecordingIOS: false,
      playsInSilentModeIOS: true,
      staysActiveInBackground: false,
    }).catch(() => undefined);
  }, []);

  // Load / unload the soundtrack whenever the track changes.
  useEffect(() => {
    let mounted = true;
    const nextUri = uriFor(audio);

    const load = async () => {
      const current = soundRef.current;
      if (current) {
        try {
          await current.unloadAsync();
        } catch {
          // Ignore failures unloading a previous track.
        }
        soundRef.current = null;
      }
      if (!nextUri || !mounted) return;

      try {
        const { sound } = await Audio.Sound.createAsync(
          typeof nextUri === 'number' ? nextUri : { uri: nextUri },
        );
        await sound.setIsLoopingAsync(true);
        await sound.setVolumeAsync(mutedRef.current ? 0 : volumeRef.current);
        soundRef.current = sound;

        // Align the soundtrack with the current playhead, then play if needed.
        const pos = soundtrackPositionFor(audio!, playheadMs);
        if (pos !== null) {
          await sound.setPositionAsync(pos);
        }
        if (isPlayingRef.current) await sound.playAsync();
      } catch (error) {
        console.warn('[music] could not load soundtrack', error);
      }
    };

    void load();

    return () => {
      mounted = false;
    };
  }, [audio, uriFor]);

  // Play / pause in step with the preview.
  useEffect(() => {
    const sound = soundRef.current;
    if (!sound) return;
    if (isPlaying) {
      void sound.playAsync().catch(() => undefined);
    } else {
      void sound.pauseAsync().catch(() => undefined);
    }
  }, [isPlaying]);

  // Apply volume / mute to the loaded sound.
  useEffect(() => {
    const sound = soundRef.current;
    if (!sound) return;
    void sound.setVolumeAsync(muted ? 0 : volume).catch(() => undefined);
  }, [muted, volume]);

  // Reposition the soundtrack when the playhead seeks (large jump). Normal
  // playback advances both clocks together, so we only correct on seeks.
  useEffect(() => {
    const sound = soundRef.current;
    const track = audio;
    if (!sound || !track) return;
    const jump = Math.abs(playheadMs - lastSyncedPlayheadRef.current);
    lastSyncedPlayheadRef.current = playheadMs;
    if (jump <= SEEK_JUMP_MS) return;

    const pos = soundtrackPositionFor(track, playheadMs);
    if (pos === null) {
      void sound.pauseAsync().catch(() => undefined);
      return;
    }
    void sound.setPositionAsync(pos).catch(() => undefined);
    if (isPlaying) {
      void sound.playAsync().catch(() => undefined);
    }
  }, [playheadMs, audio, isPlaying]);

  // Clean up the sound when the hook unmounts.
  useEffect(
    () => () => {
      const sound = soundRef.current;
      if (sound) {
        void sound.stopAsync().catch(() => undefined);
        void sound.unloadAsync().catch(() => undefined);
      }
    },
    [],
  );
}
