import { Pressable, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, fontFamily, radii, spacing } from '@reelix/shared';
import { AppText } from './AppText';

type Tone = 'primary' | 'pro' | 'success' | 'neutral';

const TONES: Record<Tone, { background: string; foreground: string }> = {
  primary: { background: colors.primarySoft, foreground: colors.primary },
  pro: { background: colors.proSoft, foreground: colors.pro },
  success: { background: colors.successSoft, foreground: colors.success },
  neutral: { background: 'rgba(255, 255, 255, 0.07)', foreground: colors.textMuted },
};

interface Props {
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  tone?: Tone;
  onPress: () => void;
}

/** One of the four quick tools under the New project hero. */
export function QuickToolCard({ label, icon, tone = 'primary', onPress }: Props) {
  const palette = TONES[tone];

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}
    >
      <View style={[styles.icon, { backgroundColor: palette.background }]}>
        <Ionicons name={icon} size={20} color={palette.foreground} />
      </View>
      <AppText variant="caption" color={colors.textMuted} style={styles.label} numberOfLines={2}>
        {label}
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.md,
    paddingVertical: spacing.md,
    paddingHorizontal: 4,
    minHeight: 92,
    justifyContent: 'center',
  },
  pressed: {
    backgroundColor: colors.surfaceHigh,
    borderColor: colors.borderStrong,
  },
  icon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    textAlign: 'center',
    fontFamily: fontFamily.bodyMedium,
    fontSize: 11,
    lineHeight: 14,
  },
});
