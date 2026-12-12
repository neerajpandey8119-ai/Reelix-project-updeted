import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import { Image } from 'expo-image';
import { VideoView, type VideoPlayer } from 'expo-video';
import { Ionicons } from '@expo/vector-icons';
import {
  ASPECT_RATIO_VALUE,
  clipTransitionProgress,
  colors,
  fontFamily,
  formatDuration,
  radii,
  spacing,
  type AspectRatio,
  type MediaAsset,
  type Timeline,
  type TimelineClip,
  type TimelineText,
} from '@reelix/shared';

import { AppText } from '../AppText';
import { filterTint } from '../../data/editor';
import { textFontFamily } from '../../editor/textStyles';

interface Props {
  player: VideoPlayer;
  timeline: Timeline;
  playheadMs: number;
  isPlaying: boolean;
  aspectRatio: AspectRatio;
  activeClip: TimelineClip | null;
  activeAsset: MediaAsset | null;
  /** Live preview of the text being edited in the text sheet. */
  draftText: TimelineText | null;
  onTogglePlay: () => void;
}

function TextOverlay({
  text,
  timeMs,
  frameWidth,
  frameHeight,
}: {
  text: TimelineText;
  timeMs: number;
  frameWidth: number;
  frameHeight: number;
}) {
  const duration = Math.max(1, text.endMs - text.startMs);
  const local = Math.max(0, timeMs - text.startMs);

  let content = text.text;
  let opacity = 1;
  let scale = 1;

  if (text.animation === 'fade') {
    const fadeIn = Math.min(1, local / 300);
    const fadeOut = Math.min(1, (duration - local) / 300);
    opacity = Math.max(0, Math.min(fadeIn, fadeOut));
  } else if (text.animation === 'pop') {
    const progress = Math.min(1, local / 260);
    scale = 0.72 + 0.28 * progress;
    opacity = Math.min(1, local / 120);
  } else if (text.animation === 'typewriter') {
    const revealWindow = Math.max(400, duration * 0.6);
    const chars = Math.ceil((Math.min(local, revealWindow) / revealWindow) * text.text.length);
    content = text.text.slice(0, chars);
  }

  const fontSize = text.fontSize * (frameWidth / 390);

  return (
    <View
      pointerEvents="none"
      style={[
        styles.textAnchor,
        {
          top: Math.max(4, text.y * frameHeight - fontSize),
          paddingHorizontal: frameWidth * 0.05,
        },
      ]}
    >
      <AppText
        style={[
          styles.overlayText,
          {
            color: text.color,
            fontFamily: textFontFamily(text.font),
            fontSize,
            lineHeight: fontSize * 1.2,
            textAlign: text.align,
            opacity,
            transform: [{ scale }],
          },
        ]}
      >
        {content}
      </AppText>
    </View>
  );
}

