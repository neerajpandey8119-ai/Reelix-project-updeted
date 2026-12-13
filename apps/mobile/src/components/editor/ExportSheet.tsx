import { Fragment, useCallback, useEffect, useRef, useState } from 'react';
import { Alert, ActivityIndicator, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import {
  colors,
  exportResolutionFor,
  fontFamily,
  FRAME_RATE_LABELS,
  formatDuration,
  QUALITY_LABELS,
  radii,
  RESOLUTION_LABELS,
  spacing,
  type ExportPlanIssue,
  type ExportSettings,
  type MediaAsset,
  type Timeline,
} from '@reelix/shared';

import { AppText } from '../AppText';
import { Button } from '../Button';
import { BottomSheet } from './BottomSheet';
import { ExportSettingsSheet } from './ExportSettingsSheet';
import {
  cancelExport,
  exportTimeline,
  ExportCancelledError,
  ExportPlanError,
  formatFileSize,
  saveExportToGallery,
  type ExportOutcome,
} from '../../editor/export';
import { useExportSettingsStore } from '../../stores/exportSettingsStore';

type Phase = 'idle' | 'exporting' | 'done' | 'error';

interface Props {
  visible: boolean;
  title: string;
  timeline: Timeline;
  mediaById: ReadonlyMap<string, MediaAsset>;
  onClose: () => void;
}

function SummaryRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.summaryRow}>
      <AppText variant="bodySmall" color={colors.textMuted}>
        {label}
      </AppText>
      <AppText variant="bodySmall" style={styles.summaryValue}>
        {value}
      </AppText>
    </View>
  );
}

