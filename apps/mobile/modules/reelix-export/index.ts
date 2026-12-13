import {
  requireOptionalNativeModule,
  type EventSubscription,
} from 'expo';

export interface ReelixExportProgress {
  /** 0–1. */
  progress: number;
}

export interface ReelixExportResult {
  /** `file://` URI of the rendered MP4. */
  uri: string;
  filePath: string;
  durationMs: number;
  fileSizeBytes: number;
  width: number;
  height: number;
}

interface ReelixExportEvents {
  [event: string]: (...args: any[]) => void;
  onExportProgress: (event: ReelixExportProgress) => void;
}

type ReelixExportNativeModule = ReelixExportEvents & {
  addListener<EventName extends keyof ReelixExportEvents>(
    eventName: EventName,
    listener: ReelixExportEvents[EventName],
  ): EventSubscription;
  exportAsync(planJson: string, outputPath: string): Promise<ReelixExportResult>;
  cancelAsync(): Promise<void>;
};

/**
 * The native renderer only exists on Android. `requireOptionalNativeModule`
 * keeps the web/iOS bundle importable and lets the UI fall back to a clear
 * message instead of crashing.
 */
const nativeModule =
  requireOptionalNativeModule<ReelixExportNativeModule>('ReelixExport');

export const isReelixExportAvailable = nativeModule != null;

export function addExportProgressListener(
  listener: (event: ReelixExportProgress) => void,
): EventSubscription | null {
  return nativeModule?.addListener('onExportProgress', listener) ?? null;
}

export function exportWithNativeRenderer(
  planJson: string,
  outputPath: string,
): Promise<ReelixExportResult> {
  if (!nativeModule) {
    return Promise.reject(
      new Error('Native export is only available in the Android development build.'),
    );
  }
  return nativeModule.exportAsync(planJson, outputPath);
}

export function cancelNativeExport(): Promise<void> {
  return nativeModule?.cancelAsync() ?? Promise.resolve();
}
