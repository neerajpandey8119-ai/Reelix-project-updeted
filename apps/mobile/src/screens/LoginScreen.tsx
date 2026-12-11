import { useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { colors, fontFamily, spacing } from '@reelix/shared';

import { AppText } from '../components/AppText';
import { Button } from '../components/Button';
import { Divider } from '../components/Divider';
import { Logo } from '../components/Logo';
import { Tag } from '../components/Tag';
import { TextField } from '../components/TextField';
import { useSessionStore } from '../stores/sessionStore';
import type { RootStackParamList } from '../navigation/types';

type Props = NativeStackScreenProps<RootStackParamList, 'Login'>;

export function LoginScreen({ navigation }: Props) {
  const signIn = useSessionStore((state) => state.signIn);
  const continueAsGuest = useSessionStore((state) => state.continueAsGuest);
  const error = useSessionStore((state) => state.error);

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const goHome = () => navigation.reset({ index: 0, routes: [{ name: 'Home' }] });

  const submit = async () => {
    if (loading) return;
    setLoading(true);
    const ok = await signIn({ identifier, password });
    setLoading(false);
    if (ok) goHome();
  };

  const guest = () => {
    continueAsGuest();
    goHome();
  };

  const phaseOne = (feature: string) =>
    Alert.alert('Phase 1', `${feature} arrives with Firebase auth in the MVP phase.`);

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.flex}
      >
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <Logo size="sm" />

          <View style={styles.hero}>
            <AppText variant="h1">Welcome back</AppText>
            <AppText variant="body" color={colors.textMuted} style={styles.subtitle}>
              Pick up where you left off. Drafts stay on this device, even in guest mode.
            </AppText>
          </View>

          <View style={styles.form}>
            <TextField
              label="Email or mobile"
              icon="mail-outline"
              value={identifier}
              onChangeText={setIdentifier}
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="email-address"
              placeholder="you@example.com"
              textContentType="username"
            />
            <TextField
              label="Password"
              icon="lock-closed-outline"
              secureTextEntry
              value={password}
              onChangeText={setPassword}
              placeholder="At least 6 characters"
              textContentType="password"
            />

            <Pressable
              onPress={() =>
                Alert.alert('Phase 1', 'Password reset links arrive with Firebase auth.')
              }
              hitSlop={8}
              style={styles.forgot}
              accessibilityRole="button"
            >
              <AppText variant="bodySmall" color={colors.primary}>
                Forgot password?
              </AppText>
            </Pressable>

            {error ? (
              <AppText variant="bodySmall" color={colors.danger}>
                {error}
              </AppText>
            ) : null}

            <Button
              label="Continue"
              onPress={submit}
              loading={loading}
              disabled={!identifier.trim() || !password}
            />
            <Button label="Continue as guest" variant="ghost" onPress={guest} />
          </View>

          <View style={styles.social}>
            <Divider label="or continue with" />
            <View style={styles.socialRow}>
              <Button
                style={styles.socialButton}
                size="md"
                variant="secondary"
                label="Google"
                leftIcon={<Ionicons name="logo-google" size={16} color={colors.text} />}
                rightIcon={<Tag label="MVP" tone="neutral" />}
                onPress={() => phaseOne('Google sign-in')}
              />
              <Button
                style={styles.socialButton}
                size="md"
                variant="secondary"
                label="Phone OTP"
                leftIcon={<Ionicons name="call-outline" size={16} color={colors.text} />}
                rightIcon={<Tag label="MVP" tone="neutral" />}
                onPress={() => phaseOne('Phone OTP')}
              />
            </View>
          </View>

          <View style={styles.spacer} />

          <View style={styles.footer}>
            <AppText variant="bodySmall" color={colors.textMuted}>
              New to Reelix?{' '}
            </AppText>
            <Pressable
              onPress={() => navigation.navigate('SignUp')}
              hitSlop={8}
              accessibilityRole="button"
            >
              <AppText
                variant="bodySmall"
                style={{ fontFamily: fontFamily.bodySemiBold, color: colors.primary }}
              >
                Create account
              </AppText>
            </Pressable>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  flex: {
    flex: 1,
  },
  content: {
    flexGrow: 1,
    paddingHorizontal: spacing['2xl'],
    paddingTop: spacing.md,
    paddingBottom: spacing.lg,
  },
  hero: {
    marginTop: spacing['4xl'],
  },
  subtitle: {
    marginTop: spacing.sm,
  },
  form: {
    marginTop: spacing['3xl'] - 4,
    gap: spacing.lg,
  },
  forgot: {
    alignSelf: 'flex-end',
    marginTop: -spacing.xs,
  },
  social: {
    marginTop: spacing['3xl'] - 4,
    gap: spacing.lg,
  },
  socialRow: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  socialButton: {
    flex: 1,
  },
  spacer: {
    flex: 1,
    minHeight: spacing.xl,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: spacing['2xl'],
  },
});
