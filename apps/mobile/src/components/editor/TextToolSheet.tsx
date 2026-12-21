import { useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import {
  Pressable,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import {
  colors,
  createTextOverlay,
  fontFamily,
  formatDuration,
  radii,
  spacing,
  type TextAlign,
  type TimelineText,
} from '@reelix/shared';

import { AppText } from '../AppText';
import { Button } from '../Button';
import { BottomSheet } from './BottomSheet';
import {
  TEXT_ALIGNMENTS,
  TEXT_ANIMATIONS,
  TEXT_COLORS,
  TEXT_FONTS,
  TEXT_POSITIONS,
} from '../../data/editor';
import { textFontFamily } from '../../editor/textStyles';

const DURATIONS = [2_000, 3_000, 5_000];

interface Props {
  visible: boolean;
  initial: TimelineText | null;
  playheadMs: number;
  onClose: () => void;
  onPreview: (text: TimelineText | null) => void;
  onSave: (text: TimelineText) => void;
  onDelete: (id: string) => void;
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={styles.section}>
      <AppText variant="caption" color={colors.textFaint} style={styles.sectionLabel}>
        {title.toUpperCase()}
      </AppText>
      {children}
    </View>
  );
}

/** Add/edit a title with live preview, fonts, colours and entrance animation. */
export function TextToolSheet({
  visible,
  initial,
  playheadMs,
  onClose,
  onPreview,
  onSave,
  onDelete,
}: Props) {
  const [draft, setDraft] = useState<TimelineText | null>(null);
  const inputRef = useRef<any>(null);
  const shouldSelectDefaultRef = useRef(false);

  useEffect(() => {
    if (!visible) {
      setDraft(null);
      shouldSelectDefaultRef.current = false;
      return;
    }

    const next = initial
      ? { ...initial }
      : createTextOverlay({ startMs: Math.max(0, playheadMs) });
    // New overlays start with the default label; select it so typing replaces it.
    shouldSelectDefaultRef.current = !initial;
    setDraft(next);
  }, [visible, initial, playheadMs]);

  useEffect(() => {
    if (!visible || !draft || !shouldSelectDefaultRef.current) return;
    // autoFocus opens the keyboard; explicitly select the default text so the
    // first keystroke replaces it (Android does not always select on autoFocus).
    const id = setTimeout(() => {
      inputRef.current?.focus();
      inputRef.current?.setNativeProps?.({
        selection: { start: 0, end: draft.text.length },
      });
    }, 60);
    shouldSelectDefaultRef.current = false;
    return () => clearTimeout(id);
  }, [visible, draft]);

  useEffect(() => {
    if (visible) onPreview(draft);
  }, [draft, visible, onPreview]);

  useEffect(() => () => onPreview(null), [onPreview]);

  if (!draft) {
    return (
      <BottomSheet visible={visible} title="Add text" onClose={onClose}>
        <View />
      </BottomSheet>
    );
  }

  const patch = (next: Partial<TimelineText>) =>
    setDraft((current) => (current ? { ...current, ...next } : current));

  const setDuration = (durationMs: number) =>
    patch({ endMs: draft.startMs + durationMs });

  const isEditing = Boolean(initial);
  const canSave = draft.text.trim().length > 0;
  const durationMs = Math.max(0, draft.endMs - draft.startMs);
  const isDefaultText = draft.text.trim().toLowerCase() === 'your text';

  return (
    <BottomSheet
      visible={visible}
      title={isEditing ? 'Edit text' : 'Add text'}
      subtitle="The preview updates while you type"
      onClose={onClose}
      footer={
        <View style={styles.footer}>
          {isEditing ? (
            <Pressable
              onPress={() => onDelete(draft.id)}
              accessibilityRole="button"
              accessibilityLabel="Delete text"
              style={({ pressed }) => [styles.delete, pressed && styles.pressed]}
            >
              <Ionicons name="trash-outline" size={18} color={colors.danger} />
            </Pressable>
          ) : null}
          <Button
            label={isEditing ? 'Save changes' : 'Add text'}
            onPress={() => onSave({ ...draft, text: draft.text.trim() })}
            disabled={!canSave}
            style={styles.save}
          />
        </View>
      }
    >
      <TextInput
        ref={inputRef}
        value={draft.text}
        onChangeText={(text) => patch({ text })}
        onFocus={() => {
          // When a default/untouched label is focused, select all so typing
          // replaces it immediately (no manual delete).
          if (isDefaultText) {
            // Defer so Android applies selection after focus is established.
            setTimeout(() => {
              inputRef.current?.setNativeProps?.({
                selection: { start: 0, end: draft.text.length },
              });
            }, 0);
          }
        }}
        placeholder="Type a title…"
        placeholderTextColor={colors.textFaint}
        selectionColor={colors.primary}
        selectTextOnFocus={isDefaultText}
        maxLength={160}
        multiline
        autoFocus
        style={[
          styles.input,
          {
            color: draft.color,
            fontFamily: textFontFamily(draft.font),
          },
        ]}
      />

      <View style={styles.timingRow}>
        <View style={styles.timingPill}>
          <Ionicons name="time-outline" size={12} color={colors.textMuted} />
          <AppText variant="caption" color={colors.textMuted}>
            {formatDuration(draft.startMs)} – {formatDuration(draft.endMs)}
          </AppText>
        </View>
        <View style={styles.durationChips}>
          {DURATIONS.map((duration) => (
            <Pressable
              key={duration}
              onPress={() => setDuration(duration)}
              accessibilityRole="button"
              accessibilityLabel={`Show for ${duration / 1000} seconds`}
              style={[
                styles.durationChip,
                Math.abs(durationMs - duration) < 50 && styles.durationChipActive,
              ]}
            >
              <AppText
                variant="caption"
                color={
                  Math.abs(durationMs - duration) < 50 ? colors.white : colors.textMuted
                }
              >
                {duration / 1000}s
              </AppText>
            </Pressable>
          ))}
        </View>
      </View>

      <Section title="Font">
        <View style={styles.row}>
          {TEXT_FONTS.map((font) => {
            const active = draft.font === font.id;
            return (
              <Pressable
                key={font.id}
                onPress={() => patch({ font: font.id })}
                accessibilityRole="button"
                accessibilityLabel={`${font.label} font`}
                style={[styles.fontChip, active && styles.chipActive]}
              >
                <AppText
                  style={[styles.fontSample, { fontFamily: textFontFamily(font.id) }]}
                  color={active ? colors.white : colors.text}
                >
                  {font.sample}
                </AppText>
                <AppText
                  variant="caption"
                  color={active ? colors.white : colors.textFaint}
                >
                  {font.label}
                </AppText>
              </Pressable>
            );
          })}
        </View>
      </Section>

      <Section title="Colour">
        <View style={styles.row}>
          {TEXT_COLORS.map((color) => {
            const active = draft.color === color;
            return (
              <Pressable
                key={color}
                onPress={() => patch({ color })}
                accessibilityRole="button"
                accessibilityLabel={`Text colour ${color}`}
                style={[
                  styles.swatch,
                  { backgroundColor: color },
                  color === '#FFFFFF' && styles.swatchLight,
                  active && styles.swatchActive,
                ]}
              >
                {active ? (
                  <Ionicons
                    name="checkmark"
                    size={15}
                    color={color === '#FFFFFF' || color === '#FFD166' ? colors.black : colors.white}
                  />
                ) : null}
              </Pressable>
            );
          })}
        </View>
      </Section>

      <Section title="Entrance">
        <View style={styles.row}>
          {TEXT_ANIMATIONS.map((animation) => {
            const active = draft.animation === animation.id;
            return (
              <Pressable
                key={animation.id}
                onPress={() => patch({ animation: animation.id })}
                accessibilityRole="button"
                accessibilityLabel={`${animation.label} animation`}
                style={[styles.pill, active && styles.chipActive]}
              >
                <AppText
                  variant="caption"
                  color={active ? colors.white : colors.textMuted}
                  style={styles.pillText}
                >
                  {animation.label}
                </AppText>
              </Pressable>
            );
          })}
        </View>
      </Section>

      <Section title="Position">
        <View style={styles.row}>
          {TEXT_POSITIONS.map((position) => {
            const active = Math.abs(draft.y - position.y) < 0.02;
            return (
              <Pressable
                key={position.label}
                onPress={() => patch({ y: position.y })}
                accessibilityRole="button"
                accessibilityLabel={`${position.label} position`}
                style={[styles.pill, active && styles.chipActive]}
              >
                <AppText
                  variant="caption"
                  color={active ? colors.white : colors.textMuted}
                  style={styles.pillText}
                >
                  {position.label}
                </AppText>
              </Pressable>
            );
          })}
        </View>
      </Section>

      <Section title="Alignment & size">
        <View style={styles.alignRow}>
          <View style={styles.row}>
            {TEXT_ALIGNMENTS.map((alignment) => {
              const active = draft.align === alignment.id;
              return (
                <Pressable
                  key={alignment.id}
                  onPress={() => patch({ align: alignment.id as TextAlign })}
                  accessibilityRole="button"
                  accessibilityLabel={`${alignment.label} aligned`}
                  style={[styles.iconChip, active && styles.chipActive]}
                >
                  <Ionicons
                    name={alignment.icon as keyof typeof Ionicons.glyphMap}
                    size={17}
                    color={active ? colors.white : colors.textMuted}
                  />
                </Pressable>
              );
            })}
          </View>

          <View style={styles.sizeStepper}>
            <Pressable
              onPress={() => patch({ fontSize: Math.max(12, draft.fontSize - 2) })}
              accessibilityRole="button"
              accessibilityLabel="Smaller text"
              style={styles.stepButton}
            >
              <Ionicons name="remove" size={16} color={colors.text} />
            </Pressable>
            <AppText variant="bodySmall" color={colors.text} style={styles.sizeValue}>
              {Math.round(draft.fontSize)}
            </AppText>
            <Pressable
              onPress={() => patch({ fontSize: Math.min(64, draft.fontSize + 2) })}
              accessibilityRole="button"
              accessibilityLabel="Larger text"
              style={styles.stepButton}
            >
              <Ionicons name="add" size={16} color={colors.text} />
            </Pressable>
          </View>
        </View>
      </Section>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  input: {
    minHeight: 56,
    maxHeight: 120,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    backgroundColor: colors.surface,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    fontSize: 22,
    lineHeight: 30,
    textAlign: 'center',
  },
  timingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: spacing.sm,
    gap: spacing.sm,
  },
  timingPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: radii.pill,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  durationChips: {
    flexDirection: 'row',
    gap: 4,
  },
  durationChip: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: radii.pill,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  durationChipActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  section: {
    marginTop: spacing.md,
  },
  sectionLabel: {
    fontSize: 9,
    letterSpacing: 0.8,
    marginBottom: 6,
    fontFamily: fontFamily.bodySemiBold,
  },
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  fontChip: {
    flex: 1,
    minWidth: 68,
    alignItems: 'center',
    paddingVertical: spacing.sm,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    gap: 2,
  },
  fontSample: {
    fontSize: 20,
    lineHeight: 24,
  },
  chipActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  swatch: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  swatchLight: {
    borderWidth: 1,
    borderColor: colors.borderStrong,
  },
  swatchActive: {
    borderWidth: 2,
    borderColor: colors.primary,
  },
  pill: {
    paddingHorizontal: spacing.md,
    paddingVertical: 7,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  pillText: {
    fontFamily: fontFamily.bodySemiBold,
  },
  iconChip: {
    width: 40,
    height: 36,
    borderRadius: radii.sm,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  alignRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  sizeStepper: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  stepButton: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sizeValue: {
    minWidth: 28,
    textAlign: 'center',
    fontFamily: fontFamily.bodySemiBold,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  delete: {
    width: 52,
    height: 52,
    borderRadius: radii.md,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.dangerSoft,
    borderWidth: 1,
    borderColor: 'rgba(255, 93, 108, 0.3)',
  },
  pressed: {
    opacity: 0.8,
  },
  save: {
    flex: 1,
  },
});
