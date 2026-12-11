import { StyleSheet, View } from 'react-native';
import { colors, fontFamily, initials } from '@reelix/shared';
import { AppText } from './AppText';

interface Props {
  name: string;
  size?: number;
}

/** Initials avatar for the account corner of Home. */
export function Avatar({ name, size = 40 }: Props) {
  return (
    <View
      style={[
        styles.base,
        { width: size, height: size, borderRadius: size / 2 },
      ]}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <AppText
        style={[styles.label, { fontSize: size * 0.34, lineHeight: size * 0.4 }]}
        color={colors.white}
      >
        {initials(name) || 'R'}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  base: {
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    fontFamily: fontFamily.headingBold,
    letterSpacing: 0.2,
  },
});
