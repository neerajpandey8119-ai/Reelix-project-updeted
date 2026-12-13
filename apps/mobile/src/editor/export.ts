import { Asset, requestPermissionsAsync } from 'expo-media-library';
import { Directory, File, Paths } from 'expo-file-system';
import { Platform } from 'react-native';
import {
  buildExportPlan,
  exportFileName,
  type ExportPlanIssue,
  type ExportSettings,
  type MediaAsset,
  type Timeline,
} from '@reelix/shared';

import {
  addExportProgressListener,
  cancelNativeExport,
  exportWithNativeRenderer,
  isReelixExportAvailable,
  type ReelixExportResult,
} from '../../modules/reelix-export';

/** The timeline cannot be rendered as-is; `issues` explains what to fix. */
export class ExportPlanError extends Error {
  readonly issues: ExportPlanIssue[];

  constructor(issues: ExportPlanIssue[]) {
    super(issues[0]?.message ?? 'This timeline cannot be exported yet.');
    this.name = 'ExportPlanError';
    this.issues = issues;
  }
}

/** The user pressed cancel; not a failure. */
export class ExportCancelledError extends Error {
  constructor() {
    super('The export was cancelled.');
    this.name = 'ExportCancelledError';
  }
}

export interface ExportTimelineOptions {
  timeline: Timeline;
  mediaById: ReadonlyMap<string, MediaAsset>;
  title: string;
  settings?: ExportSettings;
  onProgress?: (progress: number) => void;
}

export interface ExportOutcome extends ReelixExportResult {
  fileName: string;
  savedToGallery?: boolean;
}

const EXPORTS_DIR = new Directory(Paths.cache, 'exports');

function isCancelledError(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false;
  const code = (error as { code?: unknown }).code;
  return code === 'ERR_REELIX_EXPORT_CANCELLED';
}

function ensureExportsDir(): void {
  if (!EXPORTS_DIR.exists) {
    EXPORTS_DIR.create({ intermediates: true, idempotent: true });
  }
}

/**
 * Renders the current timeline with the native Media3 exporter.
 *
 * The plan is validated first so the UI can list the exact clips that block
 * the export instead of failing halfway through a long render.
 */
export async function exportTimeline(
  options: ExportTimelineOptions,
): Promise<ExportOutcome> {
  if (!isReelixExportAvailable) {
    throw new Error(
      'Native export needs the Android development build. Expo Go cannot load the renderer.',
    );
  }

  const { plan, issues } = buildExportPlan(
    options.timeline,
    options.mediaById,
    options.settings,
  );
  if (!plan) throw new ExportPlanError(issues);

  ensureExportsDir();
  const file = new File(EXPORTS_DIR, exportFileName(options.title));

  const subscription = addExportProgressListener((event) => {
    options.onProgress?.(Math.max(0, Math.min(1, event.progress)));
  });

  try {
    const result = await exportWithNativeRenderer(JSON.stringify(plan), file.uri);
    options.onProgress?.(1);
    return { ...result, fileName: file.name };
  } catch (error) {
    if (isCancelledError(error)) throw new ExportCancelledError();
    throw error;
  } finally {
    subscription?.remove();
  }
}

export function cancelExport(): void {
  void cancelNativeExport().catch(() => undefined);
}

/**
 * Adds the rendered MP4 to the system gallery.
 *
 * Android 13+ writes app-created media through MediaStore without a runtime
 * permission, so a denied legacy permission is not fatal there.
 */
export async function saveExportToGallery(uri: string): Promise<void> {
  try {
    const permission = await requestPermissionsAsync(true);
    const needsPermission =
      Platform.OS !== 'android' || Number(Platform.Version) < 33;

    if (!permission.granted && needsPermission) {
      throw new Error('Allow photo access to save the export to your gallery.');
    }

    await Asset.create(uri);
  } catch (error) {
    if (error instanceof Error) throw error;
    throw new Error('Could not save the export to your gallery.');
  }
}

/** Human-readable size for the success screen. */
export function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '—';
  const mb = bytes / (1024 * 1024);
  if (mb >= 1) return `${mb.toFixed(mb >= 10 ? 0 : 1)} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}
