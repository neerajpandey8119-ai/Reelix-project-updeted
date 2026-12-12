import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
  type LayoutChangeEvent,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  type ScrollViewInstance,
} from 'react-native';
import {
  GestureDetector,
  usePanGesture,
  usePinchGesture,
} from 'react-native-gesture-handler';
import * as Haptics from 'expo-haptics';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import {
  clamp,
  clipInsertIndex,
  colors,
  fontFamily,
  formatDuration,
  radii,
  spacing,
  type MediaAsset,
  type Timeline,
  type TimelineAudio,
  type TimelineClip,
  type TimelineText,
} from '@reelix/shared';

import { useMediaThumbnail } from '../../hooks/useMediaThumbnail';
import { AppText } from '../AppText';

const DEFAULT_PX_PER_SECOND = 58;
const MIN_PX_PER_SECOND = 24;
const MAX_PX_PER_SECOND = 190;
const ZOOM_STEP = 1.4;
const GUTTER = 42;
const RULER_H = 24;
const VIDEO_H = 66;
const TEXT_H = 34;
const AUDIO_H = 34;
const TRACK_GAP = 6;
const SIDE_PAD = 8;

interface Props {
  timeline: Timeline;
  mediaById: Map<string, MediaAsset>;
  playheadMs: number;
  isPlaying: boolean;
  selectedClipId: string | null;
  selectedTextId: string | null;
  selectedAudioId: string | null;
  onSelectClip: (id: string) => void;
  onEditText: (text: TimelineText) => void;
  onEditAudio: (audio: TimelineAudio) => void;
  onTrimClip: (id: string) => void;
  onReorderClip: (id: string, toIndex: number) => void;
  onSeek: (ms: number) => void;
  onPause: () => void;
}

function tick() {
  void Haptics.selectionAsync().catch(() => undefined);
}

function thump() {
  void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => undefined);
}

function ClipPoster({
  asset,
  width,
  selected,
}: {
  asset: MediaAsset;
  width: number;
  selected: boolean;
}) {
  const { uri } = useMediaThumbnail(asset);
  const frames = Math.max(1, Math.min(8, Math.ceil(width / 42)));

  if (!uri) {
    return (
      <View style={[StyleSheet.absoluteFill, styles.clipFallback]}>
        <Ionicons name="film-outline" size={16} color={colors.textFaint} />
      </View>
    );
  }

  return (
    <View style={StyleSheet.absoluteFill}>
      <View style={styles.filmstrip}>
        {Array.from({ length: frames }).map((_, index) => (
          <Image
            // eslint-disable-next-line react/no-array-index-key
            key={index}
            source={{ uri }}
            style={[styles.filmFrame, { opacity: selected ? 1 : 0.86 }]}
            contentFit="cover"
            transition={80}
            recyclingKey={`${asset.id}-${index}`}
          />
        ))}
      </View>
      <View style={[StyleSheet.absoluteFill, styles.clipShade]} />
    </View>
  );
}

function ClipContents({
  clip,
  asset,
  width,
  selected,
  onPress,
  onTrim,
}: {
  clip: TimelineClip;
  asset: MediaAsset | undefined;
  width: number;
  selected: boolean;
  onPress: () => void;
  onTrim: () => void;
}) {
  const durationMs = Math.max(0, clip.endMs - clip.startMs);
  const speed = clip.speed ?? 1;
  const hasTransition = Boolean(clip.transition && clip.transition !== 'none');

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`Clip ${clip.assetId.split('/').pop() ?? ''}, ${formatDuration(durationMs)}`}
      style={styles.clipFill}
    >
      {asset ? (
        <ClipPoster asset={asset} width={width} selected={selected} />
      ) : (
        <View style={[StyleSheet.absoluteFill, styles.clipFallback]}>
          <Ionicons name="alert-circle-outline" size={15} color={colors.danger} />
        </View>
      )}

      <View style={styles.clipTop}>
        {asset?.kind === 'image' ? (
          <View style={styles.imageBadge}>
            <Ionicons name="image-outline" size={9} color={colors.white} />
          </View>
        ) : null}
        {hasTransition ? (
          <View style={styles.transitionBadge}>
            <Ionicons
              name="swap-horizontal"
              size={9}
              color={colors.primary}
            />
          </View>
        ) : null}
        {speed !== 1 ? (
          <View style={styles.speedBadge}>
            <AppText variant="caption" color={colors.white} style={styles.badgeText}>
              {speed}x
            </AppText>
          </View>
        ) : null}
      </View>

      <View style={styles.clipLabel}>
        <AppText variant="caption" color={colors.white} style={styles.clipLabelText}>
          {asset?.kind === 'image' ? 'STILL' : 'VIDEO'} · {formatDuration(durationMs)}
        </AppText>
      </View>

      {selected ? (
        <>
          <Pressable
            onPress={onTrim}
            accessibilityRole="button"
            accessibilityLabel="Trim this clip"
            hitSlop={6}
            style={[styles.handle, styles.handleLeft]}
          />
          <Pressable
            onPress={onTrim}
            accessibilityRole="button"
            accessibilityLabel="Trim this clip"
            hitSlop={6}
            style={[styles.handle, styles.handleRight]}
          />
        </>
      ) : null}
    </Pressable>
  );
}

