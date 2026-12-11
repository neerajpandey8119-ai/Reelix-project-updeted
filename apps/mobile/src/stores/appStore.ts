import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

interface AppState {
  hasSeenOnboarding: boolean;
  hydrated: boolean;
  completeOnboarding: () => void;
}

export const useAppStore = create<AppState>()(
  persist(
    (set) => ({
      hasSeenOnboarding: false,
      hydrated: false,
      completeOnboarding: () => set({ hasSeenOnboarding: true }),
    }),
    {
      name: 'reelix.app.v1',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({ hasSeenOnboarding: state.hasSeenOnboarding }),
      onRehydrateStorage: () => (_state, error) => {
        if (error) console.warn('[app] rehydrate failed', error);
        useAppStore.setState({ hydrated: true });
      },
    },
  ),
);
