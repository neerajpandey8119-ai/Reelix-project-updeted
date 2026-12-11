import { Pressable, StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { colors, fontFamily, radii, spacing } from '@reelix/shared';
import { AppText } from './AppText';
import { Tag } from './Tag';

export interface TemplateSummary {
  id: string;
  title: string;
  category: string;
  gradient: readonly [string, string];
  icon: keyof typeof Ionicons.glyphMap;
  durationMs: number;
  pro?: boolean;
}

interface Props {
  template: TemplateSummary;
  onPress: (template: TemplateSummary) => void;
}

/** Trending-template poster used in the Home horizontal rail. */
export function TemplateCard({ template, onPress }: Props) {
  return (
    <Pressable
      onPress={() => onPress(template)}
      accessibilityRole="button"
      accessibilityLabel={`Use template ${template.title}`}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}
    >
      <LinearGradient
        colors={[template.gradient[0], template.gradient[1]]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.poster}
      >
        <View style={styles.iconWrap}>
          <Ionicons name={template.icon} size={26} color="rgba(255, 255, 255, 0.92)" />
        </View>

        <View style={styles.topRow}>
          <View style={styles.categoryChip}>
            <AppText variant="caption" color={colors.white} style={styles.categoryText}>
              {template.category}
            </AppText>
          </View>
          {template.pro ? <Tag label="Pro" tone="pro" /> : null}
        </View>

        <View style={styles.posterFooter}>
          <Ionicons name="play-circle" size={16} color="rgba(255, 255, 255, 0.9)" />
          <AppText variant="caption" color={colors.white} style={styles.duration}>
            {Math.round(template.durationMs / 1000)}s
          </AppText>
        </View>
      </LinearGradient>

      <AppText variant="bodySmall" color={colors.text} style={styles.title} numberOfLines={1}>
        {template.title}
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    width: 118,
    gap: 6,
  },
  pressed: {
    opacity: 0.85,
  },
  poster: {
    height: 158,
    borderRadius: radii.md,
    overflow: 'hidden',
    padding: spacing.sm,
    justifyContent: 'space-between',
  },
  iconWrap: {
    alignSelf: 'center',
    marginTop: 38,
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: 'rgba(6, 6, 10, 0.26)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  topRow: {
    position: 'absolute',
    top: spacing.sm,
    left: spacing.sm,
    right: spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  categoryChip: {
    backgroundColor: 'rgba(6, 6, 10, 0.45)',
    borderRadius: radii.pill,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  categoryText: {
    fontSize: 9,
    lineHeight: 12,
    fontFamily: fontFamily.bodyBold,
    letterSpacing: 0.4,
  },
  posterFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  duration: {
    fontFamily: fontFamily.bodySemiBold,
  },
  title: {
    fontFamily: fontFamily.bodyMedium,
  },
});
