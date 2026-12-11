import type { ReactNode } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { colors, fontFamily, radii, spacing } from '@reelix/shared';
import { AppText } from './AppText';

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'pro';
type ButtonSize = 'md' | 'lg';

const variantStyles: Record<ButtonVariant, { container: ViewStyle; label: string }> = {
  primary: {
    container: { backgroundColor: colors.primary },
    label: colors.white,
  },
  secondary: {
    container: {
      backgroundColor: colors.surfaceHigh,
      borderWidth: 1,
      borderColor: colors.border,
    },
    label: colors.text,
  },
  ghost: {
    container: { backgroundColor: 'transparent' },
    label: colors.primary,
  },
  pro: {
    container: {
      backgroundColor: colors.proSoft,
      borderWidth: 1,
      borderColor: 'rgba(255, 138, 61, 0.35)',
    },
    label: colors.pro,
  },
};

interface Props {
  label: string;
  onPress: () => void;
  variant?: ButtonVariant;
  size?: ButtonSize;
  disabled?: boolean;
  loading?: boolean;
  leftIcon?: ReactNode;
  rightIcon?: ReactNode;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
}

export function Button({
  label,
  onPress,
  variant = 'primary',
  size = 'lg',
  disabled = false,
  loading = false,
  leftIcon,
  rightIcon,
  style,
  accessibilityLabel,
}: Props) {
  const variantStyle = variantStyles[variant];
  const inactive = disabled || loading;

  return (
    <Pressable
      onPress={onPress}
      disabled={inactive}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled: inactive, busy: loading }}
      style={({ pressed }) => [
        styles.base,
        { height: size === 'lg' ? 52 : 44 },
        variantStyle.container,
        disabled && styles.disabled,
        pressed && !inactive && styles.pressed,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={variantStyle.label} size="small" />
      ) : (
        <>
          {leftIcon}
          <AppText
            style={[
              styles.label,
              { color: variantStyle.label },
              size === 'md' && styles.labelMd,
            ]}
            numberOfLines={1}
          >
            {label}
          </AppText>
          {rightIcon}
        </>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    borderRadius: radii.md,
    paddingHorizontal: spacing.lg,
  },
  label: {
    fontFamily: fontFamily.bodySemiBold,
    fontSize: 15,
    lineHeight: 20,
    flexShrink: 1,
  },
  labelMd: {
    fontSize: 14,
  },
  disabled: {
    opacity: 0.45,
  },
  pressed: {
    opacity: 0.86,
  },
});
