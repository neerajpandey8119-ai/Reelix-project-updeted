import {
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  Alert,
  PanResponder,
  Pressable,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import {
  colors,
  clamp,
  fontFamily,
  formatDuration,
  radii,
  spacing,
  type TimelineAudio,
} from '@reelix/shared';

import { AppText } from '../AppText';
import { BottomSheet } from './BottomSheet';
import {
  MUSIC_MOODS,
  MUSIC_TRACKS,
  type MusicMood,
  type MusicTrack,
} from '../../data/music';

interface Props {
  visible: boolean;
  existing: TimelineAudio | null;
  /** Current soundtrack volume (0..1), synced from the timeline. */
  volume?: number;
  /** Called when the user adjusts the preview volume. */
  onVolumeChange?: (volume: number) => void;
  /** Whether the preview is currently playing (shows a "playing" chip). */
  isPlaying?: boolean;
  onClose: () => void;
  onUse: (track: MusicTrack) => void;
  onRemove: () => void;
}

/** Soundtrack picker with mood filters and search. */
export function MusicSheet({
  visible,
  existing,
  volume,
  onVolumeChange,
  isPlaying,
  onClose,
  onUse,
  onRemove,
}: Props) {
  const [mood, setMood] = useState<MusicMood>('All');
  const [query, setQuery] = useState('');

  const tracks = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return MUSIC_TRACKS.filter((track) => {
      const matchesMood = mood === 'All' || track.mood === mood;
      const matchesQuery =
        needle.length === 0 ||
        track.title.toLowerCase().includes(needle) ||
        track.artist.toLowerCase().includes(needle) ||
        track.mood.toLowerCase().includes(needle);
      return matchesMood && matchesQuery;
    });
  }, [mood, query]);

  const useTrack = (track: MusicTrack) => {
    if (track.pro) {
      Alert.alert(
        'Pro track',
        'This track is part of the Pro library. Billing is mocked in the demo.',
      );
      return;
    }
    onUse(track);
  };

  return (
    <BottomSheet
      visible={visible}
      title="Music"
      subtitle="Pick a soundtrack for the whole project"
      onClose={onClose}
    >
      {existing ? (
        <View style={styles.current}>
          <View style={styles.currentTop}>
            <View style={[styles.art, { backgroundColor: 'rgba(56, 217, 150, 0.16)' }]}>
              <Ionicons name="musical-notes" size={18} color={colors.success} />
            </View>
            <View style={styles.currentMeta}>
              <AppText variant="bodySmall" color={colors.text} style={styles.currentTitle}>
                {existing.title}
              </AppText>
              <AppText variant="caption" color={colors.textFaint}>
                {existing.artist} · starts at {formatDuration(existing.startMs)}
              </AppText>
              {isPlaying ? (
                <AppText variant="caption" color={colors.success} style={styles.playingChip}>
                  ● Playing in preview
                </AppText>
              ) : null}
            </View>

            <Pressable
              onPress={onRemove}
              accessibilityRole="button"
              accessibilityLabel="Remove soundtrack"
              style={({ pressed }) => [styles.remove, pressed && styles.pressed]}
            >
              <Ionicons name="trash-outline" size={17} color={colors.danger} />
            </Pressable>
          </View>

          {volume != null && onVolumeChange ? (
            <View style={styles.volumeRow}>
              <AppText variant="caption" color={colors.textFaint}>Volume</AppText>
              <VolumeSlider value={volume} onChange={onVolumeChange} />
            </View>
          ) : null}
        </View>
      ) : null}

      <View style={styles.search}>
        <Ionicons name="search" size={16} color={colors.textFaint} />
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="Search songs and moods"
          placeholderTextColor={colors.textFaint}
          selectionColor={colors.primary}
          style={styles.searchInput}
          returnKeyType="search"
        />
        {query.length > 0 ? (
          <Pressable onPress={() => setQuery('')} hitSlop={8}>
            <Ionicons name="close-circle" size={16} color={colors.textFaint} />
          </Pressable>
        ) : null}
      </View>

      <View style={styles.moods}>
        {MUSIC_MOODS.map((item) => {
          const active = mood === item;
          return (
            <Pressable
              key={item}
              onPress={() => setMood(item)}
              accessibilityRole="button"
              accessibilityLabel={`${item} tracks`}
              style={[styles.mood, active && styles.moodActive]}
            >
              <AppText
                variant="caption"
                color={active ? colors.white : colors.textMuted}
                style={styles.moodText}
              >
                {item}
              </AppText>
            </Pressable>
          );
        })}
      </View>

      <View style={styles.list}>
        {tracks.map((track) => {
          const inUse = existing?.title === track.title;
          return (
            <View key={track.id} style={styles.track}>
              <View style={[styles.art, { backgroundColor: `${track.accent}26` }]}>
                <Ionicons name="musical-note" size={18} color={track.accent} />
              </View>

              <View style={styles.meta}>
                <View style={styles.titleRow}>
                  <AppText
                    variant="bodySmall"
                    color={colors.text}
                    style={styles.title}
                    numberOfLines={1}
                  >
                    {track.title}
                  </AppText>
                  {track.pro ? (
                    <View style={styles.proBadge}>
                      <AppText variant="caption" color={colors.pro} style={styles.proText}>
                        PRO
                      </AppText>
                    </View>
                  ) : null}
                </View>
                <AppText variant="caption" color={colors.textFaint}>
                  {track.mood} · {formatDuration(track.durationMs)}
                </AppText>
              </View>

              <Pressable
                onPress={() => useTrack(track)}
                accessibilityRole="button"
                accessibilityLabel={`Use ${track.title}`}
                style={({ pressed }) => [
                  styles.use,
                  inUse && styles.useActive,
                  pressed && styles.pressed,
                ]}
              >
                <Ionicons
                  name={inUse ? 'checkmark' : 'add'}
                  size={16}
                  color={inUse ? colors.white : colors.primary}
                />
              </Pressable>
            </View>
          );
        })}

        {tracks.length === 0 ? (
          <View style={styles.empty}>
            <Ionicons name="musical-notes-outline" size={22} color={colors.textFaint} />
            <AppText variant="bodySmall" color={colors.textMuted}>
              No tracks match that search.
            </AppText>
          </View>
        ) : null}
      </View>

      <AppText variant="caption" color={colors.textFaint} style={styles.note}>
        Demo library. Licensed audio preview and device import arrive with the native audio
        module in a later step.
      </AppText>
    </BottomSheet>
  );
}

