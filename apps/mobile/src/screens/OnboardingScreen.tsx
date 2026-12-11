import { useRef, useState } from 'react';
import {
  FlatList,
  Pressable,
  StyleSheet,
  View,
  useWindowDimensions,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { colors, spacing } from '@reelix/shared';

import { AppText } from '../components/AppText';
import { Button } from '../components/Button';
import { Logo } from '../components/Logo';
import {
  OnboardingVisual,
  type OnboardingVisualKind,
} from '../components/OnboardingVisual';
import { useAppStore } from '../stores/appStore';
import type { RootStackParamList } from '../navigation/types';

type Props = NativeStackScreenProps<RootStackParamList, 'Onboarding'>;

interface Slide {
  key: string;
  eyebrow: string;
  title: string;
  body: string;
  visual: OnboardingVisualKind;
}

const SLIDES: Slide[] = [
  {
    key: 'timeline',
    eyebrow: 'EDIT FAST',
    title: 'Cut, split and reorder in minutes',
    body: 'A real multi-track timeline built for thumbs — not a layer limit in sight.',
    visual: 'timeline',
  },
  {
    key: 'layers',
    eyebrow: 'NO LIMITS',
    title: 'Every track you need. None you don’t.',
    body: 'Stack video, text and audio freely. Proxy previews keep even 3 GB phones smooth.',
    visual: 'layers',
  },
  {
    key: 'ai',
    eyebrow: 'AI THAT HELPS',
    title: 'Captions and cleanups in one tap',
    body: 'Hindi, English and Hinglish captions, background removal and silence trimming.',
    visual: 'ai',
  },
];

export function OnboardingScreen({ navigation }: Props) {
  const { width } = useWindowDimensions();
  const listRef = useRef<FlatList<Slide>>(null);
  const [index, setIndex] = useState(0);
  const completeOnboarding = useAppStore((state) => state.completeOnboarding);
  const isLast = index === SLIDES.length - 1;

  const finish = () => {
    completeOnboarding();
    navigation.replace('Login');
  };

  const next = () => {
    if (isLast) {
      finish();
      return;
    }
    listRef.current?.scrollToOffset({ offset: (index + 1) * width, animated: true });
    setIndex(index + 1);
  };

  const onMomentumEnd = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const nextIndex = Math.round(event.nativeEvent.contentOffset.x / width);
    setIndex(Math.max(0, Math.min(SLIDES.length - 1, nextIndex)));
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <View style={styles.header}>
        <Logo size="sm" />
        <Pressable
          onPress={finish}
          hitSlop={10}
          accessibilityRole="button"
          accessibilityLabel="Skip onboarding"
        >
          <AppText variant="bodySmall" color={colors.textMuted}>
            Skip
          </AppText>
        </Pressable>
      </View>

      <FlatList
        ref={listRef}
        data={SLIDES}
        keyExtractor={(item) => item.key}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={onMomentumEnd}
        getItemLayout={(_, i) => ({ length: width, offset: width * i, index: i })}
        renderItem={({ item }) => (
          <View style={[styles.slide, { width }]}>
            <OnboardingVisual kind={item.visual} />
            <View style={styles.copy}>
              <AppText variant="label" color={colors.primary} style={styles.eyebrow}>
                {item.eyebrow}
              </AppText>
              <AppText variant="h1" style={styles.title}>
                {item.title}
              </AppText>
              <AppText variant="body" color={colors.textMuted} style={styles.body}>
                {item.body}
              </AppText>
            </View>
          </View>
        )}
      />

      <View style={styles.dots}>
        {SLIDES.map((slide, i) => (
          <View key={slide.key} style={[styles.dot, i === index && styles.dotActive]} />
        ))}
      </View>

      <View style={styles.footer}>
        <Button label={isLast ? 'Get started' : 'Next'} onPress={next} />
        <AppText variant="caption" color={colors.textFaint} style={styles.footNote}>
          You can change every preference later.
        </AppText>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.bg,
    paddingHorizontal: spacing['2xl'],
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: spacing.sm,
    paddingBottom: spacing.md,
  },
  slide: {
    paddingTop: spacing.sm,
  },
  copy: {
    marginTop: spacing['2xl'],
  },
  eyebrow: {
    letterSpacing: 1.6,
  },
  title: {
    marginTop: spacing.md,
  },
  body: {
    marginTop: spacing.md,
  },
  dots: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: spacing.md,
    marginBottom: spacing.lg,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 999,
    backgroundColor: colors.borderStrong,
  },
  dotActive: {
    width: 22,
    backgroundColor: colors.primary,
  },
  footer: {
    gap: spacing.md,
    paddingBottom: spacing.sm,
  },
  footNote: {
    textAlign: 'center',
  },
});