/** Export flow: plan summary, native render progress, then save to gallery. */
export function ExportSheet({ visible, title, timeline, mediaById, onClose }: Props) {
  const [phase, setPhase] = useState<Phase>('idle');
  const [progress, setProgress] = useState(0);
  const [result, setResult] = useState<ExportOutcome | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [issues, setIssues] = useState<ExportPlanIssue[]>([]);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const settings = useExportSettingsStore((state) => state.settings);
  const updateSettings = useExportSettingsStore((state) => state.updateSettings);
  const [settingsSheet, setSettingsSheet] = useState(false);

  const aliveRef = useRef(false);

  const reset = useCallback(() => {
    setPhase('idle');
    setProgress(0);
    setResult(null);
    setError(null);
    setIssues([]);
    setSaving(false);
    setSaved(false);
  }, []);

  useEffect(() => {
    aliveRef.current = visible;
    if (visible) {
      reset();
    } else {
      cancelExport();
    }
  }, [reset, visible]);

  const dims = exportResolutionFor(timeline.aspectRatio, settings.resolution);
  const textCount = timeline.texts?.length ?? 0;
  const outputLabel = `${dims.width} × ${dims.height}`;

  const startExport = useCallback(async () => {
    setPhase('exporting');
    setProgress(0);
    setResult(null);
    setError(null);
    setIssues([]);
    setSaved(false);

    try {
      const outcome = await exportTimeline({
        timeline,
        mediaById,
        title,
        settings,
        onProgress: (value) => {
          if (aliveRef.current) setProgress(value);
        },
      });

      if (!aliveRef.current) return;
      setResult(outcome);
      setPhase('done');
    } catch (caught) {
      if (!aliveRef.current) return;

      if (caught instanceof ExportCancelledError) {
        setPhase('idle');
        setProgress(0);
        return;
      }

      if (caught instanceof ExportPlanError) {
        setIssues(caught.issues);
        setError(caught.message);
        setPhase('error');
        return;
      }

      setError(
        caught instanceof Error ? caught.message : 'The export failed unexpectedly.',
      );
      setPhase('error');
    }
  }, [mediaById, timeline, title]);

  const saveToGallery = useCallback(async () => {
    if (!result) return;
    setSaving(true);

    try {
      await saveExportToGallery(result.uri);
      if (!aliveRef.current) return;
      setSaved(true);
    } catch (caught) {
      Alert.alert(
        'Could not save to gallery',
        caught instanceof Error
          ? caught.message
          : 'Allow photo access in system settings and try again.',
      );
    } finally {
      if (aliveRef.current) setSaving(false);
    }
  }, [result]);

  const handleClose = useCallback(() => {
    if (phase === 'exporting') cancelExport();
    onClose();
  }, [onClose, phase]);

  const percent = Math.round(Math.max(0, Math.min(1, progress)) * 100);

  return (
    <>
      <BottomSheet
      visible={visible}
      title="Export project"
      subtitle={`${RESOLUTION_LABELS[settings.resolution]} · ${timeline.aspectRatio} · MP4`}
      onClose={handleClose}
      scroll={phase !== 'exporting'}
      footer={
        phase === 'idle' ? (
          <View style={styles.footerStack}>
            <Button
              label={`Export ${RESOLUTION_LABELS[settings.resolution]} video`}
              onPress={startExport}
              leftIcon={<Ionicons name="download-outline" size={18} color={colors.white} />}
            />
            <Button
              label="Settings"
              variant="secondary"
              onPress={() => setSettingsSheet(true)}
              leftIcon={<Ionicons name="settings-outline" size={18} color={colors.white} />}
            />
          </View>
        ) : phase === 'exporting' ? (
          <Button
            label="Cancel export"
            variant="secondary"
            onPress={handleClose}
          />
        ) : phase === 'done' ? (
          <View style={styles.footerStack}>
            {saved ? (
              <Button label="Done" onPress={handleClose} />
            ) : (
              <>
                <Button
                  label="Save to gallery"
                  onPress={saveToGallery}
                  loading={saving}
                  leftIcon={
                    <Ionicons name="images-outline" size={18} color={colors.white} />
                  }
                />
                <Button
                  label="Not now"
                  variant="secondary"
                  onPress={handleClose}
                  disabled={saving}
                />
              </>
            )}
          </View>
        ) : (
          <View style={styles.footerStack}>
            <Button label="Try again" onPress={startExport} />
            <Button label="Close" variant="secondary" onPress={handleClose} />
          </View>
        )
      }
    >
      {phase === 'idle' ? (
        <View style={styles.section}>
          <View style={styles.summaryCard}>
            <SummaryRow label="Resolution" value={outputLabel} />
            <SummaryRow label="Frame rate" value={FRAME_RATE_LABELS[settings.frameRate]} />
            <SummaryRow label="Quality" value={QUALITY_LABELS[settings.quality]} />
            <SummaryRow label="Duration" value={formatDuration(timeline.durationMs)} />
            <SummaryRow
              label="Clips"
              value={`${timeline.clips.length} ${timeline.clips.length === 1 ? 'clip' : 'clips'}`}
            />
            <SummaryRow
              label="Titles"
              value={textCount === 1 ? '1 title' : `${textCount} titles`}
            />
          </View>

          <View style={styles.note}>
            <Ionicons name="sparkles-outline" size={16} color={colors.primary} />
            <AppText variant="bodySmall" color={colors.textMuted} style={styles.noteText}>
              Native render: trim, speed, crop, filters, clip transitions and titles.
              Music plays back during preview; export mixing lands in a later step.
            </AppText>
          </View>

          <AppText variant="caption" color={colors.textFaint} style={styles.hint}>
            Keep Reelix in the foreground while it renders. A 30 s reel usually takes
            under a minute on a recent phone.
          </AppText>
        </View>
      ) : null}

      {phase === 'exporting' ? (
        <View style={styles.section}>
          <View style={styles.exportingHeader}>
            <View style={styles.renderIcon}>
              <ActivityIndicator color={colors.primary} size="small" />
            </View>
            <View style={styles.exportingCopy}>
              <AppText variant="h3">Rendering 1080p</AppText>
              <AppText variant="caption" color={colors.textMuted}>
                Compositing clips, titles and transitions…
              </AppText>
            </View>
            <AppText variant="h3" color={colors.primary}>
              {percent}%
            </AppText>
          </View>

          <View
            style={styles.progressTrack}
            accessibilityRole="progressbar"
            accessibilityValue={{ min: 0, max: 100, now: percent }}
          >
            <View style={[styles.progressFill, { width: `${Math.max(2, percent)}%` }]} />
          </View>

          <View style={styles.progressMeta}>
            <SummaryRow label="Output" value={outputLabel} />
            <SummaryRow label="Length" value={formatDuration(timeline.durationMs)} />
          </View>

          <AppText variant="caption" color={colors.textFaint} style={styles.hint}>
            Cancelling discards the partial file. Your draft stays untouched.
          </AppText>
        </View>
      ) : null}

      {phase === 'done' && result ? (
        <View style={styles.section}>
          <View style={styles.successIcon}>
            <Ionicons name="checkmark" size={28} color={colors.success} />
          </View>

          <View style={styles.doneHeading}>
            <AppText variant="h2" style={styles.doneTitle}>
              Export complete
            </AppText>
            <AppText variant="bodySmall" color={colors.textMuted} style={styles.doneCopy}>
              {result.fileName}
            </AppText>
          </View>

          <View style={styles.summaryCard}>
            <SummaryRow label="Resolution" value={`${result.width} × ${result.height}`} />
            <SummaryRow label="Duration" value={formatDuration(result.durationMs)} />
            <SummaryRow label="File size" value={formatFileSize(result.fileSizeBytes)} />
            <SummaryRow label="Format" value="H.264 · MP4" />
          </View>

          {saved ? (
            <View style={styles.savedRow}>
              <Ionicons name="checkmark-circle" size={16} color={colors.success} />
              <AppText variant="caption" color={colors.success}>
                Saved to your gallery
              </AppText>
            </View>
          ) : (
            <AppText variant="caption" color={colors.textFaint} style={styles.hint}>
              The file lives in the app cache until you save it to the gallery.
            </AppText>
          )}
        </View>
      ) : null}

      {phase === 'error' ? (
        <View style={styles.section}>
          <View style={styles.errorIcon}>
            <Ionicons name="alert-circle-outline" size={28} color={colors.danger} />
          </View>

          <View style={styles.doneHeading}>
            <AppText variant="h3">Export failed</AppText>
            <AppText variant="bodySmall" color={colors.textMuted} style={styles.doneCopy}>
              {error ?? 'Something interrupted the render.'}
            </AppText>
          </View>

          {issues.length > 0 ? (
            <View style={styles.issueCard}>
              {issues.map((issue) => (
                <View key={`${issue.code}-${issue.clipId ?? issue.textId ?? issue.message}`} style={styles.issueRow}>
                  <Ionicons name="ellipse" size={5} color={colors.textFaint} />
                  <AppText variant="caption" color={colors.textMuted} style={styles.issueText}>
                    {issue.message}
                  </AppText>
                </View>
              ))}
            </View>
          ) : null}

          <AppText variant="caption" color={colors.textFaint} style={styles.hint}>
            Nothing was saved. You can fix the issue and render again.
          </AppText>
        </View>
      ) : null}
    </BottomSheet>

    <ExportSettingsSheet
      visible={settingsSheet}
      settings={settings}
      onClose={() => setSettingsSheet(false)}
      onChange={(next) => {
        updateSettings(next);
      }}
    />
    </>
  );
}