/**
 * Simple horizontal volume slider. Dragging the thumb (or track) updates the
 * soundtrack preview volume immediately; the parent commits it to the timeline.
 */
function VolumeSlider({ value, onChange }: { value: number; onChange: (v: number) => void }) {
  const [trackWidth, setTrackWidth] = useState(0);
  const trackWidthRef = useRef(0);
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  const setWidth = (width: number) => {
    trackWidthRef.current = width;
    setTrackWidth(width);
  };

  // The responder is created once, so read the live width/handler through refs.
  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderGrant: (event) => {
        updateFromTouch(event.nativeEvent.locationX);
      },
      onPanResponderMove: (event) => {
        updateFromTouch(event.nativeEvent.locationX);
      },
    }),
  ).current;

  function updateFromTouch(x: number) {
    const width = trackWidthRef.current;
    if (width <= 0) return;
    const fraction = clamp(x / width, 0, 1);
    onChangeRef.current(Math.round(fraction * 100) / 100);
  }

  const thumbLeft = Math.max(0, Math.min(1, value)) * trackWidth;
  const fillPct = Math.max(0, Math.min(1, value)) * 100;

  return (
    <View style={styles.sliderWrap}>
      <View
        style={styles.sliderTrack}
        onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
        {...panResponder.panHandlers}
      >
        <View style={[styles.sliderFill, { width: `${fillPct}%` }]} />
        <View style={[styles.sliderThumb, { left: thumbLeft }]} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  current: {
    padding: spacing.sm,
    borderRadius: radii.md,
    backgroundColor: 'rgba(56, 217, 150, 0.07)',
    borderWidth: 1,
    borderColor: 'rgba(56, 217, 150, 0.28)',
    marginBottom: spacing.sm,
  },
  currentTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  currentMeta: {
    flex: 1,
    gap: 1,
  },
  currentTitle: {
    fontFamily: fontFamily.bodySemiBold,
  },
  remove: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.dangerSoft,
  },
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    height: 42,
    paddingHorizontal: spacing.md,
    borderRadius: radii.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  searchInput: {
    flex: 1,
    color: colors.text,
    fontFamily: fontFamily.body,
    fontSize: 14,
    paddingVertical: 0,
  },
  moods: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: spacing.sm,
  },
  mood: {
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: radii.pill,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  moodActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  moodText: {
    fontFamily: fontFamily.bodySemiBold,
  },
  list: {
    marginTop: spacing.sm,
    gap: 6,
  },
  track: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: 6,
    borderRadius: radii.sm,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  art: {
    width: 38,
    height: 38,
    borderRadius: radii.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  meta: {
    flex: 1,
    gap: 1,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  title: {
    fontFamily: fontFamily.bodySemiBold,
    flexShrink: 1,
  },
  proBadge: {
    paddingHorizontal: 4,
    borderRadius: 3,
    backgroundColor: colors.proSoft,
  },
  proText: {
    fontSize: 8,
    lineHeight: 11,
    fontFamily: fontFamily.bodyBold,
  },
  use: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primarySoft,
  },
  useActive: {
    backgroundColor: colors.primary,
  },
  pressed: {
    opacity: 0.75,
  },
  empty: {
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.xl,
  },
  note: {
    marginTop: spacing.md,
    textAlign: 'center',
    paddingHorizontal: spacing.sm,
  },
  volumeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
    marginTop: spacing.sm,
  },
  playingChip: {
    marginTop: 2,
  },
  sliderWrap: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  sliderTrack: {
    flex: 1,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.surfaceHigh,
    borderWidth: 1,
    borderColor: colors.border,
  },
  sliderFill: {
    height: '100%',
    borderRadius: 3,
    backgroundColor: colors.primary,
  },
  sliderThumb: {
    position: 'absolute',
    top: -5,
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: colors.white,
    borderWidth: 1.5,
    borderColor: colors.primary,
  },
});
