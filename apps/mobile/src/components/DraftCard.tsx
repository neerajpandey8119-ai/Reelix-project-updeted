import { Pressable, StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import {
  colors,
  fontFamily,
  formatDuration,
  formatRelativeTime,
  radii,
  spacing,
} from '@reelix/shared';
import type { Draft, MediaAsset } from '@reelix/shared';
import { useMediaThumbnail } from '../hooks/useMediaThumbnail';
import { AppText } from './AppText';

function DraftThumb({ asset }: { asset: MediaAsset }) {
  const { uri } = useMediaThumbnail(asset);

  if (!uri) {
    return (
      <View style={[styles.thumb, styles.thumbFallback]}>
        <Ionicons name="film-outline" size={18} color={colors.textFaint} />
      </View>
    );
  }

  return (
    <Image
      source={{ uri }}
      style={styles.thumb}
      contentFit="cover"
      transition={120}
      recyclingKey={asset.id}
    />
  );
}

interface Props {
  draft: Draft;
  onPress: (draft: Draft) => void;
  onMore: (draft: Draft) => void;
}

/** Recent-draft row: poster frame, title, duration and last-saved time. */
export function DraftCard({ draft, onPress, onMore }: Props) {
  const firstMedia = draft.media[0];
  const clipCount = draft.timeline.clips.length;

  return (
    <Pressable
      onPress={() => onPress(draft)}
      accessibilityRole="button"
      accessibilityLabel={`Open ${draft.title}`}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}
    >
      {firstMedia ? (
        <DraftThumb asset={firstMedia} />
      ) : (
        <View style={[styles.thumb, styles.thumbFallback]}>
          <Ionicons name="film-outline" size={18} color={colors.textFaint} />
        </View>
      )}

      <View style={styles.meta}>
        <AppText variant="body" numberOfLines={1} style={styles.title}>
          {draft.title}
        </AppText>
        <AppText variant="caption" color={colors.textFaint} style={styles.sub}>
          {formatDuration(draft.durationMs)} · {draft.aspectRatio}
          {clipCount > 0 ? ` · ${clipCount} ${clipCount === 1 ? 'clip' : 'clips'}` : ''}
        </AppText>
        <AppText variant="caption" color={colors.textFaint}>
          Edited {formatRelativeTime(draft.updatedAt)}
        </AppText>
      </View>

      <Pressable
        onPress={() => onMore(draft)}
        accessibilityRole="button"
        accessibilityLabel={`More options for ${draft.title}`}
        hitSlop={10}
        style={({ pressed }) => [styles.more, pressed && styles.morePressed]}
      >
        <Ionicons name="ellipsis-horizontal" size={18} color={colors.textMuted} />
      </Pressable>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.md,
    padding: spacing.sm + 2,
  },
  pressed: {
    backgroundColor: colors.surfaceHigh,
    borderColor: colors.borderStrong,
  },
  thumb: {
    width: 58,
    height: 58,
    borderRadius: radii.sm,
  },
  thumbFallback: {
    backgroundColor: colors.surfaceHigher,
    alignItems: 'center',
    justifyContent: 'center',
  },
  meta: {
    flex: 1,
    gap: 2,
  },
  title: {
    fontFamily: fontFamily.bodySemiBold,
  },
  sub: {
    marginTop: 1,
  },
  more: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  morePressed: {
    backgroundColor: colors.surfaceHigher,
  },
});
