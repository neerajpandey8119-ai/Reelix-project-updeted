import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Alert, Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import {
  clipAtTime,
  clamp,
  colors,
  duplicateTimelineClip,
  fontFamily,
  formatDuration,
  MIN_CLIP_DURATION_MS,
  moveClipBy,
  moveClipTo,
  normalizeTimeline,
  removeText,
  removeTimelineAudio,
  removeTimelineClip,
  setClipCrop,
  setClipFilter,
  setClipSpeed,
  setClipTransition,
  setTimelineAudio,
  splitTimelineAt,
  spacing,
  trimTimelineClip,
  upsertText,
  type AspectRatio,
  type ClipTransition,
  type CropMode,
  type FilterId,
  type Timeline,
  type TimelineAudio,
  type TimelineText,
} from '@reelix/shared';

import { AppText } from '../components/AppText';
import { Button } from '../components/Button';
import { ClipInspector } from '../components/editor/ClipInspector';
import {
  AISheet,
  AspectRatioSheet,
  CropSheet,
  FilterSheet,
  SpeedSheet,
  TransitionSheet,
  TrimSheet,
} from '../components/editor/ClipToolSheets';
import { EditorToolbar, type EditorTool } from '../components/editor/EditorToolbar';
import { ExportSheet } from '../components/editor/ExportSheet';
import { MusicSheet } from '../components/editor/MusicSheet';
import { PreviewStage } from '../components/editor/PreviewStage';
import { TextToolSheet } from '../components/editor/TextToolSheet';
import { Timeline as TimelineTracks } from '../components/editor/Timeline';
import { TransportBar } from '../components/editor/TransportBar';
import type { MusicTrack } from '../data/music';
import { useTimelinePlayback } from '../editor/useTimelinePlayback';
import { useMusicPlayback } from '../editor/useMusicPlayback';
import type { RootStackParamList } from '../navigation/types';
import { useDraftStore } from '../stores/draftStore';
import { useSaveStatusStore } from '../stores/saveStatusStore';

type Props = NativeStackScreenProps<RootStackParamList, 'Editor'>;

type SheetKey = 'text' | 'music' | 'speed' | 'filter' | 'crop' | 'trim' | 'transition' | 'ai' | 'ratio' | 'export';

interface HistoryState {
  past: Timeline[];
  present: Timeline;
  future: Timeline[];
}

const HISTORY_LIMIT = 40;

const EMPTY_TIMELINE: Timeline = {
  version: 1,
  aspectRatio: '9:16',
  durationMs: 0,
  clips: [],
  texts: [],
  audio: [],
};

function tap() {
  void Haptics.selectionAsync().catch(() => undefined);
}

function success() {
  void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
    () => undefined,
  );
}

