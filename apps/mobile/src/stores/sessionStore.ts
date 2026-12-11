import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import {
  isValidEmail,
  isValidPassword,
  isValidPhoneIN,
  type User,
} from '@reelix/shared';

interface SignInInput {
  identifier: string;
  password: string;
}

interface SignUpInput {
  name: string;
  email: string;
  phone: string;
  password: string;
}

interface SessionState {
  user: User | null;
  hydrated: boolean;
  error: string | null;
  signIn: (input: SignInInput) => Promise<boolean>;
  signUp: (input: SignUpInput) => Promise<boolean>;
  continueAsGuest: () => void;
  signOut: () => void;
}

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

const uid = (prefix: string) =>
  `${prefix}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

const titleCase = (value: string) =>
  value.length > 0 ? value.charAt(0).toUpperCase() + value.slice(1) : 'Creator';

/**
 * Mock authentication for the demo build. Real auth (Firebase: email, Google,
 * +91 phone OTP) lands in Phase 1; the store surface is designed to stay the
 * same when it is swapped in.
 */
export const useSessionStore = create<SessionState>()(
  persist(
    (set) => ({
      user: null,
      hydrated: false,
      error: null,

      signIn: async ({ identifier, password }) => {
        set({ error: null });
        await wait(650);

        const value = identifier.trim();
        const isEmail = value.includes('@');

        if (isEmail && !isValidEmail(value)) {
          set({ error: 'Enter a valid email address.' });
          return false;
        }
        if (!isEmail && !isValidPhoneIN(value)) {
          set({ error: 'Enter a valid 10-digit mobile number.' });
          return false;
        }
        if (!isValidPassword(password)) {
          set({ error: 'Password must be at least 6 characters.' });
          return false;
        }

        set({
          user: {
            id: uid('usr'),
            name: isEmail ? titleCase(value.split('@')[0] ?? 'Creator') : 'Creator',
            email: isEmail ? value : '',
            phone: isEmail ? undefined : `+91${value.replace(/\D/g, '')}`,
            isGuest: false,
          },
        });
        return true;
      },

      signUp: async ({ name, email, phone, password }) => {
        set({ error: null });
        await wait(800);

        if (name.trim().length < 2) {
          set({ error: 'Enter your name.' });
          return false;
        }
        if (!isValidEmail(email)) {
          set({ error: 'Enter a valid email address.' });
          return false;
        }
        if (!isValidPhoneIN(phone)) {
          set({ error: 'Enter a valid 10-digit mobile number.' });
          return false;
        }
        if (!isValidPassword(password)) {
          set({ error: 'Password must be at least 6 characters.' });
          return false;
        }

        set({
          user: {
            id: uid('usr'),
            name: name.trim(),
            email: email.trim(),
            phone: `+91${phone.replace(/\D/g, '')}`,
            isGuest: false,
          },
        });
        return true;
      },

      continueAsGuest: () =>
        set({
          user: {
            id: uid('guest'),
            name: 'Guest',
            email: '',
            isGuest: true,
          },
          error: null,
        }),

      signOut: () => set({ user: null, error: null }),
    }),
    {
      name: 'reelix.session.v1',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({ user: state.user }),
      onRehydrateStorage: () => (_state, error) => {
        if (error) console.warn('[session] rehydrate failed', error);
        useSessionStore.setState({ hydrated: true });
      },
    },
  ),
);
