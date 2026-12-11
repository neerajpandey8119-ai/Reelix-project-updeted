import { memo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import { colors, formatDuration, radii } from '@reelix/shared';
import type { MediaAsset } from '@reelix/shared';
import { useMediaThumbnail } from '../hooks/useMediaThumbnail';
import { AppText } from './AppText';

interface Props {
  asset: MediaAsset;
  size: number;
  /** 1-based position in the ordered selection; 0 when not selected. */
  order: number;
  onPress: (asset: MediaAsset) => void;
}

function MediaTileInner({ asset, size, order, onPress }: Props) {
  const { uri, loading } = useMediaThumbnail(asset);
  const selected = order > 0;

  return (
    <Pressable
      onPress={() => onPress(asset)}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      accessibilityLabel={`${asset.kind === 'video' ? 'Video' : 'Photo'} ${asset.filename}${
        selected ? `, selected position ${order}` : ''
      }`}
      style={({ pressed }) => [
        styles.tile,
        { width: size, height: size },
        selected && styles.selected,
        pressed && styles.pressed,
      ]}
    >
      {uri ? (
        <Image
          source={{ uri }}
          style={StyleSheet.absoluteFill}
          contentFit="cover"
          transition={120}
          recyclingKey={asset.id}
        />
      ) : (
        <View style={[StyleSheet.absoluteFill, styles.placeholder]}>
          {!loading ? (
            <Ionicons
              name={asset.kind === 'video' ? 'videocam-outline' : 'image-outline'}
              size={20}
              color={colors.textFaint}
            />
          ) : null}
        </View>
      )}

      {asset.kind === 'video' ? (
        <View style={styles.durationChip}>
          <Ionicons name="play" size={8} color={colors.white} />
          <AppText variant="caption" color={colors.white} style={styles.durationText}>
            {formatDuration(asset.durationMs)}
          </AppText>
        </View>
      ) : null}

      {selected ? (
        <>
          <View style={styles.selectedTint} pointerEvents="none" />
          <View style={styles.orderBadge}>
            <AppText variant="caption" color={colors.white} style={styles.orderText}>
              {order}
            </AppText>
          </View>
        </>
      ) : (
        <View style={styles.emptyBadge} pointerEvents="none" />
      )}
    </Pressable>
  );
}

export const MediaTile = memo(MediaTileInner);

const styles = StyleSheet.create({
  tile: {
    borderRadius: radii.xs,
    overflow: 'hidden',
    backgroundColor: colors.surfaceHigh,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  selected: {
    borderColor: colors.primary,
  },
  pressed: {
    opacity: 0.82,
  },
  placeholder: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surfaceHigh,
  },
  durationChip: {
    position: 'absolute',
    left: 5,
    bottom: 5,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: 'rgba(6, 6, 10, 0.68)',
    borderRadius: 5,
    paddingHorizontal: 5,
    paddingVertical: 2,
  },
  durationText: {
    fontSize: 10,
    lineHeight: 13,
  },
  selectedTint: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(106, 69, 255, 0.22)',
  },
  orderBadge: {
    position: 'absolute',
    top: 5,
    right: 5,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: colors.primary,
    borderWidth: 1.5,
    borderColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  orderText: {
    fontSize: 11,
    lineHeight: 14,
  },
  emptyBadge: {
    position: 'absolute',
    top: 6,
    right: 6,
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: 'rgba(255, 255, 255, 0.55)',
    backgroundColor: 'rgba(6, 6, 10, 0.22)',
  },
});
