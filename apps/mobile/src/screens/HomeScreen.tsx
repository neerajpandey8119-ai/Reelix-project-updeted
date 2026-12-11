import { useEffect, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import {
  colors,
  fontFamily,
  formatDuration,
  formatRelativeTime,
  spacing,
} from '@reelix/shared';

import { AppText } from '../components/AppText';
import { Logo } from '../components/Logo';
import { Tag } from '../components/Tag';
import { useDraftStore } from '../stores/draftStore';
import { useSaveStatusStore } from '../stores/saveStatusStore';
import { useSessionStore } from '../stores/sessionStore';
import type { RootStackParamList } from '../navigation/types';

type Props = NativeStackScreenProps<RootStackParamList, 'Home'>;

const CHECKLIST = [
  'Monorepo + shared design tokens',
  'Splash → onboarding → auth flow',
  'Mock sign-in and guest mode',
  'Debounced autosave with save status',
];

export function HomeScreen({ navigation }: Props) {
  const user = useSessionStore((state) => state.user);
  const signOut = useSessionStore((state) => state.signOut);
  const drafts = useDraftStore((state) => state.drafts);
  const simulateEdit = useDraftStore((state) => state.simulateEdit);
  const saveStatus = useSaveStatusStore((state) => state.status);
  const lastSavedAt = useSaveStatusStore((state) => state.lastSavedAt);

  // Keep "x min ago" labels fresh without re-rendering on every frame.
  const [, setTick] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => setTick((value) => value + 1), 10_000);
    return () => clearInterval(timer);
  }, []);

  if (!user) return null;

  const now = Date.now();
  const sortedDrafts = [...drafts].sort((a, b) => b.updatedAt - a.updatedAt);

  const logout = () => {
    Alert.alert(
      user.isGuest ? 'Leave guest mode?' : 'Sign out?',
      'Your drafts stay on this device and will be here when you return.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: user.isGuest ? 'Leave' : 'Sign out',
          style: 'destructive',
          onPress: () => {
            signOut();
            navigation.reset({ index: 0, routes: [{ name: 'Login' }] });
          },
        },
      ],
    );
  };

  const saveLabel =
    saveStatus === 'saving'
      ? 'Saving changes…'
      : saveStatus === 'saved' && lastSavedAt
        ? `Saved ${formatRelativeTime(lastSavedAt, now)}`
        : saveStatus === 'error'
          ? 'Save failed — retry with your next edit'
          : 'Auto-save is armed';

  const saveColor =
    saveStatus === 'saving'
      ? colors.pro
      : saveStatus === 'error'
        ? colors.danger
        : colors.success;

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <Logo size="sm" />
          <View style={styles.headerRight}>
            <Tag
              label={user.isGuest ? 'Guest' : 'Free plan'}
              tone={user.isGuest ? 'pro' : 'neutral'}
            />
            <Pressable
              onPress={logout}
              style={styles.iconButton}
              accessibilityRole="button"
              accessibilityLabel={user.isGuest ? 'Leave guest mode' : 'Sign out'}
            >
              <Ionicons name="log-out-outline" size={18} color={colors.textMuted} />
            </Pressable>
          </View>
        </View>

        <View style={styles.hero}>
          <AppText variant="h1">Hi {user.name.split(' ')[0]}</AppText>
          <AppText variant="body" color={colors.textMuted} style={styles.heroSub}>
            {user.isGuest
              ? 'You are editing as a guest. Sign in later to sync projects across devices.'
              : 'Your workspace is ready. Step 1 replaces this placeholder with the real Home hub.'}
          </AppText>
        </View>

        <View style={styles.card}>
          <Tag label="Step 0 · complete" tone="success" />
          <AppText variant="h2" style={styles.cardTitle}>
            The shell is running
          </AppText>
          <View style={styles.checklist}>
            {CHECKLIST.map((item) => (
              <View key={item} style={styles.checkRow}>
                <Ionicons name="checkmark-circle" size={18} color={colors.success} />
                <AppText
                  variant="bodySmall"
                  color={colors.textMuted}
                  style={styles.checkLabel}
                >
                  {item}
                </AppText>
              </View>
            ))}
          </View>
        </View>

        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <AppText variant="h3">Drafts</AppText>
            <Tag label="Tap to edit" tone="neutral" />
          </View>
          <AppText variant="bodySmall" color={colors.textFaint} style={styles.sectionHint}>
            Tapping a draft simulates an edit. Changes are written automatically after a
            short pause — close the app and reopen to confirm.
          </AppText>

          <View style={styles.drafts}>
            {sortedDrafts.map((draft) => (
              <Pressable
                key={draft.id}
                onPress={() => simulateEdit(draft.id)}
                accessibilityRole="button"
                accessibilityLabel={`Simulate an edit on ${draft.title}`}
                style={({ pressed }) => [styles.draftCard, pressed && styles.draftCardPressed]}
              >
                <View style={styles.thumb}>
                  <Ionicons name="film-outline" size={20} color={colors.textFaint} />
                </View>
                <View style={styles.draftMeta}>
                  <AppText
                    variant="body"
                    numberOfLines={1}
                    style={styles.draftTitle}
                  >
                    {draft.title}
                  </AppText>
                  <AppText variant="caption" color={colors.textFaint} style={styles.draftSub}>
                    {formatDuration(draft.durationMs)} · {draft.aspectRatio} ·{' '}
                    {formatRelativeTime(draft.updatedAt, now)}
                  </AppText>
                </View>
                <Ionicons name="flash-outline" size={17} color={colors.pro} />
              </Pressable>
            ))}
          </View>

          <View style={styles.saveRow}>
            <View style={[styles.dot, { backgroundColor: saveColor }]} />
            <AppText variant="caption" color={colors.textMuted}>
              {saveLabel}
            </AppText>
          </View>
        </View>

        <View style={styles.nextCard}>
          <Tag label="Next · Step 1" tone="primary" />
          <AppText variant="h3" style={styles.nextTitle}>
            Home + media picker
          </AppText>
          <AppText variant="bodySmall" color={colors.textMuted} style={styles.nextBody}>
            New project button, quick tools, ordered multi-select from the gallery, and
            SD card / USB browsing.
          </AppText>
        </View>

        <AppText variant="caption" color={colors.textFaint} style={styles.footer}>
          Reelix demo shell · v0.1.0 · mock sessions only
        </AppText>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  content: {
    paddingHorizontal: spacing['2xl'],
    paddingTop: spacing.sm,
    paddingBottom: spacing['4xl'],
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm + 2,
  },
  iconButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  hero: {
    marginTop: spacing['3xl'],
  },
  heroSub: {
    marginTop: spacing.sm,
  },
  card: {
    marginTop: spacing['2xl'],
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: spacing.lg + 4,
    padding: spacing.xl,
  },
  cardTitle: {
    marginTop: spacing.md,
  },
  checklist: {
    marginTop: spacing.lg,
    gap: spacing.sm + 2,
  },
  checkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm + 2,
  },
  checkLabel: {
    flex: 1,
  },
  section: {
    marginTop: spacing['3xl'],
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionHint: {
    marginTop: 6,
  },
  drafts: {
    marginTop: spacing.md + 2,
    gap: spacing.sm + 2,
  },
  draftCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: spacing.md + 2,
    padding: spacing.md,
  },
  draftCardPressed: {
    borderColor: colors.primary,
    backgroundColor: colors.surfaceHigh,
  },
  thumb: {
    width: 48,
    height: 48,
    borderRadius: spacing.sm + 2,
    backgroundColor: colors.surfaceHigher,
    alignItems: 'center',
    justifyContent: 'center',
  },
  draftMeta: {
    flex: 1,
  },
  draftTitle: {
    fontFamily: fontFamily.bodySemiBold,
  },
  draftSub: {
    marginTop: 3,
  },
  saveRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginTop: spacing.md + 2,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  nextCard: {
    marginTop: spacing['3xl'],
    borderRadius: spacing.lg + 4,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.bgElevated,
    padding: spacing.xl,
  },
  nextTitle: {
    marginTop: spacing.md,
  },
  nextBody: {
    marginTop: 6,
  },
  footer: {
    marginTop: spacing['3xl'],
    textAlign: 'center',
    letterSpacing: 0.4,
  },
});
