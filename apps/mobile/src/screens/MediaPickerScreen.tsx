import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Linking,
  Pressable,
  StyleSheet,
  View,
  useWindowDimensions,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { colors, fontFamily, radii, spacing, type MediaAsset } from '@reelix/shared';

import { AppText } from '../components/AppText';
import { Button } from '../components/Button';
import { MediaTile } from '../components/MediaTile';
import { SegmentedControl, type SegmentOption } from '../components/SegmentedControl';
import { SelectedStrip } from '../components/SelectedStrip';
import {
  getMediaPermission,
  loadLibraryMedia,
  requestMediaPermission,
} from '../media/library';
import { pickMediaFiles } from '../media/files';
import { resolveAssetForProject } from '../media/thumbnails';
import { useDraftStore } from '../stores/draftStore';
import type { RootStackParamList } from '../navigation/types';

type Props = NativeStackScreenProps<RootStackParamList, 'MediaPicker'>;

type TabKey = 'all' | 'videos' | 'photos';
type PermissionState = 'checking' | 'granted' | 'denied';

const GAP = 3;
const COLUMNS = 3;

export function MediaPickerScreen({ navigation }: Props) {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();

  const createDraft = useDraftStore((state) => state.createDraft);

  const [permission, setPermission] = useState<PermissionState>('checking');
  const [canAskAgain, setCanAskAgain] = useState(true);
  const [tab, setTab] = useState<TabKey>('all');
  const [assets, setAssets] = useState<MediaAsset[]>([]);
  const [selected, setSelected] = useState<MediaAsset[]>([]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [browsing, setBrowsing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const tileSize = Math.floor((width - spacing.lg * 2 - GAP * (COLUMNS - 1)) / COLUMNS);

  const loadLibrary = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setError(null);

    try {
      const media = await loadLibraryMedia();
      setAssets(media);
    } catch (loadError) {
      console.warn('[picker] library load failed', loadError);
      setError('Could not read your gallery. Check permissions and try again.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  const bootstrap = useCallback(async () => {
    setPermission('checking');

    try {
      let result = await getMediaPermission();

      if (!result.granted && result.canAskAgain) {
        result = await requestMediaPermission();
      }

      if (result.granted) {
        setPermission('granted');
        await loadLibrary();
      } else {
        setCanAskAgain(result.canAskAgain);
        setPermission('denied');
      }
    } catch (permissionError) {
      console.warn('[picker] permission check failed', permissionError);
      setPermission('denied');
      setError('Could not check media permissions on this device.');
    }
  }, [loadLibrary]);

  useEffect(() => {
    void bootstrap();
  }, [bootstrap]);

  const filtered = useMemo(() => {
    if (tab === 'all') return assets;
    return assets.filter((asset) =>
      tab === 'videos' ? asset.kind === 'video' : asset.kind === 'image',
    );
  }, [assets, tab]);

  const videoCount = useMemo(
    () => assets.filter((asset) => asset.kind === 'video').length,
    [assets],
  );

  const orderById = useMemo(() => {
    const map = new Map<string, number>();
    selected.forEach((asset, index) => map.set(asset.id, index + 1));
    return map;
  }, [selected]);

  const toggleSelection = useCallback((asset: MediaAsset) => {
    void Haptics.selectionAsync().catch(() => undefined);

    setSelected((current) => {
      const exists = current.some((item) => item.id === asset.id);
      if (exists) return current.filter((item) => item.id !== asset.id);
      return [...current, asset];
    });
  }, []);

  const removeSelection = useCallback((asset: MediaAsset) => {
    setSelected((current) => current.filter((item) => item.id !== asset.id));
  }, []);

  const clearSelection = useCallback(() => setSelected([]), []);

  const retryPermission = async () => {
    if (!canAskAgain) {
      await Linking.openSettings().catch(() => undefined);
      return;
    }

    const result = await requestMediaPermission();
    if (result.granted) {
      setPermission('granted');
      await loadLibrary();
    } else {
      setCanAskAgain(result.canAskAgain);
      if (!result.canAskAgain) {
        Alert.alert(
          'Access blocked',
          'Enable Photos and videos for Reelix in system settings, then come back and refresh.',
          [
            { text: 'Not now', style: 'cancel' },
            { text: 'Open settings', onPress: () => void Linking.openSettings() },
          ],
        );
      }
    }
  };

  const browseFiles = async () => {
    if (browsing) return;
    setBrowsing(true);

    try {
      const imported = await pickMediaFiles();
      if (imported.length === 0) return;

      setAssets((current) => {
        const known = new Set(current.map((asset) => asset.id));
        return [...imported.filter((asset) => !known.has(asset.id)), ...current];
      });
      setSelected((current) => [...current, ...imported]);
      setTab('all');
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
        () => undefined,
      );
    } catch (importError) {
      console.warn('[picker] file import failed', importError);
      Alert.alert(
        'Import failed',
        'That file could not be opened. Try another video or photo.',
      );
    } finally {
      setBrowsing(false);
    }
  };

  const createProject = async () => {
    if (selected.length === 0 || saving) return;
    setSaving(true);

    try {
      // Library ids are resolved to durable file URIs before they are written
      // into the draft, so the project survives a restart.
      const media = await Promise.all(selected.map(resolveAssetForProject));
      const draft = createDraft({ assets: media });

      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
        () => undefined,
      );
      navigation.navigate('Home', { createdDraftId: draft.id });
    } catch (createError) {
      console.warn('[picker] draft creation failed', createError);
      Alert.alert('Could not create project', 'Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const segments: SegmentOption<TabKey>[] = [
    { key: 'all', label: 'All', count: assets.length },
    { key: 'videos', label: 'Videos', count: videoCount },
    { key: 'photos', label: 'Photos', count: assets.length - videoCount },
  ];

  const renderItem = useCallback(
    ({ item }: { item: MediaAsset }) => (
      <MediaTile
        asset={item}
        size={tileSize}
        order={orderById.get(item.id) ?? 0}
        onPress={toggleSelection}
      />
    ),
    [orderById, tileSize, toggleSelection],
  );

  const listHeader = (
    <View>
      <View style={styles.tabs}>
        <SegmentedControl options={segments} value={tab} onChange={setTab} />
      </View>

      <Pressable
        onPress={browseFiles}
        disabled={browsing}
        accessibilityRole="button"
        accessibilityLabel="Browse files on SD card or USB"
        style={({ pressed }) => [styles.browseRow, pressed && styles.browsePressed]}
      >
        <View style={styles.browseIcon}>
          {browsing ? (
            <ActivityIndicator size="small" color={colors.primary} />
          ) : (
            <Ionicons name="folder-open-outline" size={19} color={colors.primary} />
          )}
        </View>
        <View style={styles.browseText}>
          <AppText variant="bodySmall" color={colors.text} style={styles.browseTitle}>
            Browse files
          </AppText>
          <AppText variant="caption" color={colors.textFaint}>
            SD card, USB drive, Downloads
          </AppText>
        </View>
        <Ionicons name="chevron-forward" size={16} color={colors.textFaint} />
      </Pressable>

      {permission === 'granted' ? (
        <AppText variant="caption" color={colors.textFaint} style={styles.hint}>
          Tap clips in the order you want them. Numbers show the edit order.
        </AppText>
      ) : null}

      {error && permission === 'granted' ? (
        <View style={styles.errorRow}>
          <Ionicons name="warning-outline" size={15} color={colors.danger} />
          <AppText variant="caption" color={colors.danger} style={styles.errorText}>
            {error}
          </AppText>
          <Pressable onPress={() => void loadLibrary(true)} hitSlop={8}>
            <AppText variant="caption" color={colors.primary} style={styles.retry}>
              Retry
            </AppText>
          </Pressable>
        </View>
      ) : null}
    </View>
  );

  const emptyState = (() => {
    if (loading) {
      return (
        <View style={styles.emptyState}>
          <ActivityIndicator color={colors.primary} />
          <AppText variant="bodySmall" color={colors.textMuted} style={styles.centerText}>
            Loading your gallery…
          </AppText>
        </View>
      );
    }

    if (tab === 'videos') {
      return (
        <View style={styles.emptyState}>
          <Ionicons name="videocam-outline" size={26} color={colors.textFaint} />
          <AppText variant="body" style={styles.emptyTitle}>
            No videos found
          </AppText>
          <AppText variant="bodySmall" color={colors.textMuted} style={styles.emptyBody}>
            Try the Photos tab, or import from a file provider.
          </AppText>
          <Button label="Browse files" size="md" variant="secondary" onPress={browseFiles} />
        </View>
      );
    }

    if (tab === 'photos') {
      return (
        <View style={styles.emptyState}>
          <Ionicons name="images-outline" size={26} color={colors.textFaint} />
          <AppText variant="body" style={styles.emptyTitle}>
            No photos found
          </AppText>
          <AppText variant="bodySmall" color={colors.textMuted} style={styles.emptyBody}>
            Try the Videos tab, or import from a file provider.
          </AppText>
          <Button label="Browse files" size="md" variant="secondary" onPress={browseFiles} />
        </View>
      );
    }

    return (
      <View style={styles.emptyState}>
        <Ionicons name="film-outline" size={26} color={colors.textFaint} />
        <AppText variant="body" style={styles.emptyTitle}>
          Your gallery is empty
        </AppText>
        <AppText variant="bodySmall" color={colors.textMuted} style={styles.emptyBody}>
          Record a clip, or browse files on this device.
        </AppText>
        <Button label="Browse files" size="md" variant="secondary" onPress={browseFiles} />
      </View>
    );
  })();

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <Pressable
          onPress={() => navigation.goBack()}
          accessibilityRole="button"
          accessibilityLabel="Go back"
          hitSlop={8}
          style={({ pressed }) => [styles.headerButton, pressed && styles.headerPressed]}
        >
          <Ionicons name="chevron-back" size={22} color={colors.text} />
        </Pressable>

        <View style={styles.headerTitle}>
          <AppText variant="h3">Select media</AppText>
          <AppText variant="caption" color={colors.textFaint}>
            {selected.length > 0
              ? `${selected.length} selected`
              : 'Choose clips and photos in order'}
          </AppText>
        </View>

        <Pressable
          onPress={() => void loadLibrary(true)}
          disabled={permission !== 'granted' || refreshing}
          accessibilityRole="button"
          accessibilityLabel="Refresh gallery"
          hitSlop={8}
          style={({ pressed }) => [styles.headerButton, pressed && styles.headerPressed]}
        >
          {refreshing ? (
            <ActivityIndicator size="small" color={colors.textMuted} />
          ) : (
            <Ionicons name="refresh" size={20} color={colors.textMuted} />
          )}
        </Pressable>
      </View>

      {permission === 'checking' ? (
        <View style={styles.center}>
          <ActivityIndicator color={colors.primary} />
          <AppText variant="bodySmall" color={colors.textMuted} style={styles.centerText}>
            Checking media access…
          </AppText>
        </View>
      ) : permission === 'denied' && assets.length === 0 ? (
        <View style={styles.center}>
          <View style={styles.lockIcon}>
            <Ionicons name="lock-closed-outline" size={26} color={colors.primary} />
          </View>
          <AppText variant="h3" style={styles.deniedTitle}>
            Allow access to your media
          </AppText>
          <AppText variant="bodySmall" color={colors.textMuted} style={styles.deniedBody}>
            Reelix needs your photos and videos to build projects. Nothing is uploaded — editing
            stays on this device.
          </AppText>
          <Button
            label={canAskAgain ? 'Allow access' : 'Open settings'}
            onPress={() => void retryPermission()}
            style={styles.deniedButton}
          />
          <Button
            label="Browse files instead"
            variant="secondary"
            onPress={() => void browseFiles()}
            style={styles.deniedSecondary}
          />
          {error ? (
            <AppText variant="caption" color={colors.danger} style={styles.centerText}>
              {error}
            </AppText>
          ) : null}
        </View>
      ) : (
        <FlatList
          style={styles.list}
          data={filtered}
          keyExtractor={(item) => item.id}
          renderItem={renderItem}
          numColumns={COLUMNS}
          ListHeaderComponent={listHeader}
          ListEmptyComponent={emptyState ?? undefined}
          extraData={orderById}
          columnWrapperStyle={styles.column}
          contentContainerStyle={[
            styles.listContent,
            { paddingBottom: Math.max(insets.bottom, spacing.xl) },
          ]}
          showsVerticalScrollIndicator={false}
          refreshing={refreshing}
          onRefresh={() => void loadLibrary(true)}
          initialNumToRender={24}
          windowSize={7}
        />
      )}

      {selected.length > 0 ? (
        <View style={{ paddingBottom: Math.max(insets.bottom, spacing.sm) }}>
          <SelectedStrip
            assets={selected}
            onRemove={removeSelection}
            onClear={clearSelection}
            onNext={() => void createProject()}
            busy={saving}
          />
        </View>
      ) : null}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  list: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    gap: spacing.sm,
  },
  headerButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  headerPressed: {
    backgroundColor: colors.surfaceHigh,
  },
  headerTitle: {
    flex: 1,
    alignItems: 'center',
    gap: 1,
  },
  tabs: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.xs,
  },
  browseRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    marginHorizontal: spacing.lg,
    marginTop: spacing.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    minHeight: 54,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  browsePressed: {
    backgroundColor: colors.surfaceHigh,
    borderColor: colors.borderStrong,
  },
  browseIcon: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  browseText: {
    flex: 1,
    gap: 1,
  },
  browseTitle: {
    fontFamily: fontFamily.bodySemiBold,
  },
  hint: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
  },
  errorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginHorizontal: spacing.lg,
    marginTop: spacing.sm,
  },
  errorText: {
    flex: 1,
  },
  retry: {
    fontFamily: fontFamily.bodySemiBold,
  },
  listContent: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.xs,
    paddingBottom: spacing.xl,
    flexGrow: 1,
  },
  column: {
    gap: GAP,
    marginBottom: GAP,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing['2xl'],
  },
  centerText: {
    marginTop: spacing.md,
    textAlign: 'center',
  },
  lockIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  deniedTitle: {
    marginTop: spacing.lg,
    textAlign: 'center',
  },
  deniedBody: {
    marginTop: spacing.sm,
    textAlign: 'center',
    maxWidth: 300,
  },
  deniedButton: {
    marginTop: spacing.xl,
    alignSelf: 'stretch',
  },
  deniedSecondary: {
    marginTop: spacing.sm,
    alignSelf: 'stretch',
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing['3xl'],
    paddingHorizontal: spacing.xl,
    gap: spacing.sm,
  },
  emptyTitle: {
    fontFamily: fontFamily.bodySemiBold,
  },
  emptyBody: {
    textAlign: 'center',
    marginBottom: spacing.sm,
    maxWidth: 280,
  },
});
