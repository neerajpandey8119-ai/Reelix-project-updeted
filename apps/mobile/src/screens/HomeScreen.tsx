import { useEffect, useMemo, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import {
  colors,
  fontFamily,
  formatDuration,
  formatRelativeTime,
  radii,
  spacing,
} from '@reelix/shared';

import { AppText } from '../components/AppText';
import { Avatar } from '../components/Avatar';
import { BottomNav, type NavKey } from '../components/BottomNav';
import { DraftCard } from '../components/DraftCard';
import { Logo } from '../components/Logo';
import { QuickToolCard } from '../components/QuickToolCard';
import { SectionHeader } from '../components/SectionHeader';
import { TemplateCard, type TemplateSummary } from '../components/TemplateCard';
import { TEMPLATES } from '../data/templates';
import { sortDrafts, useDraftStore } from '../stores/draftStore';
import { useSaveStatusStore } from '../stores/saveStatusStore';
import { useSessionStore } from '../stores/sessionStore';
import type { RootStackParamList } from '../navigation/types';

type Props = NativeStackScreenProps<RootStackParamList, 'Home'>;

const QUICK_TOOLS = [
  { key: 'captions', label: 'AI captions', icon: 'sparkles-outline', tone: 'primary' },
  { key: 'removebg', label: 'Remove BG', icon: 'cut-outline', tone: 'pro' },
  { key: 'trim', label: 'Trim clip', icon: 'cut-outline', tone: 'success' },
  { key: 'slideshow', label: 'Slideshow', icon: 'images-outline', tone: 'neutral' },
] as const;

export function HomeScreen({ navigation, route }: Props) {
  const user = useSessionStore((state) => state.user);
  const drafts = useDraftStore((state) => state.drafts);
  const deleteDraft = useDraftStore((state) => state.deleteDraft);
  const saveStatus = useSaveStatusStore((state) => state.status);
  const lastSavedAt = useSaveStatusStore((state) => state.lastSavedAt);
  const createdDraftId = route.params?.createdDraftId;

  // Keep "x min ago" labels fresh without re-rendering on every frame.
  const [, setTick] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => setTick((value) => value + 1), 20_000);
    return () => clearInterval(timer);
  }, []);

  const now = Date.now();
  const sortedDrafts = useMemo(() => sortDrafts(drafts).slice(0, 4), [drafts]);
  const createdDraft = createdDraftId
    ? drafts.find((draft) => draft.id === createdDraftId)
    : undefined;

  // Let the confirmation banner disappear on its own.
  useEffect(() => {
    if (!createdDraftId) return;
    const timer = setTimeout(() => {
      navigation.setParams({ createdDraftId: undefined });
    }, 8_000);
    return () => clearTimeout(timer);
  }, [createdDraftId, navigation]);

  if (!user) return null;

  const hour = new Date(now).getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
  const firstName = user.name.split(' ')[0] || 'Creator';

  const openPicker = () => navigation.navigate('MediaPicker');

  const comingSoon = (feature: string) =>
    Alert.alert(feature, 'This tool is part of the Phase 0 UI. Editing lands in Step 2.');

  const openDraft = (id: string) => {
    const draft = drafts.find((item) => item.id === id);
    if (!draft) return;
    Alert.alert(
      draft.title,
      `${formatDuration(draft.durationMs)} · ${draft.timeline.clips.length} clips on the timeline.\n\nThe editor workspace arrives in Step 2.`,
      [
        { text: 'Close', style: 'cancel' },
        { text: 'New project', onPress: openPicker },
      ],
    );
  };

  const openDraftMenu = (id: string) => {
    const draft = drafts.find((item) => item.id === id);
    if (!draft) return;
    Alert.alert(draft.title, `Last edited ${formatRelativeTime(draft.updatedAt, now)}`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete draft',
        style: 'destructive',
        onPress: () =>
          Alert.alert('Delete draft?', 'This cannot be undone.', [
            { text: 'Keep', style: 'cancel' },
            { text: 'Delete', style: 'destructive', onPress: () => deleteDraft(draft.id) },
          ]),
      },
    ]);
  };

  const openAllDrafts = () => {
    if (drafts.length === 0) return openPicker();

    const list = sortDrafts(drafts)
      .slice(0, 8)
      .map((draft) => `• ${draft.title} · ${formatDuration(draft.durationMs)}`)
      .join('\n');
    const overflow = drafts.length > 8 ? `\n\n+${drafts.length - 8} more` : '';

    Alert.alert('All drafts', `${list}${overflow}`, [{ text: 'Close', style: 'cancel' }]);
  };

  const onNav = (key: NavKey) => {
    if (key === 'home') return;
    if (key === 'projects') return openAllDrafts();
    if (key === 'templates') return comingSoon('Templates');
    comingSoon('Profile');
  };

  const useTemplate = (template: TemplateSummary) => {
    if (template.pro) {
      Alert.alert('Pro template', 'Upgrade to use premium templates. Billing is mocked in the demo.');
      return;
    }
    openPicker();
  };

  const saveLabel =
    saveStatus === 'saving'
      ? 'Saving changes…'
      : saveStatus === 'saved' && lastSavedAt
        ? `All changes saved ${formatRelativeTime(lastSavedAt, now)}`
        : saveStatus === 'error'
          ? 'Save failed — retry with your next edit'
          : 'Auto-save is on';

  const saveColor =
    saveStatus === 'saving'
      ? colors.pro
      : saveStatus === 'error'
        ? colors.danger
        : colors.success;

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <Logo size="sm" />
          <Pressable
            onPress={() => comingSoon('Profile')}
            accessibilityRole="button"
            accessibilityLabel="Open profile"
            style={({ pressed }) => [pressed && styles.pressed]}
          >
            <Avatar name={user.name} />
          </Pressable>
        </View>

        <View style={styles.greeting}>
          <AppText variant="h1">
            {greeting}, {firstName}
          </AppText>
          <AppText variant="body" color={colors.textMuted} style={styles.greetingSub}>
            {user.isGuest
              ? 'Guest mode · your drafts stay on this device.'
              : 'Pick up a draft or start something new.'}
          </AppText>
        </View>

        {createdDraft ? (
          <View style={styles.createdBanner}>
            <View style={styles.createdIcon}>
              <Ionicons name="checkmark" size={16} color={colors.success} />
            </View>
            <View style={styles.createdMeta}>
              <AppText variant="bodySmall" color={colors.text} style={styles.createdTitle}>
                Draft created
              </AppText>
              <AppText variant="caption" color={colors.textMuted} numberOfLines={1}>
                {createdDraft.title} · {formatDuration(createdDraft.durationMs)} ·{' '}
                {createdDraft.timeline.clips.length}{' '}
                {createdDraft.timeline.clips.length === 1 ? 'clip' : 'clips'}
              </AppText>
            </View>
            <Pressable
              onPress={() => navigation.setParams({ createdDraftId: undefined })}
              accessibilityRole="button"
              accessibilityLabel="Dismiss notification"
              hitSlop={8}
            >
              <Ionicons name="close" size={16} color={colors.textMuted} />
            </Pressable>
          </View>
        ) : null}

        <Pressable
          onPress={openPicker}
          accessibilityRole="button"
          accessibilityLabel="New project"
          style={({ pressed }) => [styles.heroPressable, pressed && styles.heroPressed]}
        >
          <LinearGradient
            colors={['#6A45FF', '#4B2AD6']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.hero}
          >
            <View style={styles.heroGlow} />
            <View style={styles.heroGlowSmall} />

            <View style={styles.heroRow}>
              <View style={styles.heroIcon}>
                <Ionicons name="add" size={26} color={colors.white} />
              </View>
              <View style={styles.heroText}>
                <AppText variant="h2" color={colors.white}>
                  New project
                </AppText>
                <AppText variant="bodySmall" color="rgba(255, 255, 255, 0.78)">
                  Import videos and photos from your gallery
                </AppText>
              </View>
              <View style={styles.heroChevron}>
                <Ionicons name="arrow-forward" size={18} color={colors.white} />
              </View>
            </View>
          </LinearGradient>
        </Pressable>

        <View style={styles.section}>
          <SectionHeader title="Quick tools" />
          <View style={styles.tools}>
            {QUICK_TOOLS.map((tool) => (
              <QuickToolCard
                key={tool.key}
                label={tool.label}
                icon={tool.icon}
                tone={tool.tone}
                onPress={() => comingSoon(tool.label)}
              />
            ))}
          </View>
        </View>

        <View style={styles.section}>
          <SectionHeader
            title="Recent drafts"
            action={drafts.length > 0 ? 'See all' : undefined}
            onAction={() => onNav('projects')}
          />

          {sortedDrafts.length > 0 ? (
            <View style={styles.drafts}>
              {sortedDrafts.map((draft) => (
                <DraftCard
                  key={draft.id}
                  draft={draft}
                  onPress={() => openDraft(draft.id)}
                  onMore={() => openDraftMenu(draft.id)}
                />
              ))}
            </View>
          ) : (
            <View style={styles.emptyDrafts}>
              <View style={styles.emptyIcon}>
                <Ionicons name="film-outline" size={22} color={colors.primary} />
              </View>
              <AppText variant="body" style={styles.emptyTitle}>
                No drafts yet
              </AppText>
              <AppText variant="bodySmall" color={colors.textMuted} style={styles.emptyBody}>
                Your projects appear here and auto-save as you edit.
              </AppText>
              <Pressable
                onPress={openPicker}
                accessibilityRole="button"
                accessibilityLabel="Start a project"
                style={({ pressed }) => [styles.emptyCta, pressed && styles.pressed]}
              >
                <Ionicons name="add" size={16} color={colors.primary} />
                <AppText variant="bodySmall" color={colors.primary} style={styles.emptyCtaText}>
                  Start a project
                </AppText>
              </Pressable>
            </View>
          )}

          <View style={styles.saveRow}>
            <View style={[styles.dot, { backgroundColor: saveColor }]} />
            <AppText variant="caption" color={colors.textFaint}>
              {saveLabel}
            </AppText>
          </View>
        </View>

        <View style={styles.section}>
          <SectionHeader
            title="Trending templates"
            action="See all"
            onAction={() => onNav('templates')}
          />
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.templateRail}
          >
            {TEMPLATES.map((template) => (
              <TemplateCard
                key={template.id}
                template={template}
                onPress={() => useTemplate(template)}
              />
            ))}
          </ScrollView>
        </View>

        <AppText variant="caption" color={colors.textFaint} style={styles.footer}>
          Reelix demo · Phase 0 · autosave enabled
        </AppText>
      </ScrollView>

      <BottomNav active="home" onPress={onNav} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  scroll: {
    flex: 1,
  },
  content: {
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.sm,
    paddingBottom: spacing['3xl'],
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  pressed: {
    opacity: 0.75,
  },
  greeting: {
    marginTop: spacing.xl,
  },
  greetingSub: {
    marginTop: 6,
  },
  createdBanner: {
    marginTop: spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm + 2,
    backgroundColor: colors.successSoft,
    borderWidth: 1,
    borderColor: 'rgba(56, 217, 150, 0.32)',
    borderRadius: radii.md,
    padding: spacing.md,
  },
  createdIcon: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: 'rgba(56, 217, 150, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  createdMeta: {
    flex: 1,
    gap: 1,
  },
  createdTitle: {
    fontFamily: fontFamily.bodySemiBold,
  },
  heroPressable: {
    marginTop: spacing.xl,
    borderRadius: radii.lg,
  },
  heroPressed: {
    opacity: 0.9,
  },
  hero: {
    borderRadius: radii.lg,
    padding: spacing.xl,
    overflow: 'hidden',
  },
  heroGlow: {
    position: 'absolute',
    width: 170,
    height: 170,
    borderRadius: 85,
    backgroundColor: 'rgba(255, 255, 255, 0.09)',
    top: -70,
    right: -40,
  },
  heroGlowSmall: {
    position: 'absolute',
    width: 90,
    height: 90,
    borderRadius: 45,
    backgroundColor: 'rgba(255, 255, 255, 0.07)',
    bottom: -46,
    right: 54,
  },
  heroRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  heroIcon: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: 'rgba(255, 255, 255, 0.18)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.28)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroText: {
    flex: 1,
    gap: 3,
  },
  heroChevron: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: 'rgba(255, 255, 255, 0.16)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  section: {
    marginTop: spacing['2xl'],
  },
  tools: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.md,
  },
  drafts: {
    marginTop: spacing.md,
    gap: spacing.sm,
  },
  emptyDrafts: {
    marginTop: spacing.md,
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.md,
    paddingVertical: spacing.xl,
    paddingHorizontal: spacing.lg,
  },
  emptyIcon: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyTitle: {
    marginTop: spacing.md,
    fontFamily: fontFamily.bodySemiBold,
  },
  emptyBody: {
    marginTop: 4,
    textAlign: 'center',
  },
  emptyCta: {
    marginTop: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    minHeight: 44,
    paddingHorizontal: spacing.lg,
    justifyContent: 'center',
  },
  emptyCtaText: {
    fontFamily: fontFamily.bodySemiBold,
  },
  saveRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginTop: spacing.md,
  },
  dot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  templateRail: {
    gap: spacing.md,
    paddingTop: spacing.md,
    paddingBottom: 2,
    paddingRight: spacing.xl,
  },
  footer: {
    marginTop: spacing['2xl'],
    textAlign: 'center',
    letterSpacing: 0.4,
  },
});
