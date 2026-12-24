"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import {
  getServerStoreSnapshot,
  getStoreSnapshot,
  publishPoemToStore,
  reactInStore,
  setHandleInStore,
  subscribeStore,
  toggleSaveInStore,
} from "@/lib/client-store";
import type { AppStore, EmotionId, Poem, WhisperId } from "@/lib/types";

type AppContextValue = {
  ready: boolean;
  store: AppStore;
  poems: Poem[];
  savedIds: string[];
  muralUnlocked: boolean;
  handle: string;
  setHandle: (handle: string) => void;
  publishPoem: (input: {
    text: string;
    author: string;
    emotion: EmotionId;
    prompt?: string;
  }) => Poem;
  toggleSave: (id: string) => void;
  react: (id: string, whisper: WhisperId) => void;
  myWhispers: Record<string, WhisperId[]>;
};

const AppContext = createContext<AppContextValue | null>(null);

function subscribeReady() {
  return () => {};
}

export function AppProvider({ children }: { children: ReactNode }) {
  const store = useSyncExternalStore(
    subscribeStore,
    getStoreSnapshot,
    getServerStoreSnapshot,
  );
  const ready = useSyncExternalStore(
    subscribeReady,
    () => true,
    () => false,
  );

  const publishPoem = useCallback(
    (input: {
      text: string;
      author: string;
      emotion: EmotionId;
      prompt?: string;
    }) => publishPoemToStore(input),
    [],
  );

  const toggleSave = useCallback((id: string) => {
    toggleSaveInStore(id);
  }, []);

  const react = useCallback((id: string, whisper: WhisperId) => {
    reactInStore(id, whisper);
  }, []);

  const setHandle = useCallback((handle: string) => {
    setHandleInStore(handle);
  }, []);

  const value = useMemo<AppContextValue>(
    () => ({
      ready,
      store,
      poems: store.poems,
      savedIds: store.savedIds,
      muralUnlocked: store.muralUnlocked,
      handle: store.handle,
      setHandle,
      publishPoem,
      toggleSave,
      react,
      myWhispers: store.myWhispers,
    }),
    [ready, store, setHandle, publishPoem, toggleSave, react],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error("useApp precisa estar dentro de AppProvider");
  }
  return context;
}