/**
 * A clip with a long-press drag gesture. The clip stays in the document while
 * it follows the finger; the timeline shows where it will land and commits the
 * new order on release.
 */
function DraggableClip({
  clip,
  asset,
  pxPerMs,
  selected,
  dragging,
  onSelect,
  onTrim,
  onDragStart,
  onDragMove,
  onDragEnd,
}: {
  clip: TimelineClip;
  asset: MediaAsset | undefined;
  pxPerMs: number;
  selected: boolean;
  dragging: boolean;
  onSelect: (id: string) => void;
  onTrim: (id: string) => void;
  onDragStart: (id: string) => void;
  onDragMove: (translationX: number) => void;
  onDragEnd: (canceled: boolean) => void;
}) {
  const translateX = useRef(new Animated.Value(0)).current;
  const activeRef = useRef(false);
  const callbacksRef = useRef({ onDragStart, onDragMove, onDragEnd });

  callbacksRef.current = { onDragStart, onDragMove, onDragEnd };

  const pan = usePanGesture({
    runOnJS: true,
    activateAfterLongPress: 240,
    shouldCancelWhenOutside: false,
    onActivate: () => {
      activeRef.current = true;
      callbacksRef.current.onDragStart(clip.id);
    },
    onUpdate: (event) => {
      if (!activeRef.current) return;
      translateX.setValue(event.translationX);
      callbacksRef.current.onDragMove(event.translationX);
    },
    onFinalize: (event) => {
      if (!activeRef.current) return;
      activeRef.current = false;
      callbacksRef.current.onDragEnd(event.canceled);
      Animated.spring(translateX, {
        toValue: 0,
        speed: 24,
        bounciness: 3,
        useNativeDriver: false,
      }).start();
    },
  });

  const width = Math.max(18, (clip.endMs - clip.startMs) * pxPerMs);

  return (
    <GestureDetector gesture={pan}>
      <Animated.View
        style={[
          styles.clip,
          {
            left: clip.startMs * pxPerMs,
            width,
            transform: [{ translateX }, { scale: dragging ? 1.03 : 1 }],
          },
          selected && styles.clipSelected,
          dragging && styles.clipDragging,
        ]}
      >
        <ClipContents
          clip={clip}
          asset={asset}
          width={width}
          selected={selected}
          onPress={() => onSelect(clip.id)}
          onTrim={() => onTrim(clip.id)}
        />
      </Animated.View>
    </GestureDetector>
  );
}

const DraggableClipMemo = memo(DraggableClip);

function Ruler({
  durationMs,
  contentWidth,
  pxPerMs,
  onSeek,
}: {
  durationMs: number;
  contentWidth: number;
  pxPerMs: number;
  onSeek: (ms: number) => void;
}) {
  const pxPerSecond = pxPerMs * 1000;
  const steps = [500, 1_000, 2_000, 5_000, 10_000, 15_000, 30_000, 60_000, 120_000];
  const baseStep = steps.find((step) => (step / 1000) * pxPerSecond >= 64) ?? 300_000;

  // Keep the ruler light on long, zoomed-in timelines.
  let majorStep = baseStep;
  while (durationMs / (majorStep / 2) > 220) majorStep *= 2;

  const minorStep = majorStep / 2;
  const tickCount = Math.ceil(Math.max(durationMs, 1) / minorStep) + 1;

  return (
    <Pressable
      style={[styles.ruler, { width: contentWidth }]}
      onPress={(event) => onSeek(Math.max(0, event.nativeEvent.locationX / pxPerMs))}
      accessibilityRole="adjustable"
      accessibilityLabel="Timeline ruler, tap to seek"
    >
      {Array.from({ length: tickCount }).map((_, index) => {
        const time = index * minorStep;
        const isMajor = time % majorStep === 0;
        return (
          <View
            // eslint-disable-next-line react/no-array-index-key
            key={index}
            style={[styles.tick, { left: time * pxPerMs }]}
          >
            <View style={[styles.tickLine, isMajor && styles.tickLineMajor]} />
            {isMajor ? (
              <AppText
                variant="caption"
                color={colors.textFaint}
                style={styles.tickLabel}
              >
                {formatDuration(time)}
              </AppText>
            ) : null}
          </View>
        );
      })}
    </Pressable>
  );
}

