import { StyleSheet, View } from 'react-native';
import { colors, fontFamily, radii, spacing } from '@reelix/shared';
import { AppText } from './AppText';

type Tone = 'primary' | 'pro' | 'neutral' | 'success';

const TONES: Record<Tone, { background: string; foreground: string }> = {
  primary: { background: colors.primarySoft, foreground: colors.primary },
  pro: { background: colors.proSoft, foreground: colors.pro },
  neutral: { background: 'rgba(255, 255, 255, 0.07)', foreground: colors.textMuted },
  success: { background: colors.successSoft, foreground: colors.success },
};

interface Props {
  label: string;
  tone?: Tone;
}

export function Tag({ label, tone = 'primary' }: Props) {
  const { background, foreground } = TONES[tone];

  return (
    <View style={[styles.base, { backgroundColor: background }]}>
      <AppText variant="caption" style={[styles.text, { color: foreground }]}>
        {label.toUpperCase()}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  base: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
    borderRadius: radii.pill,
  },
  text: {
    fontFamily: fontFamily.bodyBold,
    letterSpacing: 0.7,
  },
});
