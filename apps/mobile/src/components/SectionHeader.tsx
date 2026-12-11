import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { colors, spacing } from '@reelix/shared';
import { AppText } from './AppText';

interface Props {
  title: string;
  action?: string;
  onAction?: () => void;
  children?: ReactNode;
}

/** Section title with an optional trailing text action ("See all"). */
export function SectionHeader({ title, action, onAction, children }: Props) {
  return (
    <View style={styles.row}>
      <AppText variant="h3">{title}</AppText>
      {action ? (
        <Pressable
          onPress={onAction}
          accessibilityRole="button"
          accessibilityLabel={action}
          hitSlop={8}
        >
          <AppText variant="bodySmall" color={colors.primary} style={styles.action}>
            {action}
          </AppText>
        </Pressable>
      ) : (
        children
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  action: {
    fontWeight: '600',
  },
});
