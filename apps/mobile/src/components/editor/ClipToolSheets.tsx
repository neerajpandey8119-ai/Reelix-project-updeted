import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import {
  Alert,
  Pressable,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import {
  ASPECT_RATIOS,
  ASPECT_RATIO_VALUE,
  colors,
  fontFamily,
  formatDuration,
  MIN_CLIP_DURATION_MS,
  radii,
  spacing,
  type AspectRatio,
  type ClipTransition,
  type CropMode,
  type FilterId,
  type MediaAsset,
  type TimelineClip,
} from '@reelix/shared';

import { AppText } from '../AppText';
import { Button } from '../Button';
import { BottomSheet } from './BottomSheet';
import {
  SPEED_OPTIONS,
  TRANSITION_OPTIONS,
  TRIM_STEP_MS,
  VIDEO_FILTERS,
} from '../../data/editor';

interface SheetProps {
  visible: boolean;
  onClose: () => void;
}

function OptionCard({
  active,
  onPress,
  children,
  style,
}: {
  active: boolean;
  onPress: () => void;
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={[styles.option, style, active && styles.optionActive]}
    >
      {children}
    </Pressable>
  );
}

export function SpeedSheet({
  visible,
  clip,
  onClose,
  onSelect,
}: SheetProps & {
  clip: TimelineClip | null;
  onSelect: (speed: number) => void;
}) {
  const current = clip?.speed ?? 1;

  return (
    <BottomSheet
      visible={visible}
      title="Speed"
      subtitle="Timeline length updates automatically"
      onClose={onClose}
      scroll={false}
    >
      <View style={styles.row}>
        {SPEED_OPTIONS.map((speed) => {
          const active = Math.abs(current - speed) < 0.01;
          return (
            <OptionCard
              key={speed}
              active={active}
              onPress={() => onSelect(speed)}
              style={styles.speedCard}
            >
              <AppText
                variant="h3"
                color={active ? colors.white : colors.text}
                style={styles.speedValue}
              >
                {speed}x
              </AppText>
              <AppText
                variant="caption"
                color={active ? 'rgba(255,255,255,0.8)' : colors.textFaint}
              >
                {speed < 1 ? 'Slow' : speed === 1 ? 'Normal' : 'Fast'}
              </AppText>
            </OptionCard>
          );
        })}
      </View>
      <AppText variant="caption" color={colors.textFaint} style={styles.note}>
        Slowing a clip doubles its timeline length; speeding it up shortens the reel.
      </AppText>
    </BottomSheet>
  );
}

export function FilterSheet({
  visible,
  clip,
  onClose,
  onSelect,
}: SheetProps & {
  clip: TimelineClip | null;
  onSelect: (filter: FilterId) => void;
}) {
  const current = clip?.filter ?? 'none';

  return (
    <BottomSheet
      visible={visible}
      title="Filters"
      subtitle="The stage previews an approximation; the export applies the real filter"
      onClose={onClose}
    >
      <View style={styles.filterGrid}>
        {VIDEO_FILTERS.map((filter) => {
          const active = current === filter.id;
          return (
            <Pressable
              key={filter.id}
              onPress={() => onSelect(filter.id)}
              accessibilityRole="button"
              accessibilityLabel={filter.label}
              style={styles.filterItem}
            >
              <View
                style={[
                  styles.filterSwatch,
                  { backgroundColor: filter.tint === 'transparent' ? colors.surfaceHigher : filter.tint },
                  active && styles.filterSwatchActive,
                ]}
              >
                <Ionicons
                  name={filter.id === 'none' ? 'image-outline' : 'color-filter-outline'}
                  size={18}
                  color={filter.tint === 'transparent' ? colors.textMuted : colors.white}
                />
              </View>
              <AppText
                variant="caption"
                color={active ? colors.text : colors.textMuted}
                style={styles.filterLabel}
              >
                {filter.label}
              </AppText>
            </Pressable>
          );
        })}
      </View>
    </BottomSheet>
  );
}

export function CropSheet({
  visible,
  clip,
  onClose,
  onSelect,
}: SheetProps & {
  clip: TimelineClip | null;
  onSelect: (crop: CropMode) => void;
}) {  const current = clip?.crop ?? 'fit';

  return (
    <BottomSheet
      visible={visible}
      title="Crop & fit"
      subtitle="Choose how the source fills the project frame"
      onClose={onClose}
      scroll={false}
    >
      <View style={styles.row}>
        {(
          [
            { id: 'fit' as CropMode, label: 'Fit', desc: 'Show the whole frame', icon: 'scan-outline' },
            { id: 'fill' as CropMode, label: 'Fill', desc: 'Crop to edges', icon: 'crop-outline' },
          ]
        ).map((mode) => {
          const active = current === mode.id;
          return (
            <OptionCard
              key={mode.id}
              active={active}
              onPress={() => onSelect(mode.id)}
              style={styles.cropCard}
            >
              <Ionicons
                name={mode.icon as keyof typeof Ionicons.glyphMap}
                size={22}
                color={active ? colors.white : colors.primary}
              />
              <AppText
                variant="bodySmall"
                color={active ? colors.white : colors.text}
                style={styles.cropTitle}
              >
                {mode.label}
              </AppText>
              <AppText
                variant="caption"
                color={active ? 'rgba(255,255,255,0.78)' : colors.textFaint}
              >
                {mode.desc}
              </AppText>
            </OptionCard>
          );
        })}
      </View>
    </BottomSheet>
  );
}

export function TransitionSheet({
  visible,
  clip,
  onClose,
  onSelect,
}: SheetProps & {
  clip: TimelineClip | null;
  onSelect: (transition: ClipTransition) => void;
}) {
  const current = clip?.transition ?? 'none';

  return (
    <BottomSheet
      visible={visible}
      title="Transitions"
      subtitle="Entrance effect at the start of this clip"
      onClose={onClose}
      scroll={false}
    >
      <View style={styles.transitionGrid}>
        {TRANSITION_OPTIONS.map((option) => {
          const active = current === option.id;
          return (
            <Pressable
              key={option.id}
              onPress={() => onSelect(option.id)}
              accessibilityRole="button"
              accessibilityLabel={`${option.label} transition`}
              style={[
                styles.transitionCard,
                active && styles.optionActive,
              ]}
            >
              <Ionicons
                name={option.icon as keyof typeof Ionicons.glyphMap}
                size={19}
                color={active ? colors.white : colors.primary}
              />
              <AppText
                variant="bodySmall"
                color={active ? colors.white : colors.text}
                style={styles.transitionTitle}
              >
                {option.label}
              </AppText>
              <AppText
                variant="caption"
                color={active ? 'rgba(255,255,255,0.78)' : colors.textFaint}
              >
                {option.desc}
              </AppText>
            </Pressable>
          );
        })}
      </View>
      {clip ? (
        <AppText variant="caption" color={colors.textFaint} style={styles.note}>
          Transitions play for 0.45 s when this clip starts. The frame preview
          updates as you scrub; the native exporter bakes the same effect into
          the exported video.
        </AppText>
      ) : null}
    </BottomSheet>
  );
}

export function TrimSheet({
  visible,
  clip,
  asset,
  onClose,
  onTrim,
  onMove,
  onDuplicate,
  onDelete,
}: SheetProps & {
  clip: TimelineClip | null;
  asset: MediaAsset | undefined;
  onTrim: (trimInMs: number, trimOutMs: number) => void;
  onMove: (offset: number) => void;
  onDuplicate: () => void;
  onDelete: () => void;
}) {
  const [trimIn, setTrimIn] = useState(0);
  const [trimOut, setTrimOut] = useState(0);

  useEffect(() => {
    if (!visible || !clip) return;
    setTrimIn(clip.trimInMs);
    setTrimOut(clip.trimOutMs);
  }, [visible, clip?.id, clip?.trimInMs, clip?.trimOutMs]);

  if (!clip) {
    return (
      <BottomSheet visible={visible} title="Trim clip" onClose={onClose}>
        <View />
      </BottomSheet>
    );
  }

  const sourceDuration = Math.max(
    clip.trimOutMs,
    asset?.durationMs && asset.durationMs > 0 ? asset.durationMs : 0,
    MIN_CLIP_DURATION_MS * 2,
  );
  const duration = Math.max(0, trimOut - trimIn);
  const applied = Math.abs(trimIn - clip.trimInMs) > 0.5 || Math.abs(trimOut - clip.trimOutMs) > 0.5;

  const nudgeIn = (delta: number) => {
    setTrimIn((value) =>
      Math.max(0, Math.min(value + delta, trimOut - MIN_CLIP_DURATION_MS)),
    );
  };

  const nudgeOut = (delta: number) => {
    setTrimOut((value) =>
      Math.min(sourceDuration, Math.max(value + delta, trimIn + MIN_CLIP_DURATION_MS)),
    );
  };

  return (
    <BottomSheet
      visible={visible}
      title="Trim clip"
      subtitle={`${asset?.filename ?? 'Clip'} · source ${formatDuration(sourceDuration)}`}
      onClose={onClose}
      footer={
        <View style={styles.footerRow}>
          <Button
            label="Apply trim"
            onPress={() => onTrim(trimIn, trimOut)}
            disabled={!applied}
            style={styles.flex}
          />
          <Pressable
            onPress={onDelete}
            accessibilityRole="button"
            accessibilityLabel="Delete clip"
            style={({ pressed }) => [styles.deleteButton, pressed && styles.pressed]}
          >
            <Ionicons name="trash-outline" size={19} color={colors.danger} />
          </Pressable>
        </View>
      }
    >
      <View style={styles.trimSummary}>
        <View style={styles.trimStat}>
          <AppText variant="caption" color={colors.textFaint}>
            CLIP LENGTH
          </AppText>
          <AppText variant="h3" style={styles.trimValue}>
            {formatDuration(duration)}
          </AppText>
        </View>
        <View style={styles.trimStat}>
          <AppText variant="caption" color={colors.textFaint}>
            IN / OUT
          </AppText>
          <AppText variant="bodySmall" color={colors.textMuted} style={styles.trimRange}>
            {formatDuration(trimIn)} → {formatDuration(trimOut)}
          </AppText>
        </View>
      </View>

      {[
        { label: 'Trim start', value: trimIn, onMinus: () => nudgeIn(-TRIM_STEP_MS), onPlus: () => nudgeIn(TRIM_STEP_MS) },
        { label: 'Trim end', value: trimOut, onMinus: () => nudgeOut(-TRIM_STEP_MS), onPlus: () => nudgeOut(TRIM_STEP_MS) },
      ].map((row) => (
        <View key={row.label} style={styles.trimRow}>
          <AppText variant="bodySmall" color={colors.text} style={styles.trimLabel}>
            {row.label}
          </AppText>
          <View style={styles.stepper}>
            <Pressable
              onPress={row.onMinus}
              accessibilityRole="button"
              accessibilityLabel={`${row.label} half a second earlier`}
              style={styles.stepButton}
            >
              <Ionicons name="remove" size={18} color={colors.text} />
            </Pressable>
            <AppText variant="bodySmall" color={colors.text} style={styles.stepValue}>
              {formatDuration(row.value)}
            </AppText>
            <Pressable
              onPress={row.onPlus}
              accessibilityRole="button"
              accessibilityLabel={`${row.label} half a second later`}
              style={styles.stepButton}
            >
              <Ionicons name="add" size={18} color={colors.text} />
            </Pressable>
          </View>
        </View>
      ))}

      <View style={styles.orderRow}>
        <Pressable
          onPress={() => onMove(-1)}
          accessibilityRole="button"
          accessibilityLabel="Move clip earlier"
          style={({ pressed }) => [styles.orderButton, pressed && styles.pressed]}
        >
          <Ionicons name="arrow-back" size={16} color={colors.text} />
          <AppText variant="caption" color={colors.text}>
            Move earlier
          </AppText>
        </Pressable>
        <Pressable
          onPress={() => onMove(1)}
          accessibilityRole="button"
          accessibilityLabel="Move clip later"
          style={({ pressed }) => [styles.orderButton, pressed && styles.pressed]}
        >
          <AppText variant="caption" color={colors.text}>
            Move later
          </AppText>
          <Ionicons name="arrow-forward" size={16} color={colors.text} />
        </Pressable>
        <Pressable
          onPress={onDuplicate}
          accessibilityRole="button"
          accessibilityLabel="Duplicate clip"
          style={({ pressed }) => [styles.orderButton, pressed && styles.pressed]}
        >
          <Ionicons name="copy-outline" size={16} color={colors.text} />
          <AppText variant="caption" color={colors.text}>
            Duplicate
          </AppText>
        </Pressable>
      </View>
    </BottomSheet>
  );
}

const AI_FEATURES = [
  {
    title: 'Auto captions',
    desc: 'Hindi, English and Hinglish subtitles',
    icon: 'text-outline',
    tone: colors.primary,
  },
  {
    title: 'Remove background',
    desc: 'Cut out the subject without a green screen',
    icon: 'cut-outline',
    tone: colors.pro,
  },
  {
    title: 'AI trim',
    desc: 'Find and cut silence automatically',
    icon: 'sparkles-outline',
    tone: colors.success,
  },
  {
    title: 'Enhance to 4K',
    desc: 'Upscale a 1080p clip for larger screens',
    icon: 'expand-outline',
    tone: colors.pro,
    pro: true,
  },
  {
    title: 'Smooth slow-mo',
    desc: 'Frame interpolation for 0.2x clips',
    icon: 'speedometer-outline',
    tone: colors.pro,
    pro: true,
  },
  {
    title: 'Beat sync',
    desc: 'Cut clips to the soundtrack rhythm',
    icon: 'pulse-outline',
    tone: colors.primary,
  },
] as const;

export function AISheet({ visible, onClose }: SheetProps) {
  const openFeature = (title: string) =>
    Alert.alert(
      title,
      'AI tools are shown in the demo UI and are delivered in Phase 2 with the cloud AI service.',
      [{ text: 'Got it' }],
    );

  return (
    <BottomSheet
      visible={visible}
      title="AI tools"
      subtitle="Phase 2 · requires the cloud AI service"
      onClose={onClose}
    >
      <View style={styles.aiList}>
        {AI_FEATURES.map((feature) => (
          <Pressable
            key={feature.title}
            onPress={() => openFeature(feature.title)}
            accessibilityRole="button"
            accessibilityLabel={feature.title}
            style={({ pressed }) => [styles.aiRow, pressed && styles.aiPressed]}
          >
            <View style={[styles.aiIcon, { backgroundColor: `${feature.tone}22` }]}>
              <Ionicons
                name={feature.icon as keyof typeof Ionicons.glyphMap}
                size={19}
                color={feature.tone}
              />
            </View>
            <View style={styles.aiMeta}>
              <View style={styles.aiTitleRow}>
                <AppText variant="bodySmall" color={colors.text} style={styles.aiTitle}>
                  {feature.title}
                </AppText>
                {'pro' in feature && feature.pro ? (
                  <View style={styles.proBadge}>
                    <AppText variant="caption" color={colors.pro} style={styles.proText}>
                      PRO
                    </AppText>
                  </View>
                ) : null}
              </View>
              <AppText variant="caption" color={colors.textFaint}>
                {feature.desc}
              </AppText>
            </View>
            <Ionicons name="chevron-forward" size={15} color={colors.textFaint} />
          </Pressable>
        ))}
      </View>
    </BottomSheet>
  );
}

export function AspectRatioSheet({
  visible,
  aspectRatio,
  onClose,
  onSelect,
}: SheetProps & {
  aspectRatio: AspectRatio;
  onSelect: (ratio: AspectRatio) => void;
}) {
  return (
    <BottomSheet
      visible={visible}
      title="Aspect ratio"
      subtitle="Changes the project frame and export shape"
      onClose={onClose}
      scroll={false}
    >
      <View style={styles.ratioRow}>
        {ASPECT_RATIOS.map((ratio) => {
          const active = aspectRatio === ratio;
          const value = ASPECT_RATIO_VALUE[ratio];
          const boxWidth = value >= 1 ? 54 : 54 * value;
          const boxHeight = value >= 1 ? 54 / value : 54;

          return (
            <Pressable
              key={ratio}
              onPress={() => onSelect(ratio)}
              accessibilityRole="button"
              accessibilityLabel={`${ratio} aspect ratio`}
              style={[styles.ratioCard, active && styles.optionActive]}
            >
              <View style={styles.ratioFrameWrap}>
                <View
                  style={[
                    styles.ratioFrame,
                    { width: boxWidth, height: boxHeight },
                    active && styles.ratioFrameActive,
                  ]}
                />
              </View>
              <AppText
                variant="caption"
                color={active ? colors.white : colors.textMuted}
                style={styles.ratioLabel}
              >
                {ratio}
              </AppText>
            </Pressable>
          );
        })}
      </View>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  option: {
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  optionActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  speedCard: {
    flex: 1,
    minWidth: 60,
    alignItems: 'center',
    paddingVertical: spacing.md,
    gap: 2,
  },
  speedValue: {
    fontFamily: fontFamily.headingBold,
  },
  note: {
    marginTop: spacing.md,
    textAlign: 'center',
  },
  filterGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
    paddingBottom: spacing.sm,
  },
  filterItem: {
    width: '29%',
    alignItems: 'center',
    gap: 5,
  },
  filterSwatch: {
    width: '100%',
    aspectRatio: 1,
    borderRadius: radii.md,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: colors.border,
  },
  filterSwatchActive: {
    borderColor: colors.primary,
  },
  filterLabel: {
    fontFamily: fontFamily.bodyMedium,
  },
  cropCard: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: spacing.lg,
    gap: 3,
  },
  cropTitle: {
    fontFamily: fontFamily.bodySemiBold,
    marginTop: 2,
  },
  transitionGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  transitionCard: {
    width: '31%',
    alignItems: 'center',
    gap: 2,
    paddingVertical: spacing.md,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  transitionTitle: {
    fontFamily: fontFamily.bodySemiBold,
    marginTop: 2,
  },
  trimSummary: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    padding: spacing.md,
    borderRadius: radii.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  trimStat: {
    gap: 3,
  },
  trimValue: {
    fontFamily: fontFamily.heading,
  },
  trimRange: {
    marginTop: 2,
  },
  trimRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: spacing.md,
  },
  trimLabel: {
    fontFamily: fontFamily.bodySemiBold,
  },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  stepButton: {
    width: 42,
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepValue: {
    minWidth: 46,
    textAlign: 'center',
    fontFamily: fontFamily.bodySemiBold,
  },
  orderRow: {
    flexDirection: 'row',
    gap: 6,
    marginTop: spacing.lg,
  },
  orderButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 10,
    borderRadius: radii.sm,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  pressed: {
    opacity: 0.75,
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  flex: {
    flex: 1,
  },
  deleteButton: {
    width: 52,
    height: 52,
    borderRadius: radii.md,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.dangerSoft,
    borderWidth: 1,
    borderColor: 'rgba(255, 93, 108, 0.3)',
  },
  aiList: {
    gap: 6,
  },
  aiRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.sm,
    borderRadius: radii.sm,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  aiPressed: {
    backgroundColor: colors.surfaceHigh,
  },
  aiIcon: {
    width: 38,
    height: 38,
    borderRadius: radii.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  aiMeta: {
    flex: 1,
    gap: 1,
  },
  aiTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  aiTitle: {
    fontFamily: fontFamily.bodySemiBold,
  },
  proBadge: {
    paddingHorizontal: 4,
    borderRadius: 3,
    backgroundColor: colors.proSoft,
  },
  proText: {
    fontSize: 8,
    lineHeight: 11,
    fontFamily: fontFamily.bodyBold,
  },
  ratioRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  ratioCard: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: spacing.md,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    gap: 6,
  },
  ratioFrameWrap: {
    width: 58,
    height: 58,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ratioFrame: {
    borderRadius: 4,
    borderWidth: 1.5,
    borderColor: colors.textFaint,
    backgroundColor: colors.surfaceHigh,
  },
  ratioFrameActive: {
    borderColor: colors.white,
    backgroundColor: 'rgba(255, 255, 255, 0.16)',
  },
  ratioLabel: {
    fontFamily: fontFamily.bodySemiBold,
  },
});
