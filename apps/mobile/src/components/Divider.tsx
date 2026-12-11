import { StyleSheet, View } from 'react-native';
import { colors, spacing } from '@reelix/shared';
import { AppText } from './AppText';

interface Props {
  label?: string;
}

export function Divider({ label }: Props) {
  if (!label) {
    return <View style={styles.line} />;
  }

  return (
    <View style={styles.row}>
      <View style={styles.line} />
      <AppText variant="caption" color={colors.textFaint} style={styles.label}>
        {label}
      </AppText>
      <View style={styles.line} />
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  line: {
    flex: 1,
    height: StyleSheet.hairlineWidth,
    backgroundColor: colors.border,
  },
  label: {
    letterSpacing: 0.4,
  },
});
