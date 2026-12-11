import { Text, type TextProps, type TextStyle } from 'react-native';
import { colors, fontFamily, typography, type TextVariant } from '@reelix/shared';

const variantStyles: Record<TextVariant, TextStyle> = {
  display: {
    ...typography.display,
    fontFamily: fontFamily.headingBold,
    color: colors.text,
    letterSpacing: -0.8,
  },
  h1: {
    ...typography.h1,
    fontFamily: fontFamily.headingBold,
    color: colors.text,
    letterSpacing: -0.5,
  },
  h2: {
    ...typography.h2,
    fontFamily: fontFamily.heading,
    color: colors.text,
    letterSpacing: -0.3,
  },
  h3: {
    ...typography.h3,
    fontFamily: fontFamily.heading,
    color: colors.text,
    letterSpacing: -0.2,
  },
  body: {
    ...typography.body,
    fontFamily: fontFamily.body,
    color: colors.text,
  },
  bodySmall: {
    ...typography.bodySmall,
    fontFamily: fontFamily.body,
    color: colors.textMuted,
  },
  label: {
    ...typography.label,
    fontFamily: fontFamily.bodyMedium,
    color: colors.textMuted,
  },
  caption: {
    ...typography.caption,
    fontFamily: fontFamily.bodyMedium,
    color: colors.textMuted,
  },
};

interface Props extends TextProps {
  variant?: TextVariant;
  color?: string;
}

export function AppText({ variant = 'body', color, style, ...rest }: Props) {
  return <Text {...rest} style={[variantStyles[variant], color ? { color } : null, style]} />;
}
