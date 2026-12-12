import { AppState, Platform } from 'react-native';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import {
  DEFAULT_IMAGE_DURATION_MS,
  normalizeTimeline,
  timelineDurationMs,
  type Draft,
  type MediaAsset,
  type TextFont,
  type Timeline,
  type TimelineClip,
} from '@reelix/shared';
import { createDebouncedStorage } from '../storage/debouncedStorage';

const AUTOSAVE_DELAY_MS = 1200;

/** Debounced persistence: timeline edits coalesce into one write per pause. */
export const draftStorage = createDebouncedStorage(AUTOSAVE_DELAY_MS);

function seedDrafts(): Draft[] {
  const now = Date.now();

  const make = (
    id: string,
    title: string,
    durationMs: number,
    updatedAt: number,
    style: { font: TextFont; color: string },
  ): Draft => ({
    id,
    title,
    aspectRatio: '9:16',
    durationMs,
    createdAt: updatedAt - 86_400_000,
    updatedAt,
    media: [],
    timeline: {
      version: 1,
      aspectRatio: '9:16',
      durationMs,
      clips: [],
      texts: [
        {
          id: `text_${id}`,
          text: title,
          startMs: 0,
          endMs: durationMs,
          font: style.font,
          color: style.color,
          animation: 'none',
          align: 'center',
          x: 0.5,
          y: 0.5,
          fontSize: 32,
        },
      ],
      audio: [],
    },
  });

  return [
    make('draft_goa', 'Goa trip — teaser', 42_000, now - 2 * 3_600_000, {
      font: 'bold',
      color: '#FFFFFF',
    }),
    make('draft_birthday', 'Birthday reel', 27_000, now - 26 * 3_600_000, {
      font: 'script',
      color: '#FF8A3D',
    }),
  ];
}

/** Newest-first drafts used by Home and the picker. */
export function sortDrafts(drafts: Draft[]): Draft[] {
  return [...drafts].sort((a, b) => b.updatedAt - a.updatedAt);
}

/** Length a clip occupies on the timeline: full source (stills get 3s). */
export function clipLength(asset: MediaAsset): number {
  if (asset.kind === 'image') return DEFAULT_IMAGE_DURATION_MS;
  return asset.durationMs > 0 ? asset.durationMs : DEFAULT_IMAGE_DURATION_MS;
}

/** Builds sequential video-track clips from imported media, in pick order. */
export function buildTimelineClips(assets: MediaAsset[]): {
  clips: TimelineClip[];
  durationMs: number;
} {
  let cursor = 0;

  const clips = assets.map((asset, index) => {
    const length = clipLength(asset);
    const clip: TimelineClip = {
      id: `clip_${index}_${asset.id.slice(-8)}_${cursor}`,
      assetId: asset.id,
      track: 'video',
      startMs: cursor,
      endMs: cursor + length,
      trimInMs: 0,
      trimOutMs: length,
    };
    cursor += length;
    return clip;
  });

  return { clips, durationMs: cursor };
}

function createId(): string {
  return `draft_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
}

interface CreateDraftInput {
  title?: string;
  assets: MediaAsset[];
}

export type DraftPatch = Partial<
  Pick<Draft, 'title' | 'aspectRatio' | 'timeline' | 'media' | 'durationMs'>
>;

interface DraftState {
  drafts: Draft[];
  hydrated: boolean;
  createDraft: (input: CreateDraftInput) => Draft;
  updateDraft: (id: string, patch: DraftPatch) => void;
  deleteDraft: (id: string) => void;
  resetDrafts: () => void;
}

/**
 * Local project drafts. `createDraft` converts the ordered media selection into
 * a versioned timeline, then Home lists it newest-first. Autosave is handled by
 * the debounced storage adapter.
 */
export const useDraftStore = create<DraftState>()(
  persist(
    (set) => ({
      drafts: seedDrafts(),
      hydrated: false,

      createDraft: ({ title, assets }) => {
        const now = Date.now();
        const { clips, durationMs } = buildTimelineClips(assets);
        const timeline = normalizeTimeline({
          version: 1,
          aspectRatio: '9:16',
          durationMs,
          clips,
          texts: [],
          audio: [],
        });

        const draft: Draft = {
          id: createId(),
          title: title?.trim() || `Project ${new Date(now).toLocaleDateString()}`,
          aspectRatio: timeline.aspectRatio,
          durationMs: timeline.durationMs,
          createdAt: now,
          updatedAt: now,
          media: assets,
          timeline,
        };

        set((state) => ({ drafts: [draft, ...state.drafts] }));
        return draft;
      },

      updateDraft: (id, patch) =>
        set((state) => ({
          drafts: state.drafts.map((draft) => {
            if (draft.id !== id) return draft;

            const timeline: Timeline = patch.timeline
              ? normalizeTimeline(patch.timeline)
              : draft.timeline;

            return {
              ...draft,
              ...patch,
              timeline,
              aspectRatio: patch.aspectRatio ?? timeline.aspectRatio ?? draft.aspectRatio,
              durationMs: timelineDurationMs(timeline),
              updatedAt: Date.now(),
            };
          }),
        })),

      deleteDraft: (id) =>
        set((state) => ({ drafts: state.drafts.filter((draft) => draft.id !== id) })),

      resetDrafts: () => set({ drafts: seedDrafts() }),
    }),
    {
      // Key kept from Step 0 so existing drafts migrate instead of being
      // orphaned; the schema version is tracked by `version`, not the key.
      name: 'reelix.drafts.v1',
      version: 2,
      storage: createJSONStorage(() => draftStorage),
      partialize: (state) => ({ drafts: state.drafts }),
      migrate: (persisted, version) => {
        const state = persisted as { drafts?: Draft[] } | undefined;
        const drafts = state?.drafts ?? [];

        if (version < 2) {
          // v1 drafts predate media import; they have no source assets yet.
          return {
            drafts: drafts.map((draft) => ({ ...draft, media: draft.media ?? [] })),
          };
        }

        return persisted as { drafts: Draft[] };
      },
      onRehydrateStorage: () => (_state, error) => {
        if (error) console.warn('[drafts] rehydrate failed', error);

        // Step 1 timelines predate text/audio tracks; normalise once so the
        // editor can assume a gapless video track and arrays that exist.
        const drafts = useDraftStore.getState().drafts.map((draft) => ({
          ...draft,
          media: draft.media ?? [],
          timeline: normalizeTimeline(draft.timeline),
        }));

        // Setting `hydrated` also triggers the first debounced write, which
        // persists the seeded drafts on a fresh install.
        useDraftStore.setState({ hydrated: true, drafts });
      },
    },
  ),
);

if (Platform.OS !== 'web') {
  AppState.addEventListener('change', (state) => {
    if (state !== 'active') void draftStorage.flush();
  });
}
