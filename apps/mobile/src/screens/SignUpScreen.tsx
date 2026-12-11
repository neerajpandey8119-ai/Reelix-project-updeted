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
import { colors, fontFamily, isValidEmail, isValidPassword, isValidPhoneIN, spacing } from '@reelix/shared';

import { AppText } from '../components/AppText';
import { Button } from '../components/Button';
import { Checkbox } from '../components/Checkbox';
import { Divider } from '../components/Divider';
import { TextField } from '../components/TextField';
import { useSessionStore } from '../stores/sessionStore';
import type { RootStackParamList } from '../navigation/types';

type Props = NativeStackScreenProps<RootStackParamList, 'SignUp'>;

export function SignUpScreen({ navigation }: Props) {
  const signUp = useSessionStore((state) => state.signUp);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [accepted, setAccepted] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const submit = async () => {
    if (loading) return;
    setError(null);

    if (name.trim().length < 2) {
      setError('Enter your name.');
      return;
    }
    if (!isValidEmail(email)) {
      setError('Enter a valid email address.');
      return;
    }
    if (!isValidPhoneIN(phone)) {
      setError('Enter a valid 10-digit mobile number.');
      return;
    }
    if (!isValidPassword(password)) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (!accepted) {
      setError('Please accept the Terms of Service to continue.');
      return;
    }

    setLoading(true);
    const ok = await signUp({ name, email, phone, password });
    setLoading(false);

    if (ok) {
      navigation.reset({ index: 0, routes: [{ name: 'Home' }] });
    } else {
      setError(useSessionStore.getState().error);
    }
  };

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
          <View style={styles.topBar}>
            <Pressable
              onPress={() => navigation.goBack()}
              style={styles.back}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel="Go back"
            >
              <Ionicons name="arrow-back" size={20} color={colors.text} />
            </Pressable>
            <AppText variant="caption" color={colors.textFaint} style={styles.topBarLabel}>
              MOCK AUTH · DEMO
            </AppText>
          </View>

          <View style={styles.hero}>
            <AppText variant="h1">Create your account</AppText>
            <AppText variant="body" color={colors.textMuted} style={styles.subtitle}>
              Sync projects and keep your edits safe across devices.
            </AppText>
          </View>

          <View style={styles.form}>
            <TextField
              label="Name"
              icon="person-outline"
              value={name}
              onChangeText={setName}
              placeholder="Your name"
              autoCapitalize="words"
              textContentType="name"
            />
            <TextField
              label="Email"
              icon="mail-outline"
              value={email}
              onChangeText={setEmail}
              placeholder="you@example.com"
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="email-address"
              textContentType="emailAddress"
            />
            <TextField
              label="Mobile (+91)"
              icon="call-outline"
              value={phone}
              onChangeText={(value) => setPhone(value.replace(/\D/g, '').slice(0, 10))}
              placeholder="98765 43210"
              keyboardType="number-pad"
              maxLength={10}
              textContentType="telephoneNumber"
            />
            <TextField
              label="Password"
              icon="lock-closed-outline"
              secureTextEntry
              value={password}
              onChangeText={setPassword}
              placeholder="At least 6 characters"
              textContentType="newPassword"
            />

            <Checkbox checked={accepted} onChange={setAccepted}>
              <AppText variant="bodySmall" color={colors.textMuted}>
                I agree to the{' '}
                <AppText variant="bodySmall" color={colors.primary}>
                  Terms of Service
                </AppText>{' '}
                and{' '}
                <AppText variant="bodySmall" color={colors.primary}>
                  Privacy Policy
                </AppText>
                .
              </AppText>
            </Checkbox>

            {error ? (
              <AppText variant="bodySmall" color={colors.danger}>
                {error}
              </AppText>
            ) : null}

            <Button label="Create account" onPress={submit} loading={loading} />
          </View>

          <View style={styles.social}>
            <Divider label="or sign up with" />
            <Button
              variant="secondary"
              label="Google"
              leftIcon={<Ionicons name="logo-google" size={16} color={colors.text} />}
              onPress={() =>
                Alert.alert('Phase 1', 'Google sign-up arrives with Firebase auth in the MVP phase.')
              }
            />
          </View>

          <View style={styles.footer}>
            <AppText variant="bodySmall" color={colors.textMuted}>
              Already have an account?{' '}
            </AppText>
            <Pressable onPress={() => navigation.goBack()} hitSlop={8} accessibilityRole="button">
              <AppText
                variant="bodySmall"
                style={{ fontFamily: fontFamily.bodySemiBold, color: colors.primary }}
              >
                Log in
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
    paddingTop: spacing.sm,
    paddingBottom: spacing['2xl'],
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  back: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  topBarLabel: {
    letterSpacing: 1.2,
  },
  hero: {
    marginTop: spacing['3xl'] - 4,
  },
  subtitle: {
    marginTop: spacing.sm,
  },
  form: {
    marginTop: spacing['3xl'] - 4,
    gap: spacing.lg,
  },
  social: {
    marginTop: spacing['3xl'] - 4,
    gap: spacing.lg,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: spacing['3xl'],
  },
});
