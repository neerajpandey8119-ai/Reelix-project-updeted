import { Pressable, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, fontFamily, formatDuration, spacing } from '@reelix/shared';

import { AppText } from '../AppText';

interface Props {
  index: number;
  total: number;
  durationMs: number;
  speed?: number;
  onTrim: () => void;
  onMove: (offset: number) => void;
  onDuplicate: () => void;
  onDelete: () => void;
}

function Action({
  icon,
  label,
  onPress,
  danger = false,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  onPress: () => void;
  danger?: boolean;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={4}
      style={({ pressed }) => [styles.action, pressed && styles.pressed]}
    >
      <Ionicons name={icon} size={16} color={danger ? colors.danger : colors.textMuted} />
    </Pressable>
  );
}

/** Quick actions for the selected clip, above the timeline. */
export function ClipInspector({
  index,
  total,
  durationMs,
  speed,
  onTrim,
  onMove,
  onDuplicate,
  onDelete,
}: Props) {
  return (
    <View style={styles.row}>
      <Pressable
        onPress={onTrim}
        accessibilityRole="button"
        accessibilityLabel="Open trim controls"
        style={({ pressed }) => [styles.meta, pressed && styles.pressed]}
      >
        <View style={styles.badge}>
          <AppText variant="caption" color={colors.white} style={styles.badgeText}>
            {index + 1}
          </AppText>
        </View>
        <View>
          <AppText variant="caption" color={colors.text} style={styles.title}>
            Clip {index + 1} of {total}
          </AppText>
          <AppText variant="caption" color={colors.textFaint}>
            {formatDuration(durationMs)}
            {speed && speed !== 1 ? ` · ${speed}x` : ''} · tap to trim
          </AppText>
        </View>
      </Pressable>

      <View style={styles.actions}>
        <Action
          icon="arrow-back"
          label="Move clip earlier"
          onPress={() => onMove(-1)}
        />
        <Action
          icon="arrow-forward"
          label="Move clip later"
          onPress={() => onMove(1)}
        />
        <Action
          icon="copy-outline"
          label="Duplicate clip"
          onPress={onDuplicate}
        />
        <Action
          icon="trash-outline"
          label="Delete clip"
          onPress={onDelete}
          danger
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingVertical: 6,
    marginHorizontal: spacing.lg,
    borderRadius: 10,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    gap: spacing.sm,
  },
  meta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    flexShrink: 1,
  },
  badge: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: {
    fontSize: 10,
    lineHeight: 13,
    fontFamily: fontFamily.bodyBold,
  },
  title: {
    fontFamily: fontFamily.bodySemiBold,
    fontSize: 11,
    lineHeight: 14,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  action: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: {
    opacity: 0.7,
  },
});
