import { StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, fontFamily, radii, spacing } from '@reelix/shared';
import { AppText } from './AppText';
import { Tag } from './Tag';

export type OnboardingVisualKind = 'timeline' | 'layers' | 'ai';

export function OnboardingVisual({ kind }: { kind: OnboardingVisualKind }) {
  return (
    <View style={styles.frame}>
      <View style={[styles.glow, styles.glowPrimary]} />
      <View style={[styles.glow, styles.glowPro]} />
      {kind === 'timeline' ? (
        <TimelineVisual />
      ) : kind === 'layers' ? (
        <LayersVisual />
      ) : (
        <AiVisual />
      )}
    </View>
  );
}

function TimelineVisual() {
  return (
    <View style={styles.content}>
      <View style={styles.previewRow}>
        <View style={styles.preview}>
          <Ionicons name="play" size={15} color={colors.white} />
        </View>
        <View style={styles.previewMeta}>
          <AppText variant="caption" color={colors.textFaint} style={styles.kicker}>
            9:16 PREVIEW
          </AppText>
          <AppText variant="bodySmall" color={colors.textMuted}>
            00:12 / 00:42
          </AppText>
          <View style={styles.progressTrack}>
            <View style={styles.progressFill} />
          </View>
        </View>
      </View>

      <View style={styles.timeline}>
        <View style={styles.track}>
          <View style={[styles.clip, { width: '38%', backgroundColor: colors.primary }]} />
          <View style={[styles.clip, { width: '24%', backgroundColor: '#8B6DFF' }]} />
          <View style={[styles.clip, { width: '16%', backgroundColor: '#4C2FD6' }]} />
        </View>
        <View style={styles.track}>
          <View style={[styles.clip, { width: '30%', backgroundColor: colors.pro }]} />
          <View
            style={[styles.clip, { width: '44%', backgroundColor: 'rgba(255, 138, 61, 0.45)' }]}
          />
        </View>
        <View style={styles.track}>
          <View style={[styles.clip, { width: '64%', backgroundColor: colors.surfaceHigher }]} />
        </View>
        <View style={styles.playhead} />
      </View>

      <View style={styles.footRow}>
        <AppText variant="caption" color={colors.textFaint}>Trim</AppText>
        <AppText variant="caption" color={colors.textFaint}>Split</AppText>
        <AppText variant="caption" color={colors.textFaint}>Reorder</AppText>
        <View style={styles.flex} />
        <AppText variant="caption" color={colors.textFaint}>Undo / redo</AppText>
      </View>
    </View>
  );
}

const LAYERS = [
  { label: 'V2', color: colors.pro, width: '46%' },
  { label: 'V1', color: colors.primary, width: '82%' },
  { label: 'T1', color: '#8B6DFF', width: '34%' },
  { label: 'A1', color: colors.success, width: '58%' },
] as const;

function LayersVisual() {
  return (
    <View style={styles.content}>
      <View style={styles.layers}>
        {LAYERS.map((layer) => (
          <View key={layer.label} style={styles.layerRow}>
            <View style={styles.layerBadge}>
              <AppText variant="caption" color={colors.textMuted} style={styles.layerBadgeText}>
                {layer.label}
              </AppText>
            </View>
            <View style={styles.flex}>
              <View
                style={[styles.layerClip, { width: layer.width, backgroundColor: layer.color }]}
              />
            </View>
          </View>
        ))}

        <View style={styles.addTrack}>
          <Ionicons name="add" size={14} color={colors.textMuted} />
          <AppText variant="caption" color={colors.textMuted}>Add track</AppText>
        </View>
      </View>

      <View style={styles.layersFoot}>
        <Tag label="No layer cap" tone="primary" />
      </View>
    </View>
  );
}

const WAVE = [10, 18, 26, 14, 22, 9, 19, 28, 13, 24, 11, 17];

function AiVisual() {
  return (
    <View style={styles.content}>
      <View style={styles.aiCard}>
        <View style={styles.aiCaption}>
          <AppText variant="bodySmall" style={{ fontFamily: fontFamily.bodySemiBold }}>
            Namaste dosto
          </AppText>
          <AppText variant="caption" color={colors.textFaint} style={styles.aiCaptionMeta}>
            Auto captions · Hinglish
          </AppText>
        </View>
        <View style={styles.wave}>
          {WAVE.map((height, index) => (
            <View
              key={index}
              style={[
                styles.waveBar,
                {
                  height,
                  backgroundColor: index % 3 === 0 ? colors.pro : colors.primary,
                },
              ]}
            />
          ))}
        </View>
      </View>

      <View style={styles.chips}>
        <Tag label="Remove BG" tone="primary" />
        <Tag label="AI trim" tone="neutral" />
        <Tag label="Enhance" tone="pro" />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  frame: {
    height: 240,
    borderRadius: radii.xl,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg + 2,
    overflow: 'hidden',
    justifyContent: 'center',
  },
  glow: {
    position: 'absolute',
    width: 180,
    height: 180,
    borderRadius: 999,
  },
  glowPrimary: {
    backgroundColor: colors.primarySoft,
    top: -80,
    right: -60,
  },
  glowPro: {
    backgroundColor: colors.proSoft,
    bottom: -90,
    left: -70,
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    gap: spacing.md,
  },
  flex: {
    flex: 1,
  },
  previewRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md + 2,
  },
  preview: {
    width: 54,
    height: 96,
    borderRadius: radii.sm,
    backgroundColor: '#241B45',
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  previewMeta: {
    flex: 1,
  },
  kicker: {
    letterSpacing: 1.1,
  },
  progressTrack: {
    height: 3,
    borderRadius: radii.pill,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    marginTop: spacing.sm,
    overflow: 'hidden',
  },
  progressFill: {
    width: '46%',
    height: 3,
    borderRadius: radii.pill,
    backgroundColor: colors.primary,
  },
  timeline: {
    gap: spacing.sm,
    position: 'relative',
  },
  track: {
    flexDirection: 'row',
    gap: 4,
    height: 18,
    borderRadius: 4,
    overflow: 'hidden',
  },
  clip: {
    height: 18,
    borderRadius: 4,
  },
  playhead: {
    position: 'absolute',
    left: '45%',
    top: -2,
    bottom: -2,
    width: 2,
    borderRadius: 1,
    backgroundColor: colors.white,
    opacity: 0.9,
  },
  footRow: {
    flexDirection: 'row',
    gap: spacing.md,
    alignItems: 'center',
  },
  layers: {
    gap: spacing.sm + 2,
  },
  layerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  layerBadge: {
    width: 26,
    height: 18,
    borderRadius: 4,
    backgroundColor: colors.surfaceHigher,
    alignItems: 'center',
    justifyContent: 'center',
  },
  layerBadgeText: {
    fontSize: 9,
    lineHeight: 11,
    letterSpacing: 0.5,
  },
  layerClip: {
    height: 18,
    borderRadius: 4,
  },
  addTrack: {
    height: 30,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: colors.borderStrong,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  layersFoot: {
    alignItems: 'flex-end',
  },
  aiCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.03)',
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.md,
    padding: spacing.md,
    gap: spacing.md,
  },
  aiCaption: {
    alignSelf: 'flex-start',
    backgroundColor: colors.bgElevated,
    borderRadius: radii.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border,
  },
  aiCaptionMeta: {
    marginTop: 2,
  },
  wave: {
    height: 32,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  waveBar: {
    width: 3,
    borderRadius: 2,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
});
