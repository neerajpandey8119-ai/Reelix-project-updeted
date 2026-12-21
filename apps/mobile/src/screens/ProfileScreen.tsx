import { useCallback } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import {
  colors,
  fontFamily,
  initials,
  spacing,
} from '@reelix/shared';

import { AppText } from '../components/AppText';
import { Button } from '../components/Button';
import { useSessionStore } from '../stores/sessionStore';
import type { RootStackParamList } from '../navigation/types';

type Props = NativeStackScreenProps<RootStackParamList, 'Profile'>;

export function ProfileScreen({ navigation }: Props) {
  const user = useSessionStore((state) => state.user);
  const signOut = useSessionStore((state) => state.signOut);

  const goToLogin = useCallback(() => {
    navigation.reset({ index: 0, routes: [{ name: 'Login' }] });
  }, [navigation]);

  const handleSignOut = useCallback(() => {
    Alert.alert('Sign out?', 'Drafts stay on this device.', [
      { text: 'Keep signed in', style: 'cancel' },
      {
        text: 'Sign out',
        style: 'destructive',
        onPress: () => {
          signOut();
          goToLogin();
        },
      },
    ]);
  }, [goToLogin, signOut]);

  const openSettings = useCallback(() => {
    navigation.navigate('Settings');
  }, [navigation]);

  if (!user) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.missing}>
          <Ionicons name="person-remove-outline" size={28} color={colors.textFaint} />
          <AppText variant="h3" style={styles.missingTitle}>
            Not signed in
          </AppText>
          <Button label="Back to Home" onPress={goToLogin} />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <Pressable
          onPress={() => {
            if (navigation.canGoBack()) {
              navigation.goBack();
              return;
            }
            navigation.reset({ index: 0, routes: [{ name: 'Home' }] });
          }}
          accessibilityRole="button"
          accessibilityLabel="Back to Home"
          hitSlop={8}
          style={({ pressed }) => [styles.headerButton, pressed && styles.pressed]}
        >
          <Ionicons name="chevron-back" size={22} color={colors.text} />
        </Pressable>

        <AppText variant="h3" style={styles.title}>
          Profile
        </AppText>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.card}>
          <View style={styles.avatarWrap}>
            <View
              style={[
                styles.avatar,
                { backgroundColor: user.isGuest ? colors.textFaint : colors.primary },
              ]}
            >
                <AppText variant="body" color={colors.white} style={styles.initial}>
                  {initials(user.name)}
                </AppText>
            </View>
            {user.isGuest ? (
              <AppText variant="caption" color={colors.pro} style={styles.guestBadge}>
                GUEST
              </AppText>
            ) : null}
          </View>

          <AppText variant="bodySmall" color={colors.text} style={styles.name}>
            {user.name}
          </AppText>
          <AppText
            variant="caption"
            color={colors.textFaint}
            style={styles.contact}
          >
            {user.email || user.phone || 'No contact info'}
          </AppText>

          <View style={styles.divider} />

          <View style={styles.metaRow}>
            <View style={styles.metaItem}>
              <AppText variant="caption" color={colors.textFaint} style={styles.metaLabel}>
                Plan
              </AppText>
              <AppText variant="bodySmall" color={colors.text} style={styles.metaValue}>
                Free
              </AppText>
            </View>
            <View style={styles.metaItem}>
              <AppText variant="caption" color={colors.textFaint} style={styles.metaLabel}>
                Billing
              </AppText>
              <AppText variant="bodySmall" color={colors.textFaint} style={styles.metaValue}>
                Mocked in demo
              </AppText>
            </View>
          </View>
        </View>

        <View style={styles.card}>
          <AppText variant="caption" color={colors.textMuted} style={styles.sectionLabel}>
            Account
          </AppText>

          <Pressable
            onPress={openSettings}
            accessibilityRole="button"
            accessibilityLabel="App settings"
            style={styles.row}
          >
            <AppText variant="bodySmall" color={colors.text}>App settings</AppText>
            <Ionicons name="chevron-forward" size={16} color={colors.textFaint} />
          </Pressable>

          <Pressable
            onPress={handleSignOut}
            accessibilityRole="button"
            accessibilityLabel="Sign out"
            style={styles.row}
          >
            <AppText variant="bodySmall" color={colors.danger}>Sign out</AppText>
            <Ionicons name="log-out" size={16} color={colors.danger} />
          </Pressable>
        </View>

        <View style={styles.card}>
          <AppText variant="caption" color={colors.textMuted} style={styles.sectionLabel}>
            App
          </AppText>

          <Pressable
            onPress={() => {
              if (navigation.canGoBack()) {
                navigation.goBack();
                return;
              }
              navigation.reset({ index: 0, routes: [{ name: 'Home' }] });
            }}
            accessibilityRole="button"
            accessibilityLabel="Back to Home"
            style={styles.row}
          >
            <AppText variant="bodySmall" color={colors.text}>Back to Home</AppText>
            <Ionicons name="home" size={16} color={colors.textFaint} />
          </Pressable>
        </View>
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
  missing: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing['2xl'],
  },
  missingTitle: {
    marginTop: spacing.sm,
  },
  title: {
    flex: 1,
    fontSize: 18,
    lineHeight: 24,
    fontFamily: fontFamily.heading,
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
  avatarWrap: {
    alignItems: 'center',
    marginBottom: 10,
  },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  initial: {
    fontSize: 20,
    lineHeight: 24,
    fontFamily: fontFamily.headingBold,
  },
  guestBadge: {
    marginTop: 4,
  },
  name: {
    fontSize: 17,
    lineHeight: 22,
    fontFamily: fontFamily.bodySemiBold,
    color: colors.text,
    textAlign: 'center',
  },
  contact: {
    textAlign: 'center',
    marginTop: 2,
  },
  divider: {
    height: 1,
    backgroundColor: colors.border,
    marginVertical: 12,
  },
  metaRow: {
    flexDirection: 'row',
    gap: 12,
  },
  metaItem: {
    flex: 1,
    gap: 2,
  },
  metaLabel: {
    fontSize: 11,
    lineHeight: 14,
  },
  metaValue: {
    fontSize: 13,
    lineHeight: 18,
    fontFamily: fontFamily.bodyMedium,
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
