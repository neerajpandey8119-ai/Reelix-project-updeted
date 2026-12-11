import { StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing } from '@reelix/shared';
import { AppText } from './AppText';

type LogoSize = 'sm' | 'md' | 'lg';

const MARK_SIZES: Record<LogoSize, number> = {
  sm: 28,
  md: 40,
  lg: 64,
};

const TEXT_VARIANTS: Record<LogoSize, 'h3' | 'h2' | 'h1'> = {
  sm: 'h3',
  md: 'h2',
  lg: 'h1',
};

interface Props {
  size?: LogoSize;
  showWordmark?: boolean;
}

export function Logo({ size = 'md', showWordmark = true }: Props) {
  const dimension = MARK_SIZES[size];

  return (
    <View style={styles.row}>
      <View
        style={[
          styles.mark,
          {
            width: dimension,
            height: dimension,
            borderRadius: dimension * 0.3,
          },
        ]}
      >
        <Ionicons
          name="play"
          size={dimension * 0.44}
          color={colors.white}
          style={{ marginLeft: dimension * 0.04 }}
        />
      </View>

      {showWordmark ? (
        <AppText
          variant={TEXT_VARIANTS[size]}
          style={[styles.wordmark, size === 'lg' && styles.wordmarkLg]}
        >
          Reelix
        </AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm + 2,
  },
  mark: {
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  wordmark: {
    letterSpacing: -0.5,
  },
  wordmarkLg: {
    fontSize: 30,
  },
});