/** Multi-track timeline: filmstrip, text, music, pinch zoom and drag reorder. */
export function Timeline({
  timeline,
  mediaById,
  playheadMs,
  isPlaying,
  selectedClipId,
  selectedTextId,
  selectedAudioId,
  onSelectClip,
  onEditText,
  onEditAudio,
  onTrimClip,
  onReorderClip,
  onSeek,
  onPause,
}: Props) {
  const scrollRef = useRef<ScrollViewInstance | null>(null);
  const scrollXRef = useRef(0);
  const [viewport, setViewport] = useState(0);

  const [zoom, setZoom] = useState(DEFAULT_PX_PER_SECOND);
  const zoomRef = useRef(DEFAULT_PX_PER_SECOND);
  const pinchStartZoomRef = useRef(DEFAULT_PX_PER_SECOND);

  const [dragging, setDragging] = useState<{ id: string; fromIndex: number } | null>(null);
  const [dropIndex, setDropIndex] = useState<number | null>(null);
  const dragRef = useRef<{ id: string; fromIndex: number; translationX: number } | null>(null);
  const dropRef = useRef<number | null>(null);

  const viewportWidth = Math.max(0, viewport - GUTTER - spacing.lg * 2);
  const viewportWidthRef = useRef(0);
  viewportWidthRef.current = viewportWidth;

  const pxPerMs = zoom / 1000;
  const durationMs = timeline.durationMs;
  const contentWidth = Math.max(viewportWidth, durationMs * pxPerMs + SIDE_PAD * 2);

  const onLayout = (event: LayoutChangeEvent) => {
    const width = event.nativeEvent.layout.width;
    setViewport(width);
  };

  const onScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    scrollXRef.current = event.nativeEvent.contentOffset.x;
  };

  // Zoom around a screen anchor so the content under the fingers stays put.
  // Scroll is applied after the new content width is committed, otherwise the
  // ScrollView clamps to the old (shorter or longer) content.
  const pendingScrollRef = useRef<number | null>(null);
  const applyZoom = useCallback((nextZoom: number, anchorX?: number) => {
    const previous = zoomRef.current;
    const clamped = clamp(nextZoom, MIN_PX_PER_SECOND, MAX_PX_PER_SECOND);
    if (Math.abs(clamped - previous) < 0.25) return;

    const width = viewportWidthRef.current;
    const anchor = clamp(anchorX ?? width / 2, 0, Math.max(0, width));
    const timeAtAnchor = (scrollXRef.current + anchor) / (previous / 1000);
    const targetScroll = Math.max(0, timeAtAnchor * (clamped / 1000) - anchor);

    zoomRef.current = clamped;
    scrollXRef.current = targetScroll;
    pendingScrollRef.current = targetScroll;
    setZoom(clamped);
  }, []);

  useEffect(() => {
    const target = pendingScrollRef.current;
    if (target === null) return;
    pendingScrollRef.current = null;
    scrollRef.current?.scrollTo({ x: target, animated: false });
  }, [zoom]);

  const zoomAroundPlayhead = useCallback(
    (factor: number) => {
      const width = viewportWidthRef.current;
      const screenX = playheadMs * (zoomRef.current / 1000) - scrollXRef.current;
      const anchor = screenX >= 0 && screenX <= width ? screenX : width / 2;
      applyZoom(zoomRef.current * factor, anchor);
    },
    [applyZoom, playheadMs],
  );

  const fitTimeline = useCallback(() => {
    if (durationMs <= 0 || viewportWidthRef.current <= 0) return;
    const fitZoom = clamp(
      ((viewportWidthRef.current - SIDE_PAD * 2) / durationMs) * 1000,
      MIN_PX_PER_SECOND,
      MAX_PX_PER_SECOND,
    );
    const willChange = Math.abs(fitZoom - zoomRef.current) >= 0.25;

    applyZoom(fitZoom, 0);
    scrollXRef.current = 0;

    if (willChange) {
      pendingScrollRef.current = 0;
    } else {
      scrollRef.current?.scrollTo({ x: 0, animated: false });
    }
  }, [applyZoom, durationMs]);

  const pinch = usePinchGesture({
    runOnJS: true,
    onBegin: () => {
      pinchStartZoomRef.current = zoomRef.current;
    },
    onUpdate: (event) => {
      applyZoom(
        pinchStartZoomRef.current * event.scale,
        event.focalX - GUTTER - spacing.lg,
      );
    },
  });

  const handleDragStart = useCallback(
    (clipId: string) => {
      const fromIndex = timeline.clips.findIndex((clip) => clip.id === clipId);
      if (fromIndex === -1) return;

      onPause();
      onSelectClip(clipId);

      dragRef.current = { id: clipId, fromIndex, translationX: 0 };
      dropRef.current = fromIndex;
      setDragging({ id: clipId, fromIndex });
      setDropIndex(fromIndex);
      thump();
    },
    [onPause, onSelectClip, timeline.clips],
  );

  const handleDragMove = useCallback(
    (translationX: number) => {
      const current = dragRef.current;
      if (!current) return;

      current.translationX = translationX;

      const clip = timeline.clips[current.fromIndex];
      if (!clip) return;

      const centerMs =
        clip.startMs + (clip.endMs - clip.startMs) / 2 + translationX / pxPerMs;
      const target = clipInsertIndex(timeline.clips, current.fromIndex, centerMs);

      if (target !== dropRef.current) {
        dropRef.current = target;
        setDropIndex(target);
        tick();
      }
    },
    [pxPerMs, timeline.clips],
  );

  const handleDragEnd = useCallback(
    (canceled: boolean) => {
      const current = dragRef.current;
      const target = dropRef.current;

      dragRef.current = null;
      dropRef.current = null;
      setDragging(null);
      setDropIndex(null);

      if (!current || canceled || target === null) return;
      if (target !== current.fromIndex) onReorderClip(current.id, target);
    },
    [onReorderClip],
  );

  useEffect(() => {
    if (!isPlaying || dragging || viewportWidth <= 0) return;
    const x = playheadMs * pxPerMs;
    const current = scrollXRef.current;

    if (x > current + viewportWidth * 0.78 || x < current + 12) {
      const target = Math.max(0, x - viewportWidth * 0.32);
      scrollRef.current?.scrollTo({ x: target, animated: false });
      scrollXRef.current = target;
    }
  }, [playheadMs, isPlaying, pxPerMs, viewportWidth, dragging]);

  const texts = timeline.texts ?? [];
  const audio = timeline.audio ?? [];

  const dropLeft = useMemo(() => {
    if (!dragging || dropIndex === null) return null;

    const remaining = timeline.clips.filter((_, index) => index !== dragging.fromIndex);
    if (remaining.length === 0) return null;

    // The marker shows the edge the clip will snap to once it is lifted out
    // of the current layout: the end of the clip immediately before it.
    const before = Math.min(dropIndex, remaining.length);
    const atMs = before <= 0 ? 0 : remaining[before - 1].endMs;

    return atMs * pxPerMs;
  }, [dragging, dropIndex, timeline.clips, pxPerMs]);

  const zoomLabel = `${(zoom / DEFAULT_PX_PER_SECOND).toFixed(1)}×`;
  const canZoomOut = zoom > MIN_PX_PER_SECOND + 0.5;
  const canZoomIn = zoom < MAX_PX_PER_SECOND - 0.5;

  return (
    <View style={styles.outer}>
      <View style={styles.zoomBar}>
        <View style={styles.zoomHint}>
          <Ionicons name="layers-outline" size={11} color={colors.textFaint} />
          <AppText variant="caption" color={colors.textFaint} style={styles.zoomHintText}>
            TIMELINE · HOLD & DRAG TO REORDER
          </AppText>
        </View>

        <View style={styles.zoomActions}>
          <Pressable
            onPress={() => zoomAroundPlayhead(1 / ZOOM_STEP)}
            disabled={!canZoomOut}
            accessibilityRole="button"
            accessibilityLabel="Zoom timeline out"
            hitSlop={8}
            style={({ pressed }) => [
              styles.zoomButton,
              !canZoomOut && styles.zoomDisabled,
              pressed && styles.pressed,
            ]}
          >
            <Ionicons name="remove" size={14} color={colors.text} />
          </Pressable>

          <Pressable
            onPress={fitTimeline}
            accessibilityRole="button"
            accessibilityLabel="Fit timeline to screen"
            hitSlop={6}
            style={({ pressed }) => [styles.zoomValue, pressed && styles.pressed]}
          >
            <AppText variant="caption" color={colors.textMuted} style={styles.zoomValueText}>
              {zoomLabel}
            </AppText>
          </Pressable>

          <Pressable
            onPress={() => zoomAroundPlayhead(ZOOM_STEP)}
            disabled={!canZoomIn}
            accessibilityRole="button"
            accessibilityLabel="Zoom timeline in"
            hitSlop={8}
            style={({ pressed }) => [
              styles.zoomButton,
              !canZoomIn && styles.zoomDisabled,
              pressed && styles.pressed,
            ]}
          >
            <Ionicons name="add" size={14} color={colors.text} />
          </Pressable>
        </View>
      </View>

      <GestureDetector gesture={pinch}>
        <View style={styles.wrap} onLayout={onLayout}>
          <View style={styles.gutter}>
            <View style={{ height: RULER_H }} />
            <View style={[styles.gutterRow, { height: VIDEO_H }]}>
              <Ionicons name="videocam-outline" size={12} color={colors.textFaint} />
              <AppText variant="caption" color={colors.textFaint} style={styles.gutterLabel}>
                VIDEO
              </AppText>
            </View>
            <View style={styles.gutterGap} />
            <View style={[styles.gutterRow, { height: TEXT_H }]}>
              <Ionicons name="text-outline" size={11} color={colors.textFaint} />
              <AppText variant="caption" color={colors.textFaint} style={styles.gutterLabel}>
                TEXT
              </AppText>
            </View>
            <View style={styles.gutterGap} />
            <View style={[styles.gutterRow, { height: AUDIO_H }]}>
              <Ionicons name="musical-notes-outline" size={11} color={colors.textFaint} />
              <AppText variant="caption" color={colors.textFaint} style={styles.gutterLabel}>
                MUSIC
              </AppText>
            </View>
          </View>

          <ScrollView
            ref={scrollRef}
            horizontal
            showsHorizontalScrollIndicator={false}
            onScroll={onScroll}
            scrollEventThrottle={16}
            scrollEnabled={!dragging}
            style={styles.scroll}
          >
            <View style={{ width: contentWidth }}>
              <Ruler
                durationMs={durationMs}
                contentWidth={contentWidth}
                pxPerMs={pxPerMs}
                onSeek={onSeek}
              />

              <View style={[styles.videoTrack, { width: contentWidth, height: VIDEO_H }]}>
                {timeline.clips.length === 0 ? (
                  <View style={styles.trackEmpty}>
                    <Ionicons name="add-circle-outline" size={14} color={colors.textFaint} />
                    <AppText variant="caption" color={colors.textFaint}>
                      Video track is empty
                    </AppText>
                  </View>
                ) : (
                  timeline.clips.map((clip) => (
                    <DraggableClipMemo
                      key={clip.id}
                      clip={clip}
                      asset={mediaById.get(clip.assetId)}
                      pxPerMs={pxPerMs}
                      selected={clip.id === selectedClipId}
                      dragging={dragging?.id === clip.id}
                      onSelect={onSelectClip}
                      onTrim={onTrimClip}
                      onDragStart={handleDragStart}
                      onDragMove={handleDragMove}
                      onDragEnd={handleDragEnd}
                    />
                  ))
                )}

                {dropLeft !== null ? (
                  <View pointerEvents="none" style={[styles.dropLine, { left: dropLeft }]}>
                    <View style={styles.dropCap} />
                  </View>
                ) : null}
              </View>

              <View style={[styles.track, styles.textTrack, { width: contentWidth, height: TEXT_H }]}>
                {texts.length === 0 ? (
                  <View style={styles.trackEmptySmall}>
                    <AppText variant="caption" color={colors.textFaint}>
                      Add titles with the Text tool
                    </AppText>
                  </View>
                ) : (
                  texts.map((text) => (
                    <Pressable
                      key={text.id}
                      onPress={() => onEditText(text)}
                      accessibilityRole="button"
                      accessibilityLabel={`Edit text ${text.text}`}
                      style={[
                        styles.textBlock,
                        {
                          left: text.startMs * pxPerMs,
                          width: Math.max(26, (text.endMs - text.startMs) * pxPerMs),
                        },
                        text.id === selectedTextId && styles.blockSelected,
                      ]}
                    >
                      <Ionicons name="text" size={10} color={colors.primary} />
                      <AppText variant="caption" color={colors.text} style={styles.blockText} numberOfLines={1}>
                        {text.text}
                      </AppText>
                    </Pressable>
                  ))
                )}
              </View>

              <View style={[styles.track, styles.audioTrack, { width: contentWidth, height: AUDIO_H }]}>
                {audio.length === 0 ? (
                  <View style={styles.trackEmptySmall}>
                    <AppText variant="caption" color={colors.textFaint}>
                      Add a soundtrack with the Music tool
                    </AppText>
                  </View>
                ) : (
                  audio.map((track) => (
                    <Pressable
                      key={track.id}
                      onPress={() => onEditAudio(track)}
                      accessibilityRole="button"
                      accessibilityLabel={`Edit music ${track.title}`}
                      style={[
                        styles.audioBlock,
                        {
                          left: track.startMs * pxPerMs,
                          width: Math.max(26, (track.endMs - track.startMs) * pxPerMs),
                        },
                        track.id === selectedAudioId && styles.blockSelected,
                      ]}
                    >
                      <Ionicons name="musical-notes" size={10} color={colors.success} />
                      <AppText variant="caption" color={colors.text} style={styles.blockText} numberOfLines={1}>
                        {track.title}
                      </AppText>
                    </Pressable>
                  ))
                )}
              </View>

              <View
                pointerEvents="none"
                style={[styles.playhead, { left: playheadMs * pxPerMs }]}
              >
                <View style={styles.playheadKnob} />
                <View style={styles.playheadLine} />
              </View>
            </View>
          </ScrollView>
        </View>
      </GestureDetector>
    </View>
  );
}

