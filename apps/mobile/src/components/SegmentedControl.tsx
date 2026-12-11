import { Pressable, StyleSheet, View } from 'react-native';
import { colors, fontFamily, radii, spacing } from '@reelix/shared';
import { AppText } from './AppText';

export interface SegmentOption<T extends string> {
  key: T;
  label: string;
  count?: number;
}

interface Props<T extends string> {
  options: SegmentOption<T>[];
  value: T;
  onChange: (value: T) => void;
}

/** Pill segmented control used by the media picker tabs. */
export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
}: Props<T>) {
  return (
    <View style={styles.track} accessibilityRole="tablist">
      {options.map((option) => {
        const active = option.key === value;
        return (
          <Pressable
            key={option.key}
            onPress={() => onChange(option.key)}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            style={({ pressed }) => [
              styles.segment,
              active && styles.segmentActive,
              pressed && !active && styles.segmentPressed,
            ]}
          >
            <AppText
              variant="bodySmall"
              color={active ? colors.text : colors.textMuted}
              style={[styles.label, active && styles.labelActive]}
            >
              {option.label}
            </AppText>
            {option.count !== undefined ? (
              <View style={[styles.badge, active && styles.badgeActive]}>
                <AppText
                  variant="caption"
                  color={active ? colors.white : colors.textFaint}
                  style={styles.badgeText}
                >
                  {option.count > 999 ? '999+' : option.count}
                </AppText>
              </View>
            ) : null}
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.pill,
    padding: 3,
    gap: 2,
  },
  segment: {
    flex: 1,
    minHeight: 38,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderRadius: radii.pill,
    paddingHorizontal: spacing.sm,
  },
  segmentActive: {
    backgroundColor: colors.surfaceHigher,
  },
  segmentPressed: {
    backgroundColor: colors.surfaceHigh,
  },
  label: {
    fontFamily: fontFamily.bodyMedium,
  },
  labelActive: {
    fontFamily: fontFamily.bodySemiBold,
  },
  badge: {
    minWidth: 18,
    height: 18,
    paddingHorizontal: 4,
    borderRadius: 9,
    backgroundColor: colors.surfaceHigher,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeActive: {
    backgroundColor: colors.primary,
  },
  badgeText: {
    fontSize: 10,
    lineHeight: 13,
    fontFamily: fontFamily.bodyBold,
  },
});
