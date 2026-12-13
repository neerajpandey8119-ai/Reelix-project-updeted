import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import {
  DEFAULT_EXPORT_SETTINGS,
  type ExportSettings,
} from '@reelix/shared';

interface ExportSettingsState {
  settings: ExportSettings;
  updateSettings: (patch: Partial<ExportSettings>) => void;
  resetSettings: () => void;
}

/**
 * Last-used export settings (resolution, frame rate, quality). Persisted so
 * the customer's choice carries across sessions and drafts. The native
 * renderer applies them via the export plan; 4K/high quality are accepted
 * by the plan and rendered when the device supports them.
 */
export const useExportSettingsStore = create<ExportSettingsState>()(
  persist(
    (set) => ({
      settings: DEFAULT_EXPORT_SETTINGS,

      updateSettings: (patch) =>
        set((state) => ({
          settings: { ...state.settings, ...patch },
        })),

      resetSettings: () => set({ settings: DEFAULT_EXPORT_SETTINGS }),
    }),
    {
      name: 'reelix.exportSettings.v1',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({ settings: state.settings }),
    },
  ),
);