const styles = StyleSheet.create({
  outer: {
    gap: 2,
  },
  zoomBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingBottom: 2,
    gap: spacing.sm,
  },
  zoomHint: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    flexShrink: 1,
  },
  zoomHintText: {
    fontSize: 8,
    lineHeight: 10,
    letterSpacing: 0.5,
    fontFamily: fontFamily.bodySemiBold,
  },
  zoomActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    paddingHorizontal: 2,
    borderRadius: 9,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  zoomButton: {
    width: 26,
    height: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  zoomValue: {
    minWidth: 38,
    height: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  zoomValueText: {
    fontFamily: fontFamily.bodySemiBold,
    fontSize: 9.5,
    lineHeight: 12,
  },
  zoomDisabled: {
    opacity: 0.35,
  },
  pressed: {
    opacity: 0.7,
  },
  wrap: {
    flexDirection: 'row',
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.xs,
  },
  gutter: {
    width: GUTTER,
    paddingRight: 4,
  },
  gutterRow: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  gutterGap: {
    height: TRACK_GAP,
  },
  gutterLabel: {
    fontSize: 8,
    lineHeight: 10,
    letterSpacing: 0.4,
    fontFamily: fontFamily.bodySemiBold,
  },
  scroll: {
    flex: 1,
  },
  ruler: {
    height: RULER_H,
    justifyContent: 'flex-end',
  },
  tick: {
    position: 'absolute',
    bottom: 0,
    top: 0,
  },
  tickLine: {
    position: 'absolute',
    bottom: 0,
    width: 1,
    height: 4,
    backgroundColor: colors.borderStrong,
  },
  tickLineMajor: {
    height: 7,
    backgroundColor: colors.textFaint,
  },
  tickLabel: {
    position: 'absolute',
    top: 1,
    left: 3,
    fontSize: 8,
    lineHeight: 10,
  },
  videoTrack: {
    flexDirection: 'row',
    borderRadius: radii.sm,
    backgroundColor: colors.bgElevated,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
  },
  track: {
    marginTop: TRACK_GAP,
    borderRadius: radii.xs,
    backgroundColor: colors.bgElevated,
    borderWidth: 1,
    borderColor: colors.border,
    justifyContent: 'center',
  },
  textTrack: {
    backgroundColor: 'rgba(106, 69, 255, 0.06)',
    borderColor: 'rgba(106, 69, 255, 0.22)',
  },
  audioTrack: {
    backgroundColor: 'rgba(56, 217, 150, 0.05)',
    borderColor: 'rgba(56, 217, 150, 0.2)',
  },
  trackEmpty: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  trackEmptySmall: {
    position: 'absolute',
    left: spacing.sm,
    top: 0,
    bottom: 0,
    justifyContent: 'center',
  },
  clip: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    borderRadius: radii.xs,
    backgroundColor: colors.surfaceHigher,
    borderWidth: 1.5,
    borderColor: colors.borderStrong,
  },
  clipFill: {
    flex: 1,
    borderRadius: radii.xs,
    overflow: 'hidden',
  },
  clipSelected: {
    borderColor: colors.primary,
    zIndex: 2,
  },
  clipDragging: {
    zIndex: 8,
    elevation: 8,
    borderColor: colors.primary,
    shadowColor: '#000000',
    shadowOpacity: 0.45,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 5 },
  },
  filmstrip: {
    flexDirection: 'row',
    height: '100%',
  },
  filmFrame: {
    flex: 1,
    height: '100%',
  },
  clipFallback: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surfaceHigher,
  },
  clipShade: {
    backgroundColor: 'rgba(6, 6, 10, 0.18)',
  },
  clipTop: {
    position: 'absolute',
    top: 3,
    left: 4,
    right: 4,
    flexDirection: 'row',
    gap: 3,
  },
  imageBadge: {
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: 'rgba(6, 6, 10, 0.65)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  transitionBadge: {
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: 'rgba(6, 6, 10, 0.72)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  speedBadge: {
    paddingHorizontal: 4,
    borderRadius: 4,
    backgroundColor: 'rgba(6, 6, 10, 0.68)',
  },
  badgeText: {
    fontSize: 8,
    lineHeight: 12,
    fontFamily: fontFamily.bodyBold,
  },
  clipLabel: {
    position: 'absolute',
    left: 4,
    right: 4,
    bottom: 3,
    paddingHorizontal: 4,
    paddingVertical: 1,
    borderRadius: 3,
    backgroundColor: 'rgba(6, 6, 10, 0.62)',
  },
  clipLabelText: {
    fontSize: 7.5,
    lineHeight: 10,
    letterSpacing: 0.3,
    fontFamily: fontFamily.bodySemiBold,
  },
  handle: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    width: 7,
    backgroundColor: colors.primary,
  },
  handleLeft: {
    left: 0,
    borderTopLeftRadius: radii.xs,
    borderBottomLeftRadius: radii.xs,
  },
  handleRight: {
    right: 0,
    borderTopRightRadius: radii.xs,
    borderBottomRightRadius: radii.xs,
  },
  dropLine: {
    position: 'absolute',
    top: -2,
    bottom: -2,
    width: 3,
    marginLeft: -1.5,
    borderRadius: 2,
    backgroundColor: colors.primary,
    zIndex: 9,
  },
  dropCap: {
    position: 'absolute',
    top: 0,
    left: -3,
    width: 9,
    height: 9,
    borderRadius: 4.5,
    backgroundColor: colors.white,
    borderWidth: 2,
    borderColor: colors.primary,
  },
  textBlock: {
    position: 'absolute',
    top: 3,
    bottom: 3,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 5,
    borderRadius: radii.xs,
    backgroundColor: colors.surfaceHigh,
    borderWidth: 1,
    borderColor: 'rgba(106, 69, 255, 0.4)',
    overflow: 'hidden',
  },
  audioBlock: {
    position: 'absolute',
    top: 3,
    bottom: 3,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 5,
    borderRadius: radii.xs,
    backgroundColor: 'rgba(56, 217, 150, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(56, 217, 150, 0.34)',
    overflow: 'hidden',
  },
  blockSelected: {
    borderColor: colors.primary,
    backgroundColor: colors.surfaceHigher,
  },
  blockText: {
    fontSize: 9,
    lineHeight: 12,
    flexShrink: 1,
  },
  playhead: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    width: 12,
    marginLeft: -6,
    alignItems: 'center',
    zIndex: 5,
  },
  playheadKnob: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: colors.white,
    borderWidth: 2,
    borderColor: colors.primary,
    marginTop: RULER_H - 5,
  },
  playheadLine: {
    flex: 1,
    width: 1.5,
    backgroundColor: colors.white,
  },
});