export function EditorScreen({ navigation, route }: Props) {
  const { draftId } = route.params;
  const insets = useSafeAreaInsets();

  const draft = useDraftStore((state) => state.drafts.find((item) => item.id === draftId));
  const updateDraft = useDraftStore((state) => state.updateDraft);
  const saveStatus = useSaveStatusStore((state) => state.status);

  const [history, setHistory] = useState<HistoryState>(() => ({
    past: [],
    present: draft ? normalizeTimeline(draft.timeline) : EMPTY_TIMELINE,
    future: [],
  }));
  const timeline = history.present;

  const [selectedClipId, setSelectedClipId] = useState<string | null>(null);
  const [selectedTextId, setSelectedTextId] = useState<string | null>(null);
  const [selectedAudioId, setSelectedAudioId] = useState<string | null>(null);

  const [sheet, setSheet] = useState<SheetKey | null>(null);
  const [editingText, setEditingText] = useState<TimelineText | null>(null);
  const [draftText, setDraftText] = useState<TimelineText | null>(null);
  const [muted, setMuted] = useState(false);

  const initializedRef = useRef(false);
  const persistedRef = useRef<string | null>(null);

  const mediaById = useMemo(
    () => new Map((draft?.media ?? []).map((asset) => [asset.id, asset])),
    [draft?.media],
  );

  const playback = useTimelinePlayback({ timeline, mediaById });
  const { player, playheadMs, isPlaying, activeClip, activeAsset } = playback;

  const selectedClip = timeline.clips.find((clip) => clip.id === selectedClipId) ?? null;
  const selectedIndex = selectedClip
    ? timeline.clips.findIndex((clip) => clip.id === selectedClip.id)
    : -1;
  const selectedAsset = selectedClip
    ? mediaById.get(selectedClip.assetId)
    : undefined;

  const textItems = timeline.texts ?? [];
  const audioTrack = timeline.audio?.[0] ?? null;

  // Adopt the persisted document once (and again if the route id changes).
  useEffect(() => {
    if (!draft) return;
    if (initializedRef.current) return;
    initializedRef.current = true;
    setHistory({ past: [], present: normalizeTimeline(draft.timeline), future: [] });
    setSelectedClipId((current) => current ?? draft.timeline.clips[0]?.id ?? null);
  }, [draft]);

  // Persist every committed document through the autosave store.
  useEffect(() => {
    if (!draft) return;
    const serialized = JSON.stringify(timeline);

    if (persistedRef.current === null) {
      persistedRef.current = serialized;
      return;
    }
    if (serialized === persistedRef.current) return;

    persistedRef.current = serialized;
    updateDraft(draft.id, { timeline, aspectRatio: timeline.aspectRatio });
  }, [timeline, draft, updateDraft]);

  useEffect(() => {
    player.muted = muted;
  }, [player, muted]);

  const commit = useCallback((next: Timeline, recordHistory = true) => {
    setHistory((previous) => {
      const normalized = normalizeTimeline(next);
      if (JSON.stringify(normalized) === JSON.stringify(previous.present)) {
        return previous;
      }

      if (!recordHistory) return { ...previous, present: normalized };

      return {
        past: [...previous.past, previous.present].slice(-HISTORY_LIMIT),
        present: normalized,
        future: [],
      };
    });
  }, []);

  const musicVolume = audioTrack?.volume ?? 0.8;

  const setMusicVolume = useCallback(
    (next: number) => {
      if (!audioTrack) return;
      commit(
        setTimelineAudio(timeline, {
          ...audioTrack,
          volume: clamp(next, 0, 1),
        }),
      );
      tap();
    },
    [commit, audioTrack, timeline],
  );

  // Keeps the soundtrack aligned with the preview playhead and responsive to
  // mute / volume changes. Real mixing into the exported MP4 lands later.
  useMusicPlayback({
    audio: audioTrack,
    playheadMs,
    isPlaying,
    muted,
    volume: musicVolume,
  });

  const undo = useCallback(() => {
    setHistory((previous) => {
      if (previous.past.length === 0) return previous;
      const present = previous.past[previous.past.length - 1];
      return {
        past: previous.past.slice(0, -1),
        present,
        future: [previous.present, ...previous.future].slice(0, HISTORY_LIMIT),
      };
    });
    tap();
  }, []);

  const redo = useCallback(() => {
    setHistory((previous) => {
      if (previous.future.length === 0) return previous;
      const [present, ...future] = previous.future;
      return {
        past: [...previous.past, previous.present].slice(-HISTORY_LIMIT),
        present,
        future,
      };
    });
    tap();
  }, []);

  const closeSheet = useCallback(() => {
    setSheet(null);
    setDraftText(null);
    setEditingText(null);
  }, []);

  const openSheet = useCallback(
    (key: SheetKey) => {
      playback.pause();
      setSheet(key);
    },
    [playback],
  );

  // Music is different: keep the preview running so the selected soundtrack is
  // audible while the sheet is open (the sheet shows a "Playing in preview"
  // chip and a live volume slider).
  const openMusic = useCallback(() => {
    setSheet('music');
  }, []);

  const selectClip = useCallback(
    (id: string) => {
      setSelectedClipId(id);
      setSelectedTextId(null);
      setSelectedAudioId(null);

      const clip = timeline.clips.find((item) => item.id === id);
      if (clip && (playheadMs < clip.startMs || playheadMs >= clip.endMs)) {
        playback.pause();
        playback.seek(clip.startMs + Math.min(400, (clip.endMs - clip.startMs) / 2));
      }

      tap();
    },
    [playback, playheadMs, timeline.clips],
  );

  const openTrim = useCallback(
    (id?: string) => {
      const targetId = id ?? selectedClipId;
      if (!targetId) {
        Alert.alert('Select a clip', 'Tap a clip on the video track first.');
        return;
      }
      setSelectedClipId(targetId);
      setSelectedTextId(null);
      setSelectedAudioId(null);
      openSheet('trim');
    },
    [openSheet, selectedClipId],
  );

  const handleSplit = useCallback(() => {
    const target = selectedClip ?? clipAtTime(timeline.clips, playheadMs);
    if (!target) return;

    const result = splitTimelineAt(timeline, target.id, playheadMs);
    if (!result) {
      Alert.alert(
        'Move the playhead',
        'Place the playhead inside the clip, at least 0.3 s from either edge.',
      );
      return;
    }

    commit(result.timeline);
    setSelectedClipId(result.newClipId);
    setSelectedTextId(null);
    setSelectedAudioId(null);
    success();
  }, [commit, playheadMs, selectedClip, timeline]);

  const openText = useCallback(() => {
    const existing =
      textItems.find((text) => text.id === selectedTextId) ??
      textItems.find((text) => playheadMs >= text.startMs && playheadMs < text.endMs) ??
      null;

    setEditingText(existing);
    setDraftText(existing);
    setSelectedTextId(existing?.id ?? null);
    if (existing) {
      setSelectedClipId(null);
      setSelectedAudioId(null);
    }
    openSheet('text');
  }, [openSheet, playheadMs, selectedTextId, textItems]);

  const openTextForEdit = useCallback(
    (text: TimelineText) => {
      playback.pause();
      if (playheadMs < text.startMs || playheadMs >= text.endMs) {
        playback.seek(text.startMs + 10);
      }
      setEditingText(text);
      setDraftText(text);
      setSelectedTextId(text.id);
      setSelectedClipId(null);
      setSelectedAudioId(null);
      setSheet('text');
    },
    [playback, playheadMs],
  );

  const saveText = useCallback(
    (text: TimelineText) => {
      commit(upsertText(timeline, text));
      setSelectedTextId(text.id);
      setSelectedClipId(null);
      setSelectedAudioId(null);
      closeSheet();
      success();
    },
    [closeSheet, commit, timeline],
  );

  const deleteText = useCallback(
    (id: string) => {
      Alert.alert('Delete text?', 'The title will be removed from the timeline.', [
        { text: 'Keep', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => {
            commit(removeText(timeline, id));
            setSelectedTextId(null);
            closeSheet();
            success();
          },
        },
      ]);
    },
    [closeSheet, commit, timeline],
  );

  const selectMusic = useCallback(
    (track: MusicTrack) => {
      const projectMs = timeline.durationMs || track.durationMs;
      const audio: TimelineAudio = {
        id: `audio_${track.id}`,
        title: track.title,
        artist: track.artist,
        source: 'library',
        startMs: 0,
        endMs: Math.min(track.durationMs, projectMs),
        trimInMs: 0,
        durationMs: track.durationMs,
        volume: 0.8,
        mood: track.mood,
        pro: track.pro,
      };

      commit(setTimelineAudio(timeline, audio));
      setSelectedAudioId(audio.id);
      setSelectedClipId(null);
      setSelectedTextId(null);
      closeSheet();
      success();
    },
    [closeSheet, commit, timeline],
  );

  const removeMusic = useCallback(() => {
    Alert.alert('Remove soundtrack?', 'The rest of the edit is untouched.', [
      { text: 'Keep', style: 'cancel' },
      {
        text: 'Remove',
        style: 'destructive',
        onPress: () => {
          commit(removeTimelineAudio(timeline));
          setSelectedAudioId(null);
          closeSheet();
        },
      },
    ]);
  }, [closeSheet, commit, timeline]);

  const applyTrim = useCallback(
    (trimInMs: number, trimOutMs: number) => {
      if (!selectedClip) return;

      const sourceDuration = Math.max(
        selectedAsset?.durationMs ?? 0,
        trimOutMs,
        MIN_CLIP_DURATION_MS * 2,
      );
      commit(
        trimTimelineClip(timeline, selectedClip.id, trimInMs, trimOutMs, sourceDuration),
      );
      closeSheet();
      success();
    },
    [closeSheet, commit, selectedAsset?.durationMs, selectedClip, timeline],
  );

  const moveSelected = useCallback(
    (offset: number) => {
      if (!selectedClip) return;
      commit(moveClipBy(timeline, selectedClip.id, offset));
      tap();
    },
    [commit, selectedClip, timeline],
  );

  const reorderClip = useCallback(
    (id: string, toIndex: number) => {
      commit(moveClipTo(timeline, id, toIndex));
      setSelectedClipId(id);
      success();
    },
    [commit, timeline],
  );

  const duplicateSelected = useCallback(() => {
    if (!selectedClip) return;
    commit(duplicateTimelineClip(timeline, selectedClip.id));
    success();
  }, [commit, selectedClip, timeline]);

  const deleteSelected = useCallback(() => {
    if (!selectedClip) return;
    Alert.alert('Delete clip?', 'The rest of the timeline closes the gap.', [
      { text: 'Keep', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => {
          commit(removeTimelineClip(timeline, selectedClip.id));
          setSelectedClipId(null);
          closeSheet();
          success();
        },
      },
    ]);
  }, [closeSheet, commit, selectedClip, timeline]);

  const setSpeed = useCallback(
    (speed: number) => {
      if (!selectedClip) return;
      commit(setClipSpeed(timeline, selectedClip.id, speed));
      success();
    },
    [commit, selectedClip, timeline],
  );

  const setFilter = useCallback(
    (filter: FilterId) => {
      if (!selectedClip) return;
      commit(setClipFilter(timeline, selectedClip.id, filter));
      tap();
    },
    [commit, selectedClip, timeline],
  );

  const setCrop = useCallback(
    (crop: CropMode) => {
      if (!selectedClip) return;
      commit(setClipCrop(timeline, selectedClip.id, crop));
      tap();
    },
    [commit, selectedClip, timeline],
  );

  const setTransition = useCallback(
    (transition: ClipTransition) => {
      if (!selectedClip) return;
      commit(setClipTransition(timeline, selectedClip.id, transition));
      tap();
    },
    [commit, selectedClip, timeline],
  );

  const setAspectRatio = useCallback(
    (aspectRatio: AspectRatio) => {
      commit({ ...timeline, aspectRatio });
      closeSheet();
      tap();
    },
    [closeSheet, commit, timeline],
  );

  const handleTool = useCallback(
    (tool: EditorTool) => {
      const needsClip =
        tool === 'trim' ||
        tool === 'transition' ||
        tool === 'speed' ||
        tool === 'filter' ||
        tool === 'crop';

      if (needsClip && !selectedClip) {
        Alert.alert('Select a clip', 'Tap a clip on the video track first.');
        return;
      }

      switch (tool) {
        case 'split':
          handleSplit();
          break;
        case 'trim':
          openTrim(selectedClip?.id);
          break;
        case 'transition':
          openSheet('transition');
          break;
        case 'text':
          openText();
          break;
        case 'music':
          openMusic();
          break;
        case 'speed':
          openSheet('speed');
          break;
        case 'filter':
          openSheet('filter');
          break;
        case 'crop':
          openSheet('crop');
          break;
        case 'ai':
          openSheet('ai');
          break;
      }
    },
    [handleSplit, openMusic, openSheet, openText, openTrim, selectedClip],
  );

  const splitTarget = selectedClip ?? clipAtTime(timeline.clips, playheadMs);
  const canSplit = splitTarget
    ? playheadMs > splitTarget.startMs + MIN_CLIP_DURATION_MS &&
      playheadMs < splitTarget.endMs - MIN_CLIP_DURATION_MS
    : false;

  const onExport = () => {
    playback.pause();
    openSheet('export');
  };

  if (!draft) {
    return (
      <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
        <View style={styles.missing}>
          <Ionicons name="cloud-offline-outline" size={28} color={colors.textFaint} />
          <AppText variant="h3" style={styles.missingTitle}>
            Draft not found
          </AppText>
          <AppText variant="bodySmall" color={colors.textMuted} style={styles.missingBody}>
            It may have been deleted from Home.
          </AppText>
          <Button label="Back to Home" onPress={() => navigation.goBack()} />
        </View>
      </SafeAreaView>
    );
  }

  const saveLabel =
    saveStatus === 'saving'
      ? 'Saving…'
      : saveStatus === 'error'
        ? 'Save failed'
        : 'Auto-saved';

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <Pressable
          onPress={() => {
            playback.pause();
            navigation.goBack();
          }}
          accessibilityRole="button"
          accessibilityLabel="Back to Home"
          hitSlop={8}
          style={({ pressed }) => [styles.headerButton, pressed && styles.pressed]}
        >
          <Ionicons name="chevron-back" size={22} color={colors.text} />
        </Pressable>

        <Pressable
          onPress={() => openSheet('ratio')}
          accessibilityRole="button"
          accessibilityLabel="Change aspect ratio"
          style={styles.titleBlock}
        >
          <AppText variant="h3" numberOfLines={1} style={styles.title}>
            {draft.title}
          </AppText>
          <View style={styles.subRow}>
            <View
              style={[
                styles.saveDot,
                { backgroundColor: saveStatus === 'error' ? colors.danger : colors.success },
              ]}
            />
            <AppText variant="caption" color={colors.textFaint}>
              {saveLabel} · {timeline.aspectRatio} · {formatDuration(timeline.durationMs)}
            </AppText>
          </View>
        </Pressable>

        <Pressable
          onPress={undo}
          disabled={history.past.length === 0}
          accessibilityRole="button"
          accessibilityLabel="Undo"
          hitSlop={6}
          style={({ pressed }) => [
            styles.headerButton,
            history.past.length === 0 && styles.disabled,
            pressed && styles.pressed,
          ]}
        >
          <Ionicons name="arrow-undo" size={19} color={colors.text} />
        </Pressable>

        <Pressable
          onPress={redo}
          disabled={history.future.length === 0}
          accessibilityRole="button"
          accessibilityLabel="Redo"
          hitSlop={6}
          style={({ pressed }) => [
            styles.headerButton,
            history.future.length === 0 && styles.disabled,
            pressed && styles.pressed,
          ]}
        >
          <Ionicons name="arrow-redo" size={19} color={colors.text} />
        </Pressable>

        <Pressable
          onPress={onExport}
          accessibilityRole="button"
          accessibilityLabel="Export project"
          style={({ pressed }) => [styles.exportButton, pressed && styles.exportPressed]}
        >
          <Ionicons name="share-outline" size={17} color={colors.white} />
          <AppText variant="caption" color={colors.white} style={styles.exportText}>
            Export
          </AppText>
        </Pressable>
      </View>

      <PreviewStage
        player={player}
        timeline={timeline}
        playheadMs={playheadMs}
        isPlaying={isPlaying}
        aspectRatio={timeline.aspectRatio}
        activeClip={activeClip}
        activeAsset={activeAsset}
        draftText={draftText}
        onTogglePlay={playback.toggle}
      />

      <TransportBar
        playheadMs={playheadMs}
        durationMs={timeline.durationMs}
        isPlaying={isPlaying}
        muted={muted}
        disabled={timeline.clips.length === 0}
        onTogglePlay={playback.toggle}
        onSeekBy={playback.seekBy}
        onToggleMute={() => setMuted((value) => !value)}
      />

      {selectedClip && selectedIndex >= 0 ? (
        <ClipInspector
          index={selectedIndex}
          total={timeline.clips.length}
          durationMs={selectedClip.endMs - selectedClip.startMs}
          speed={selectedClip.speed}
          onTrim={() => openTrim(selectedClip.id)}
          onMove={moveSelected}
          onDuplicate={duplicateSelected}
          onDelete={deleteSelected}
        />
      ) : (
        <View style={styles.hintRow}>
          <Ionicons name="hand-left-outline" size={13} color={colors.textFaint} />
          <AppText variant="caption" color={colors.textFaint}>
            {timeline.clips.length === 0
              ? 'This project has no clips. Start a new project from Home to import media.'
              : 'Hold a clip to drag it left or right · tap for trim, transitions, speed or filters.'}
          </AppText>
        </View>
      )}

      <TimelineTracks
        timeline={timeline}
        mediaById={mediaById}
        playheadMs={playheadMs}
        isPlaying={isPlaying}
        selectedClipId={selectedClipId}
        selectedTextId={selectedTextId}
        selectedAudioId={selectedAudioId}
        onSelectClip={selectClip}
        onEditText={openTextForEdit}
        onEditAudio={() => {
          setSelectedAudioId(audioTrack?.id ?? null);
          setSelectedClipId(null);
          setSelectedTextId(null);
          openMusic();
        }}
        onTrimClip={openTrim}
        onReorderClip={reorderClip}
        onSeek={(ms) => {
          playback.pause();
          playback.seek(ms);
        }}
        onPause={playback.pause}
      />

      <View style={{ paddingBottom: Math.max(insets.bottom, 6) }}>
        <EditorToolbar
          clipSelected={Boolean(selectedClip)}
          canSplit={canSplit}
          onTool={handleTool}
        />
      </View>

      <TextToolSheet
        visible={sheet === 'text'}
        initial={editingText}
        playheadMs={playheadMs}
        onClose={closeSheet}
        onPreview={setDraftText}
        onSave={saveText}
        onDelete={deleteText}
      />

      <MusicSheet
        visible={sheet === 'music'}
        existing={audioTrack}
        volume={musicVolume}
        onVolumeChange={setMusicVolume}
        isPlaying={isPlaying}
        onClose={closeSheet}
        onUse={selectMusic}
        onRemove={removeMusic}
      />

      <SpeedSheet
        visible={sheet === 'speed'}
        clip={selectedClip}
        onClose={closeSheet}
        onSelect={setSpeed}
      />

      <FilterSheet
        visible={sheet === 'filter'}
        clip={selectedClip}
        onClose={closeSheet}
        onSelect={setFilter}
      />

      <CropSheet
        visible={sheet === 'crop'}
        clip={selectedClip}
        onClose={closeSheet}
        onSelect={setCrop}
      />

      <TransitionSheet
        visible={sheet === 'transition'}
        clip={selectedClip}
        onClose={closeSheet}
        onSelect={setTransition}
      />

      <TrimSheet
        visible={sheet === 'trim'}
        clip={selectedClip}
        asset={selectedAsset}
        onClose={closeSheet}
        onTrim={applyTrim}
        onMove={(offset) => {
          moveSelected(offset);
          closeSheet();
        }}
        onDuplicate={() => {
          duplicateSelected();
          closeSheet();
        }}
        onDelete={deleteSelected}
      />

      <AISheet visible={sheet === 'ai'} onClose={closeSheet} />

      <AspectRatioSheet
        visible={sheet === 'ratio'}
        aspectRatio={timeline.aspectRatio}
        onClose={closeSheet}
        onSelect={setAspectRatio}
      />

      <ExportSheet
        visible={sheet === 'export'}
        title={draft.title}
        timeline={timeline}
        mediaById={mediaById}
        onClose={closeSheet}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    gap: 6,
  },
  headerButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  pressed: {
    opacity: 0.75,
  },
  disabled: {
    opacity: 0.35,
  },
  titleBlock: {
    flex: 1,
    paddingHorizontal: 2,
    gap: 1,
  },
  title: {
    fontSize: 16,
    lineHeight: 21,
  },
  subRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  saveDot: {
    width: 5,
    height: 5,
    borderRadius: 3,
  },
  exportButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    height: 36,
    paddingHorizontal: 10,
    borderRadius: 18,
    backgroundColor: colors.primary,
  },
  exportPressed: {
    backgroundColor: colors.primaryPressed,
  },
  exportText: {
    fontFamily: fontFamily.bodySemiBold,
    fontSize: 11,
    lineHeight: 14,
  },
  hintRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingHorizontal: spacing.lg,
    paddingVertical: 6,
    marginHorizontal: spacing.lg,
    borderRadius: 10,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  missing: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing['2xl'],
  },
  missingTitle: {
    marginTop: spacing.sm,
  },
  missingBody: {
    textAlign: 'center',
    marginBottom: spacing.sm,
  },
});
