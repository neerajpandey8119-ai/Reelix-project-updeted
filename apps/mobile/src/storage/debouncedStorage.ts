import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSaveStatusStore } from '../stores/saveStatusStore';

/**
 * Storage contract used by Zustand's persist middleware.
 *
 * Writes are debounced so rapid timeline edits produce one disk write after a
 * short pause instead of one per keystroke/gesture. `flush()` is called when the
 * app goes to the background so nothing is lost.
 *
 * This adapter is intentionally storage-agnostic: swap AsyncStorage for MMKV
 * when the project moves to a dev client (MMKV is not available in Expo Go)
 * without touching the stores.
 */
export interface PersistStorageAdapter {
  getItem: (name: string) => Promise<string | null>;
  setItem: (name: string, value: string) => void;
  removeItem: (name: string) => Promise<void>;
  flush: () => Promise<void>;
}

export function createDebouncedStorage(delayMs: number): PersistStorageAdapter {
  let timer: ReturnType<typeof setTimeout> | null = null;
  let pending: { name: string; value: string } | null = null;
  let queue: Promise<void> = Promise.resolve();

  const write = (): Promise<void> => {
    if (!pending) return queue;
    const item = pending;
    pending = null;

    queue = queue.then(async () => {
      try {
        await AsyncStorage.setItem(item.name, item.value);
        useSaveStatusStore.setState({ status: 'saved', lastSavedAt: Date.now() });
      } catch (error) {
        console.warn('[storage] write failed', error);
        useSaveStatusStore.setState({ status: 'error' });
      }
    });

    return queue;
  };

  return {
    getItem: (name) => AsyncStorage.getItem(name),
    setItem: (name, value) => {
      pending = { name, value };
      useSaveStatusStore.setState({ status: 'saving' });

      if (timer) clearTimeout(timer);
      timer = setTimeout(() => {
        timer = null;
        void write();
      }, delayMs);
    },
    removeItem: (name) => AsyncStorage.removeItem(name),
    flush: async () => {
      if (timer) {
        clearTimeout(timer);
        timer = null;
      }
      await write();
    },
  };
}