const styles = StyleSheet.create({
  section: {
    gap: spacing.md,
    paddingTop: spacing.xs,
  },
  summaryCard: {
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    gap: 8,
  },
  summaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  summaryValue: {
    fontFamily: fontFamily.bodySemiBold,
    color: colors.text,
  },
  note: {
    flexDirection: 'row',
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radii.md,
    backgroundColor: colors.primarySoft,
    borderWidth: 1,
    borderColor: 'rgba(106, 69, 255, 0.24)',
  },
  noteText: {
    flex: 1,
  },
  hint: {
    lineHeight: 16,
  },
  footerStack: {
    gap: spacing.sm,
    paddingBottom: spacing.xs,
  },
  exportingHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingTop: spacing.xs,
  },
  renderIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primarySoft,
  },
  exportingCopy: {
    flex: 1,
    gap: 1,
  },
  progressTrack: {
    height: 8,
    borderRadius: 4,
    overflow: 'hidden',
    backgroundColor: colors.surfaceHigh,
    borderWidth: 1,
    borderColor: colors.border,
  },
  progressFill: {
    height: '100%',
    borderRadius: 4,
    backgroundColor: colors.primary,
  },
  progressMeta: {
    borderRadius: radii.md,
    backgroundColor: colors.surface,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    gap: 8,
  },
  successIcon: {
    alignSelf: 'center',
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.successSoft,
    borderWidth: 1,
    borderColor: 'rgba(56, 217, 150, 0.32)',
  },
  errorIcon: {
    alignSelf: 'center',
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.dangerSoft,
    borderWidth: 1,
    borderColor: 'rgba(255, 93, 108, 0.32)',
  },
  doneHeading: {
    alignItems: 'center',
    gap: 4,
  },
  doneTitle: {
    textAlign: 'center',
  },
  doneCopy: {
    textAlign: 'center',
  },
  savedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
  },
  issueCard: {
    gap: 6,
    padding: spacing.md,
    borderRadius: radii.md,
    backgroundColor: colors.dangerSoft,
    borderWidth: 1,
    borderColor: 'rgba(255, 93, 108, 0.22)',
  },
  issueRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  issueText: {
    flex: 1,
  },
});
