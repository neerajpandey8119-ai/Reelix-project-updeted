import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, fontFamily, spacing } from '@reelix/shared';

import { AppText } from '../AppText';

export type EditorTool =
  | 'split'
  | 'trim'
  | 'transition'
  | 'text'
  | 'music'
  | 'speed'
  | 'filter'
  | 'crop'
  | 'ai';

const TOOLS: {
  key: EditorTool;
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  pro?: boolean;
}[] = [
  { key: 'split', label: 'Split', icon: 'cut-outline' },
  { key: 'trim', label: 'Trim', icon: 'resize-outline' },
  { key: 'transition', label: 'Transition', icon: 'swap-horizontal-outline' },
  { key: 'text', label: 'Text', icon: 'text-outline' },
  { key: 'music', label: 'Music', icon: 'musical-notes-outline' },
  { key: 'speed', label: 'Speed', icon: 'speedometer-outline' },
  { key: 'filter', label: 'Filters', icon: 'color-filter-outline' },
  { key: 'crop', label: 'Crop', icon: 'crop-outline' },
  { key: 'ai', label: 'AI', icon: 'sparkles-outline', pro: true },
];

interface Props {
  clipSelected: boolean;
  canSplit: boolean;
  onTool: (tool: EditorTool) => void;
}

/** Bottom tool rail from the editor screen. */
export function EditorToolbar({ clipSelected, canSplit, onTool }: Props) {
  return (
    <View style={styles.wrap}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.rail}
      >
        {TOOLS.map((tool) => {
          const requiresClip =
            tool.key === 'trim' ||
            tool.key === 'transition' ||
            tool.key === 'speed' ||
            tool.key === 'filter' ||
            tool.key === 'crop';
          const disabled = (requiresClip && !clipSelected) || (tool.key === 'split' && !canSplit);

          return (
            <Pressable
              key={tool.key}
              onPress={() => onTool(tool.key)}
              disabled={disabled}
              accessibilityRole="button"
              accessibilityLabel={tool.label}
              accessibilityState={{ disabled }}
              style={({ pressed }) => [styles.tool, pressed && !disabled && styles.pressed]}
            >
              <View
                style={[
                  styles.icon,
                  tool.pro && styles.iconPro,
                  disabled && styles.iconDisabled,
                ]}
              >
                <Ionicons
                  name={tool.icon}
                  size={19}
                  color={tool.pro ? colors.pro : disabled ? colors.textFaint : colors.text}
                />
              </View>
              <AppText
                variant="caption"
                color={disabled ? colors.textFaint : colors.textMuted}
                style={styles.label}
              >
                {tool.label}
              </AppText>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
    backgroundColor: colors.bgElevated,
    paddingTop: spacing.xs,
  },
  rail: {
    paddingHorizontal: spacing.md,
    gap: 2,
    paddingBottom: 2,
  },
  tool: {
    width: 56,
    alignItems: 'center',
    gap: 3,
    paddingVertical: 3,
  },
  pressed: {
    opacity: 0.7,
  },
  icon: {
    width: 40,
    height: 36,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  iconPro: {
    backgroundColor: colors.proSoft,
    borderColor: 'rgba(255, 138, 61, 0.32)',
  },
  iconDisabled: {
    opacity: 0.45,
  },
  label: {
    fontSize: 9.5,
    lineHeight: 12,
    fontFamily: fontFamily.bodyMedium,
  },
});
