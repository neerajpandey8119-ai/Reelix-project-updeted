import { useEffect, useRef, useState } from 'react';
import { Animated, StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { colors, spacing } from '@reelix/shared';

import { AppText } from '../components/AppText';
import { Logo } from '../components/Logo';
import { useAppStore } from '../stores/appStore';
import { useSessionStore } from '../stores/sessionStore';
import type { RootStackParamList } from '../navigation/types';

type Props = NativeStackScreenProps<RootStackParamList, 'Splash'>;

const MIN_SPLASH_MS = 1600;

export function SplashScreen({ navigation }: Props) {
  const progress = useRef(new Animated.Value(0)).current;
  const entrance = useRef(new Animated.Value(0)).current;
  const [minElapsed, setMinElapsed] = useState(false);

  useEffect(() => {
    Animated.parallel([
      Animated.timing(progress, {
        toValue: 1,
        duration: 1300,
        useNativeDriver: false,
      }),
      Animated.timing(entrance, {
        toValue: 1,
        duration: 600,
        useNativeDriver: true,
      }),
    ]).start();

    const timer = setTimeout(() => setMinElapsed(true), MIN_SPLASH_MS);
    return () => clearTimeout(timer);
  }, [entrance, progress]);

  useEffect(() => {
    if (!minElapsed) return;

    const user = useSessionStore.getState().user;
    const hasSeenOnboarding = useAppStore.getState().hasSeenOnboarding;
    const target: keyof RootStackParamList = user
      ? 'Home'
      : hasSeenOnboarding
        ? 'Login'
        : 'Onboarding';

    navigation.reset({ index: 0, routes: [{ name: target }] });
  }, [minElapsed, navigation]);

  const width = progress.interpolate({
    inputRange: [0, 1],
    outputRange: ['0%', '100%'],
  });

  const translateY = entrance.interpolate({
    inputRange: [0, 1],
    outputRange: [10, 0],
  });

  return (
    <View style={styles.root}>
      <LinearGradient
        colors={['#1B1138', colors.bg, colors.bg]}
        locations={[0, 0.55, 1]}
        style={StyleSheet.absoluteFill}
      />

      <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
        <View style={styles.center}>
          <Animated.View
            style={{
              opacity: entrance,
              transform: [{ translateY }],
              alignItems: 'center',
            }}
          >
            <Logo size="lg" showWordmark={false} />
            <AppText variant="display" style={styles.wordmark}>
              Reelix
            </AppText>
            <AppText variant="body" color={colors.textMuted} style={styles.tagline}>
              Cut. Caption. Share.
            </AppText>
          </Animated.View>
        </View>

        <View style={styles.bottom}>
          <View style={styles.track}>
            <Animated.View style={[styles.fill, { width }]} />
          </View>
          <View style={styles.metaRow}>
            <AppText variant="caption" color={colors.textFaint} style={styles.meta}>
              DEMO BUILD v0.1
            </AppText>
            <AppText variant="caption" color={colors.textFaint} style={styles.meta}>
              ANDROID FIRST
            </AppText>
          </View>
        </View>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  safe: {
    flex: 1,
    paddingHorizontal: spacing['3xl'],
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  wordmark: {
    marginTop: spacing.xl,
    letterSpacing: -1,
  },
  tagline: {
    marginTop: spacing.sm,
  },
  bottom: {
    paddingBottom: spacing['2xl'],
  },
  track: {
    height: 3,
    borderRadius: 999,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    overflow: 'hidden',
  },
  fill: {
    height: 3,
    borderRadius: 999,
    backgroundColor: colors.primary,
  },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: spacing.md,
  },
  meta: {
    letterSpacing: 1.2,
  },
});
