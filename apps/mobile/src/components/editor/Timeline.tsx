import { useEffect, useRef, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  View,
  type LayoutChangeEvent,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  type ScrollViewInstance,
} from 'react-native';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import {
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

const PX_PER_SECOND = 58;
const PX_PER_MS = PX_PER_SECOND / 1000;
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
  onSeek: (ms: number) => void;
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

function ClipBlock({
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

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`Clip ${clip.assetId.split('/').pop() ?? ''}, ${formatDuration(durationMs)}`}
      style={[
        styles.clip,
        { left: clip.startMs * PX_PER_MS, width },
        selected && styles.clipSelected,
      ]}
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

function Ruler({
  durationMs,
  contentWidth,
  onSeek,
}: {
  durationMs: number;
  contentWidth: number;
  onSeek: (ms: number) => void;
}) {
  const majorStep = durationMs > 90_000 ? 10_000 : durationMs > 45_000 ? 5_000 : 2_000;
  const minorStep = majorStep / 2;
  const tickCount = Math.ceil(Math.max(durationMs, 1) / minorStep) + 1;

  return (
    <Pressable
      style={[styles.ruler, { width: contentWidth }]}
      onPress={(event) => onSeek(Math.max(0, event.nativeEvent.locationX / PX_PER_MS))}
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
            style={[styles.tick, { left: time * PX_PER_MS }]}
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

/** Multi-track timeline: video filmstrip, text overlays and the music bed. */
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
  onSeek,
}: Props) {
  const scrollRef = useRef<ScrollViewInstance | null>(null);
  const scrollXRef = useRef(0);
  const [viewport, setViewport] = useState(0);

  const viewportWidth = Math.max(0, viewport - GUTTER);
  const durationMs = timeline.durationMs;
  const contentWidth = Math.max(
    viewportWidth,
    durationMs * PX_PER_MS + SIDE_PAD * 2,
    viewportWidth,
  );
  const pxPerMs = PX_PER_MS;

  const onLayout = (event: LayoutChangeEvent) => {
    setViewport(event.nativeEvent.layout.width);
  };

  const onScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    scrollXRef.current = event.nativeEvent.contentOffset.x;
  };

  useEffect(() => {
    if (!isPlaying || viewportWidth <= 0) return;
    const x = playheadMs * pxPerMs;
    const current = scrollXRef.current;

    if (x > current + viewportWidth * 0.78 || x < current + 12) {
      const target = Math.max(0, x - viewportWidth * 0.32);
      scrollRef.current?.scrollTo({ x: target, animated: false });
      scrollXRef.current = target;
    }
  }, [playheadMs, isPlaying, pxPerMs, viewportWidth]);

  const texts = timeline.texts ?? [];
  const audio = timeline.audio ?? [];

  return (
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
        style={styles.scroll}
      >
        <View style={{ width: contentWidth }}>
          <Ruler durationMs={durationMs} contentWidth={contentWidth} onSeek={onSeek} />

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
                <ClipBlock
                  key={clip.id}
                  clip={clip}
                  asset={mediaById.get(clip.assetId)}
                  width={Math.max(18, (clip.endMs - clip.startMs) * pxPerMs)}
                  selected={clip.id === selectedClipId}
                  onPress={() => onSelectClip(clip.id)}
                  onTrim={() => onTrimClip(clip.id)}
                />
              ))
            )}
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
  );
}

const styles = StyleSheet.create({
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
    overflow: 'hidden',
    backgroundColor: colors.surfaceHigher,
    borderWidth: 1.5,
    borderColor: colors.borderStrong,
  },
  clipSelected: {
    borderColor: colors.primary,
    zIndex: 2,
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
