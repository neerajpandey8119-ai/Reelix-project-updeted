import { Pressable, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, fontFamily, formatDuration, radii, spacing } from '@reelix/shared';

import { AppText } from '../AppText';

interface Props {
  playheadMs: number;
  durationMs: number;
  isPlaying: boolean;
  muted: boolean;
  disabled?: boolean;
  onTogglePlay: () => void;
  onSeekBy: (deltaMs: number) => void;
  onToggleMute: () => void;
}

/** Playhead time, play/pause and ±1 s nudge. */
export function TransportBar({
  playheadMs,
  durationMs,
  isPlaying,
  muted,
  disabled = false,
  onTogglePlay,
  onSeekBy,
  onToggleMute,
}: Props) {
  return (
    <View style={styles.row}>
      <AppText variant="caption" color={colors.textMuted} style={styles.time}>
        {formatDuration(playheadMs)}
        <AppText variant="caption" color={colors.textFaint}>
          {' '}
          / {formatDuration(durationMs)}
        </AppText>
      </AppText>

      <View style={styles.controls}>
        <Pressable
          onPress={() => onSeekBy(-1000)}
          disabled={disabled}
          accessibilityRole="button"
          accessibilityLabel="Back one second"
          hitSlop={8}
          style={({ pressed }) => [styles.smallButton, pressed && styles.pressed]}
        >
          <Ionicons name="play-back" size={18} color={colors.textMuted} />
        </Pressable>

        <Pressable
          onPress={onTogglePlay}
          disabled={disabled}
          accessibilityRole="button"
          accessibilityLabel={isPlaying ? 'Pause' : 'Play'}
          style={({ pressed }) => [
            styles.playButton,
            disabled && styles.disabled,
            pressed && styles.playPressed,
          ]}
        >
          <Ionicons
            name={isPlaying ? 'pause' : 'play'}
            size={22}
            color={colors.white}
            style={isPlaying ? undefined : styles.playIcon}
          />
        </Pressable>

        <Pressable
          onPress={() => onSeekBy(1000)}
          disabled={disabled}
          accessibilityRole="button"
          accessibilityLabel="Forward one second"
          hitSlop={8}
          style={({ pressed }) => [styles.smallButton, pressed && styles.pressed]}
        >
          <Ionicons name="play-forward" size={18} color={colors.textMuted} />
        </Pressable>
      </View>

      <Pressable
        onPress={onToggleMute}
        accessibilityRole="button"
        accessibilityLabel={muted ? 'Unmute preview' : 'Mute preview'}
        hitSlop={8}
        style={({ pressed }) => [styles.smallButton, pressed && styles.pressed]}
      >
        <Ionicons
          name={muted ? 'volume-mute-outline' : 'volume-medium-outline'}
          size={18}
          color={colors.textMuted}
        />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.xs,
    gap: spacing.sm,
  },
  time: {
    minWidth: 74,
    fontFamily: fontFamily.bodySemiBold,
  },
  controls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  smallButton: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: {
    backgroundColor: colors.surfaceHigh,
  },
  playButton: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  playPressed: {
    backgroundColor: colors.primaryPressed,
  },
  playIcon: {
    marginLeft: 2,
  },
  disabled: {
    opacity: 0.4,
  },
});