/** 9:16 (or chosen ratio) preview: video/still, filter approximation, text. */
export function PreviewStage({
  player,
  timeline,
  playheadMs,
  isPlaying,
  aspectRatio,
  activeClip,
  activeAsset,
  draftText,
  onTogglePlay,
}: Props) {
  const [box, setBox] = useState({ width: 0, height: 0 });

  const onLayout = (event: LayoutChangeEvent) => {
    const { width, height } = event.nativeEvent.layout;
    setBox({ width, height });
  };

  const ratio = ASPECT_RATIO_VALUE[aspectRatio];
  let frameHeight = Math.min(box.height, box.width / ratio, 430);
  let frameWidth = frameHeight * ratio;
  if (frameWidth > box.width) {
    frameWidth = box.width;
    frameHeight = frameWidth / ratio;
  }

  const visibleTexts = useMemo(() => {
    const texts = timeline.texts ?? [];
    return texts
      .filter((text) => playheadMs >= text.startMs && playheadMs < text.endMs)
      .map((text) =>
        draftText && draftText.id === text.id ? draftText : text,
      );
  }, [timeline.texts, playheadMs, draftText]);

  // While adding a brand-new text the overlay is not in the document yet.
  const overlays =
    draftText && !visibleTexts.some((text) => text.id === draftText.id)
      ? [...visibleTexts, draftText]
      : visibleTexts;

  const tint = filterTint(activeClip?.filter);
  const cropFit = activeClip?.crop === 'fill' ? 'cover' : 'contain';
  const hasFrame = frameWidth > 0 && frameHeight > 0;
  const videoAsset = activeAsset?.kind === 'video' ? activeAsset : null;
  const stillAsset = activeAsset?.kind === 'image' ? activeAsset : null;
  const hasMedia = Boolean(videoAsset || stillAsset);

  const transition = activeClip?.transition ?? 'none';
  const transitionProgress = activeClip
    ? clipTransitionProgress(activeClip, playheadMs)
    : 1;

  const mediaStyle = {
    opacity:
      transition === 'fade'
        ? transitionProgress
        : transition === 'slide'
          ? Math.min(1, 0.35 + transitionProgress * 0.65)
          : 1,
    transform: [
      {
        translateX:
          transition === 'slide' ? (1 - transitionProgress) * frameWidth * 0.4 : 0,
      },
      {
        scale: transition === 'zoom' ? 1.16 - transitionProgress * 0.16 : 1,
      },
    ],
  };

  const transitionOverlay =
    transition === 'fade'
      ? { backgroundColor: colors.black, opacity: 1 - transitionProgress }
      : transition === 'flash'
        ? { backgroundColor: colors.white, opacity: 0.9 * (1 - transitionProgress) }
        : transition === 'zoom'
          ? { backgroundColor: colors.black, opacity: 0.3 * (1 - transitionProgress) }
          : transition === 'slide'
            ? { backgroundColor: colors.black, opacity: 0.16 * (1 - transitionProgress) }
            : null;

  return (
    <View style={styles.wrap} onLayout={onLayout}>
      {hasFrame ? (
        <Pressable
          onPress={onTogglePlay}
          accessibilityRole="button"
          accessibilityLabel={isPlaying ? 'Pause preview' : 'Play preview'}
          style={[styles.frame, { width: frameWidth, height: frameHeight }]}
        >
          {videoAsset ? (
            <View style={[styles.mediaWrap, mediaStyle]}>
              <VideoView
                player={player}
                style={StyleSheet.absoluteFill}
                contentFit={cropFit}
                nativeControls={false}
                pointerEvents="none"
              />
            </View>
          ) : stillAsset ? (
            <View style={[styles.mediaWrap, mediaStyle]}>
              <Image
                source={{ uri: stillAsset.uri }}
                style={StyleSheet.absoluteFill}
                contentFit={cropFit}
                transition={80}
              />
            </View>
          ) : overlays.length > 0 ? (
            <View style={styles.blankFrame} />
          ) : (
            <View style={styles.emptyFrame}>
              <View style={styles.emptyIcon}>
                <Ionicons
                  name={timeline.clips.length === 0 ? 'film-outline' : 'play-outline'}
                  size={24}
                  color={colors.primary}
                />
              </View>
              <AppText variant="bodySmall" color={colors.textMuted} style={styles.emptyTitle}>
                {timeline.clips.length === 0 ? 'No clips yet' : 'End of timeline'}
              </AppText>
              <AppText variant="caption" color={colors.textFaint} style={styles.emptyBody}>
                {timeline.clips.length === 0
                  ? 'Import media from Home to start a project.'
                  : `${formatDuration(timeline.durationMs)} · tap play to review`}
              </AppText>
            </View>
          )}

          {tint !== 'transparent' ? (
            <View
              pointerEvents="none"
              style={[StyleSheet.absoluteFill, { backgroundColor: tint }]}
            />
          ) : null}

          {transitionOverlay ? (
            <View
              pointerEvents="none"
              style={[StyleSheet.absoluteFill, transitionOverlay]}
            />
          ) : null}

          {overlays.map((text) => (
            <TextOverlay
              key={text.id}
              text={text}
              timeMs={playheadMs}
              frameWidth={frameWidth}
              frameHeight={frameHeight}
            />
          ))}

          {!isPlaying && (hasMedia || timeline.durationMs > 0) ? (
            <View style={styles.playBadge}>
              <Ionicons name="play" size={22} color={colors.white} />
            </View>
          ) : null}

          <View style={styles.frameMeta}>
            <View style={styles.ratioChip}>
              <AppText variant="caption" color={colors.white} style={styles.ratioText}>
                {aspectRatio}
              </AppText>
            </View>
            {activeClip?.speed && activeClip.speed !== 1 ? (
              <View style={styles.ratioChip}>
                <AppText variant="caption" color={colors.white} style={styles.ratioText}>
                  {activeClip.speed}x
                </AppText>
              </View>
            ) : null}
          </View>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
  },
  frame: {
    backgroundColor: colors.black,
    borderRadius: radii.md,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  blankFrame: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: colors.black,
  },
  mediaWrap: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  emptyFrame: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.lg,
    backgroundColor: colors.bgElevated,
  },
  emptyIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.xs,
  },
  emptyTitle: {
    fontFamily: fontFamily.bodySemiBold,
    color: colors.text,
  },
  emptyBody: {
    textAlign: 'center',
    maxWidth: 230,
  },
  textAnchor: {
    position: 'absolute',
    left: 0,
    right: 0,
  },
  overlayText: {
    textAlign: 'center',
    textShadowColor: 'rgba(0, 0, 0, 0.55)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 8,
  },
  playBadge: {
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: 'rgba(6, 6, 10, 0.55)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.18)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  frameMeta: {
    position: 'absolute',
    top: spacing.sm,
    left: spacing.sm,
    flexDirection: 'row',
    gap: 4,
  },
  ratioChip: {
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: radii.xs,
    backgroundColor: 'rgba(6, 6, 10, 0.62)',
  },
  ratioText: {
    fontSize: 9,
    lineHeight: 12,
    fontFamily: fontFamily.bodySemiBold,
  },
});
