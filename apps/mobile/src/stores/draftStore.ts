import { AppState, Platform } from 'react-native';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import type { Draft } from '@reelix/shared';
import { createDebouncedStorage } from '../storage/debouncedStorage';

const AUTOSAVE_DELAY_MS = 1200;

/** Debounced persistence: timeline edits coalesce into one write per pause. */
export const draftStorage = createDebouncedStorage(AUTOSAVE_DELAY_MS);

function seedDrafts(): Draft[] {
  const now = Date.now();

  const make = (id: string, title: string, durationMs: number, updatedAt: number): Draft => ({
    id,
    title,
    aspectRatio: '9:16',
    durationMs,
    createdAt: updatedAt - 86_400_000,
    updatedAt,
    timeline: {
      version: 1,
      aspectRatio: '9:16',
      durationMs,
      clips: [],
    },
  });

  return [
    make('draft_goa', 'Goa trip — teaser', 42_000, now - 2 * 3_600_000),
    make('draft_birthday', 'Birthday reel', 27_000, now - 26 * 3_600_000),
  ];
}

interface DraftState {
  drafts: Draft[];
  hydrated: boolean;
  simulateEdit: (id: string) => void;
  resetDrafts: () => void;
}

/**
 * Local project drafts. In Step 1 the editor writes into `timeline`; for now
 * `simulateEdit` mutates a draft so the autosave pipeline can be exercised from
 * the Home screen (and verified across app restarts).
 */
export const useDraftStore = create<DraftState>()(
  persist(
    (set) => ({
      drafts: seedDrafts(),
      hydrated: false,

      simulateEdit: (id) =>
        set((state) => ({
          drafts: state.drafts.map((draft) => {
            if (draft.id !== id) return draft;
            const durationMs = draft.durationMs + 5_000;
            return {
              ...draft,
              durationMs,
              updatedAt: Date.now(),
              timeline: { ...draft.timeline, durationMs },
            };
          }),
        })),

      resetDrafts: () => set({ drafts: seedDrafts() }),
    }),
    {
      name: 'reelix.drafts.v1',
      storage: createJSONStorage(() => draftStorage),
      partialize: (state) => ({ drafts: state.drafts }),
      onRehydrateStorage: () => (_state, error) => {
        if (error) console.warn('[drafts] rehydrate failed', error);
        // Setting `hydrated` also triggers the first debounced write, which
        // persists the seeded drafts on a fresh install.
        useDraftStore.setState({ hydrated: true });
      },
    },
  ),
);

if (Platform.OS !== 'web') {
  AppState.addEventListener('change', (state) => {
    if (state !== 'active') void draftStorage.flush();
  });
}
