import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { colors, fontFamily, spacing } from '@reelix/shared';
import { AppText } from './AppText';

export type NavKey = 'home' | 'templates' | 'projects' | 'profile';

const ITEMS: Array<{
  key: NavKey;
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  activeIcon: keyof typeof Ionicons.glyphMap;
}> = [
  { key: 'home', label: 'Home', icon: 'home-outline', activeIcon: 'home' },
  { key: 'templates', label: 'Templates', icon: 'grid-outline', activeIcon: 'grid' },
  { key: 'projects', label: 'Projects', icon: 'folder-outline', activeIcon: 'folder' },
  { key: 'profile', label: 'Profile', icon: 'person-outline', activeIcon: 'person' },
];

interface Props {
  active: NavKey;
  onPress: (key: NavKey) => void;
}

export function BottomNav({ active, onPress }: Props) {
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.container, { paddingBottom: Math.max(insets.bottom, spacing.sm) }]}>
      {ITEMS.map((item) => {
        const isActive = item.key === active;
        return (
          <Pressable
            key={item.key}
            onPress={() => onPress(item.key)}
            accessibilityRole="tab"
            accessibilityState={{ selected: isActive }}
            accessibilityLabel={item.label}
            style={({ pressed }) => [styles.item, pressed && styles.pressed]}
          >
            <View style={[styles.iconWrap, isActive && styles.iconWrapActive]}>
              <Ionicons
                name={isActive ? item.activeIcon : item.icon}
                size={21}
                color={isActive ? colors.primary : colors.textFaint}
              />
            </View>
            <AppText
              variant="caption"
              color={isActive ? colors.primary : colors.textFaint}
              style={[styles.label, isActive && styles.labelActive]}
            >
              {item.label}
            </AppText>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    backgroundColor: colors.bgElevated,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: spacing.sm,
    paddingHorizontal: spacing.sm,
  },
  item: {
    flex: 1,
    alignItems: 'center',
    gap: 2,
    minHeight: 46,
    justifyContent: 'center',
  },
  pressed: {
    opacity: 0.7,
  },
  iconWrap: {
    width: 36,
    height: 26,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconWrapActive: {
    backgroundColor: colors.primarySoft,
  },
  label: {
    fontSize: 10,
    lineHeight: 13,
    fontFamily: fontFamily.bodyMedium,
  },
  labelActive: {
    fontFamily: fontFamily.bodySemiBold,
  },
});
