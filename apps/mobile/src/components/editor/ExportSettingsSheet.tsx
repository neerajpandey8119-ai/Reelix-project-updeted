import { Pressable, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import {
  colors,
  fontFamily,
  FRAME_RATE_LABELS,
  QUALITY_LABELS,
  radii,
  RESOLUTION_LABELS,
  spacing,
  type ExportFrameRate,
  type ExportQuality,
  type ExportSettings,
} from '@reelix/shared';

import { AppText } from '../AppText';
import { BottomSheet } from './BottomSheet';
import { Button } from '../Button';

const RESOLUTION_OPTIONS: Array<'720p' | '1080p' | '4K'> = ['720p', '1080p', '4K'];
const FRAME_RATE_OPTIONS: ExportFrameRate[] = [24, 30, 60];
const QUALITY_OPTIONS: ExportQuality[] = ['draft', 'standard', 'high'];

interface OptionPress {
  label: string;
  selected: boolean;
  onPress: () => void;
}

function OptionRow({ label, selected, onPress }: OptionPress) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected }}
      style={({ pressed }) => [
        styles.row,
        selected && styles.rowSelected,
        pressed && styles.pressed,
      ]}
    >
      <AppText variant="bodySmall" color={colors.text} style={styles.label}>
        {label}
      </AppText>
      {selected ? (
        <Ionicons name="checkmark" size={18} color={colors.primary} />
      ) : null}
    </Pressable>
  );
}

interface Props {
  visible: boolean;
  settings: ExportSettings;
  onClose: () => void;
  onChange: (next: ExportSettings) => void;
}

/** Resolution / frame rate / quality pickers applied to the export plan. */
export function ExportSettingsSheet({
  visible,
  settings,
  onClose,
  onChange,
}: Props) {
  const setResolution = (value: '720p' | '1080p' | '4K') =>
    onChange({ ...settings, resolution: value });
  const setFrameRate = (value: ExportFrameRate) =>
    onChange({ ...settings, frameRate: value });
  const setQuality = (value: ExportQuality) =>
    onChange({ ...settings, quality: value });

  return (
    <BottomSheet
      visible={visible}
      title="Export settings"
      subtitle="Choose the output resolution, frame rate and quality"
      onClose={onClose}
      scroll
    >
      <View style={styles.section}>
        <AppText variant="caption" color={colors.textMuted} style={styles.subhead}>
          Resolution
        </AppText>
        {RESOLUTION_OPTIONS.map((value) => (
          <OptionRow
            key={value}
            label={RESOLUTION_LABELS[value]}
            selected={settings.resolution === value}
            onPress={() => setResolution(value)}
          />
        ))}
        <AppText variant="caption" color={colors.textFaint} style={styles.caption}>
          4K requires a recent device and roughly quadruples render time.
        </AppText>
      </View>

      <View style={styles.section}>
        <AppText variant="caption" color={colors.textMuted} style={styles.subhead}>
          Frame rate
        </AppText>
        {FRAME_RATE_OPTIONS.map((value) => (
          <OptionRow
            key={String(value)}
            label={FRAME_RATE_LABELS[value]}
            selected={settings.frameRate === value}
            onPress={() => setFrameRate(value)}
          />
        ))}
      </View>

      <View style={styles.section}>
        <AppText variant="caption" color={colors.textMuted} style={styles.subhead}>
          Quality
        </AppText>
        {QUALITY_OPTIONS.map((value) => (
          <OptionRow
            key={value}
            label={QUALITY_LABELS[value]}
            selected={settings.quality === value}
            onPress={() => setQuality(value)}
          />
        ))}
      </View>

      <View style={styles.section}>
        <AppText variant="caption" color={colors.textFaint} style={styles.caption}>
          Settings are saved for the next export and threaded into the render plan.
        </AppText>
      </View>

      <Button
        label="Done"
        onPress={onClose}
        leftIcon={<Ionicons name="checkmark" size={18} color={colors.white} />}
      />
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  section: {
    gap: 10,
    paddingTop: 6,
  },
  subhead: {
    fontFamily: fontFamily.bodySemiBold,
    fontSize: 12,
    lineHeight: 16,
    color: colors.textMuted,
    marginLeft: 2,
  },
  caption: {
    fontSize: 11,
    lineHeight: 15,
    color: colors.textFaint,
    marginTop: 2,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 2,
    paddingVertical: 10,
    borderRadius: radii.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  rowSelected: {
    backgroundColor: colors.primarySoft,
    borderColor: 'rgba(106, 69, 255, 0.4)',
  },
  pressed: {
    opacity: 0.8,
  },
  label: {
    flex: 1,
  },
});
