import { useCallback } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import Constants from 'expo-constants';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import {
  colors,
  fontFamily,
  FRAME_RATE_LABELS,
  QUALITY_LABELS,
  RESOLUTION_LABELS,
  spacing,
  type ExportFrameRate,
  type ExportQuality,
} from '@reelix/shared';

import { AppText } from '../components/AppText';
import { Button } from '../components/Button';
import { useExportSettingsStore } from '../stores/exportSettingsStore';
import { useSessionStore } from '../stores/sessionStore';
import type { RootStackParamList } from '../navigation/types';

type Props = NativeStackScreenProps<RootStackParamList, 'Settings'>;

const APP_VERSION = (Constants.expoConfig?.version as string | undefined) ?? '0.1.0';

function SettingsRow({
  label,
  value,
  onPress,
}: {
  label: string;
  value: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
    >
      <AppText variant="bodySmall" color={colors.text} style={styles.label}>
        {label}
      </AppText>
      <AppText variant="caption" color={colors.textFaint}>{value}</AppText>
      <Ionicons name="chevron-forward" size={16} color={colors.textFaint} />
    </Pressable>
  );
}

export function SettingsScreen({ navigation }: Props) {
  const settings = useExportSettingsStore((state) => state.settings);
  const updateSettings = useExportSettingsStore((state) => state.updateSettings);
  const user = useSessionStore((state) => state.user);
  const signOut = useSessionStore((state) => state.signOut);

  const setResolution = useCallback(
    (value: '720p' | '1080p' | '4K') =>
      updateSettings({ resolution: value }),
    [updateSettings],
  );
  const setFrameRate = useCallback(
    (value: ExportFrameRate) => updateSettings({ frameRate: value }),
    [updateSettings],
  );
  const setQuality = useCallback(
    (value: ExportQuality) => updateSettings({ quality: value }),
    [updateSettings],
  );

  const handleSignOut = useCallback(() => {
    Alert.alert('Sign out?', 'Drafts stay on this device.', [
      { text: 'Keep signed in', style: 'cancel' },
      {
        text: 'Sign out',
        style: 'destructive',
        onPress: () => {
          signOut();
          navigation.reset({ index: 0, routes: [{ name: 'Login' }] });
        },
      },
    ]);
  }, [navigation, signOut]);

  const showAlert = useCallback((title: string, body: string) => {
    Alert.alert(title, body, [{ text: 'OK', style: 'cancel' }]);
  }, []);

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <Pressable
          onPress={() => navigation.goBack()}
          accessibilityRole="button"
          accessibilityLabel="Back"
          hitSlop={8}
          style={({ pressed }) => [styles.headerButton, pressed && styles.pressed]}
        >
          <Ionicons name="chevron-back" size={22} color={colors.text} />
        </Pressable>

        <AppText variant="h3" style={styles.title}>
          Settings
        </AppText>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.card}>
          <AppText variant="caption" color={colors.textMuted} style={styles.sectionLabel}>
            Export defaults
          </AppText>

          <SettingsRow
            label="Resolution"
            value={RESOLUTION_LABELS[settings.resolution]}
            onPress={() => {
              // Inline picker: cycle through options.
              const order: Array<'720p' | '1080p' | '4K'> = [
                '720p',
                '1080p',
                '4K',
              ];
              setResolution(order[(order.indexOf(settings.resolution) + 1) % order.length]);
            }}
          />

          <SettingsRow
            label="Frame rate"
            value={FRAME_RATE_LABELS[settings.frameRate]}
            onPress={() => {
              const order: ExportFrameRate[] = [24, 30, 60];
              setFrameRate(order[(order.indexOf(settings.frameRate) + 1) % order.length]);
            }}
          />

          <SettingsRow
            label="Quality"
            value={QUALITY_LABELS[settings.quality]}
            onPress={() => {
              const order: ExportQuality[] = ['draft', 'standard', 'high'];
              setQuality(order[(order.indexOf(settings.quality) + 1) % order.length]);
            }}
          />
        </View>

        <View style={styles.card}>
          <AppText variant="caption" color={colors.textMuted} style={styles.sectionLabel}>
            App
          </AppText>

          <SettingsRow
            label="Version"
            value={APP_VERSION}
            onPress={() => showAlert('Reelix', `Version ${APP_VERSION}`)}
          />

          <SettingsRow
            label="Terms of service"
            value="Mocked in demo"
            onPress={() => showAlert('Terms of service', 'Billing and terms are mocked until Phase 1.')}
          />

          <SettingsRow
            label="Privacy policy"
            value="Mocked in demo"
            onPress={() => showAlert('Privacy policy', 'Media stays on-device by default in the demo build.')}
          />

          <SettingsRow
            label="About"
            value="React Native video editor"
            onPress={() =>
              showAlert(
                'About Reelix',
                'A React Native mobile video editor with native 1080p export.\nPhase 0 demo build.',
              )
            }
          />
        </View>

        {user ? (
          <View style={styles.card}>
            <AppText variant="caption" color={colors.textMuted} style={styles.sectionLabel}>
              Account
            </AppText>
            <Pressable
              onPress={handleSignOut}
              accessibilityRole="button"
              accessibilityLabel="Sign out"
              style={[styles.row, { borderBottomWidth: 0 }]}
            >
              <AppText variant="bodySmall" color={colors.danger}>Sign out</AppText>
              <Ionicons name="log-out" size={16} color={colors.danger} />
            </Pressable>
          </View>
        ) : null}
      </ScrollView>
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
    paddingHorizontal: 16,
    paddingVertical: 10,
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
  title: {
    flex: 1,
    fontSize: 18,
    lineHeight: 24,
    fontFamily: fontFamily.heading,
    color: colors.text,
  },
  label: {
    fontSize: 13,
    lineHeight: 18,
    color: colors.text,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingBottom: 24,
    gap: 12,
  },
  card: {
    borderRadius: 14,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 16,
  },
  sectionLabel: {
    fontSize: 11,
    lineHeight: 14,
    fontFamily: fontFamily.bodySemiBold,
    color: colors.textMuted,
    marginBottom: 6,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
});
