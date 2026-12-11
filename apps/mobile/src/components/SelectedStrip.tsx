import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import {
  colors,
  fontFamily,
  formatDuration,
  radii,
  spacing,
} from '@reelix/shared';
import type { MediaAsset } from '@reelix/shared';
import { useMediaThumbnail } from '../hooks/useMediaThumbnail';
import { clipLength } from '../stores/draftStore';
import { AppText } from './AppText';
import { Button } from './Button';

interface Props {
  assets: MediaAsset[];
  onRemove: (asset: MediaAsset) => void;
  onClear: () => void;
  onNext: () => void;
  busy?: boolean;
}

function SelectedThumb({
  asset,
  order,
  onRemove,
}: {
  asset: MediaAsset;
  order: number;
  onRemove: (asset: MediaAsset) => void;
}) {
  const { uri } = useMediaThumbnail(asset);

  return (
    <Pressable
      onPress={() => onRemove(asset)}
      accessibilityRole="button"
      accessibilityLabel={`Remove ${asset.filename}, position ${order}`}
      style={({ pressed }) => [styles.thumb, pressed && styles.thumbPressed]}
    >
      {uri ? (
        <Image
          source={{ uri }}
          style={StyleSheet.absoluteFill}
          contentFit="cover"
          transition={100}
          recyclingKey={asset.id}
        />
      ) : (
        <View style={[StyleSheet.absoluteFill, styles.thumbPlaceholder]} />
      )}

      <View style={styles.thumbOrder}>
        <AppText variant="caption" color={colors.white} style={styles.thumbOrderText}>
          {order}
        </AppText>
      </View>

      <View style={styles.remove}>
        <Ionicons name="close" size={10} color={colors.white} />
      </View>
    </Pressable>
  );
}

/** Ordered selection tray pinned above the picker's Next action. */
export function SelectedStrip({ assets, onRemove, onClear, onNext, busy }: Props) {
  const totalMs = assets.reduce((sum, asset) => sum + clipLength(asset), 0);

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <AppText variant="bodySmall" color={colors.textMuted}>
          <AppText variant="bodySmall" color={colors.text} style={styles.count}>
            {assets.length} {assets.length === 1 ? 'clip' : 'clips'}
          </AppText>{' '}
          · {formatDuration(totalMs)} total
        </AppText>
        <Pressable
          onPress={onClear}
          accessibilityRole="button"
          accessibilityLabel="Clear selection"
          hitSlop={8}
        >
          <AppText variant="bodySmall" color={colors.textMuted} style={styles.clear}>
            Clear
          </AppText>
        </Pressable>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.strip}
      >
        {assets.map((asset, index) => (
          <SelectedThumb
            key={asset.id}
            asset={asset}
            order={index + 1}
            onRemove={onRemove}
          />
        ))}
      </ScrollView>

      <Button
        label={assets.length === 0 ? 'Select clips to continue' : 'Next · create project'}
        onPress={onNext}
        disabled={assets.length === 0}
        loading={busy}
        style={styles.next}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.bgElevated,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: spacing.sm,
    paddingHorizontal: spacing.lg,
    gap: spacing.sm,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  count: {
    fontFamily: fontFamily.bodySemiBold,
  },
  clear: {
    fontFamily: fontFamily.bodySemiBold,
  },
  strip: {
    gap: spacing.sm,
    paddingVertical: 2,
  },
  thumb: {
    width: 52,
    height: 52,
    borderRadius: radii.sm,
    overflow: 'hidden',
    backgroundColor: colors.surfaceHigh,
    borderWidth: 1,
    borderColor: colors.borderStrong,
  },
  thumbPressed: {
    opacity: 0.8,
  },
  thumbPlaceholder: {
    backgroundColor: colors.surfaceHigh,
  },
  thumbOrder: {
    position: 'absolute',
    left: 3,
    top: 3,
    minWidth: 16,
    height: 16,
    paddingHorizontal: 3,
    borderRadius: 8,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  thumbOrderText: {
    fontSize: 9,
    lineHeight: 12,
    fontFamily: fontFamily.bodyBold,
  },
  remove: {
    position: 'absolute',
    right: 2,
    bottom: 2,
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: 'rgba(6, 6, 10, 0.78)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  next: {
    marginBottom: spacing.sm,
  },
});
