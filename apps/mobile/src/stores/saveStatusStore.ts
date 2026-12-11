import { create } from 'zustand';

export type SaveStatus = 'idle' | 'saving' | 'saved' | 'error';

interface SaveStatusState {
  status: SaveStatus;
  lastSavedAt: number | null;
}

/** Live autosave indicator shared by the storage layer and the UI. */
export const useSaveStatusStore = create<SaveStatusState>(() => ({
  status: 'idle',
  lastSavedAt: null,
}));
