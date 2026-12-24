"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import {
  deletePoemInStore,
  getServerStoreSnapshot,
  getServerUserSnapshot,
  getStoreSnapshot,
  getUserSnapshot,
  hydrateRemoteStore,
  loginInStore,
  logoutInStore,
  publishPoemToStore,
  reactInStore,
  registerInStore,
  setHandleInStore,
  setVisibilityInStore,
  smileInStore,
  subscribeStore,
  toggleSaveInStore,
  updateProfileInStore,
} from "@/lib/client-store";
import { DEFAULT_PUBLIC_SETTINGS, fetchSiteSettings } from "@/lib/api";
import type { AppStore, EmotionId, Poem, PublicUser, SiteSettings, WhisperId } from "@/lib/types";

type AppContextValue = {
  ready: boolean;
  store: AppStore;
  poems: Poem[];
  publicPoems: Poem[];
  myPoems: Poem[];
  savedIds: string[];
  muralUnlocked: boolean;
  handle: string;
  user: PublicUser | null;
  settings: SiteSettings;
  setHandle: (handle: string) => void;
  publishPoem: (input: {
    text: string;
    author: string;
    emotion: EmotionId;
    prompt?: string;
    isPublic: boolean;
    isAnonymous: boolean;
  }) => Promise<{ poem?: Poem; error?: string; needsAuth?: boolean }>;
  toggleSave: (id: string) => void;
  react: (id: string, whisper: WhisperId) => void;
  smile: (id: string) => void;
  setVisibility: (id: string, isPublic: boolean) => Promise<{ ok?: boolean; error?: string }>;
  deletePoem: (id: string) => Promise<{ ok?: boolean; error?: string }>;
  register: typeof registerInStore;
  login: typeof loginInStore;
  logout: () => Promise<void>;
  updateProfile: typeof updateProfileInStore;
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
  const user = useSyncExternalStore(
    subscribeStore,
    getUserSnapshot,
    getServerUserSnapshot,
  );
  const ready = useSyncExternalStore(
    subscribeReady,
    () => true,
    () => false,
  );
  const [settings, setSettings] = useState<SiteSettings>(DEFAULT_PUBLIC_SETTINGS);

  useEffect(() => {
    void hydrateRemoteStore();
    void fetchSiteSettings()
      .then(setSettings)
      .catch(() => setSettings(DEFAULT_PUBLIC_SETTINGS));
  }, []);

  const publishPoem = useCallback(
    (input: {
      text: string;
      author: string;
      emotion: EmotionId;
      prompt?: string;
      isPublic: boolean;
      isAnonymous: boolean;
    }) => publishPoemToStore(input),
    [],
  );

  const toggleSave = useCallback((id: string) => {
    void toggleSaveInStore(id);
  }, []);

  const react = useCallback((id: string, whisper: WhisperId) => {
    void reactInStore(id, whisper);
  }, []);

  const smile = useCallback((id: string) => {
    void smileInStore(id);
  }, []);

  const setHandle = useCallback((handle: string) => {
    setHandleInStore(handle);
  }, []);

  const publicPoems = useMemo(
    () => store.poems.filter((poem) => poem.isPublic),
    [store.poems],
  );
  const myPoems = useMemo(
    () => store.poems.filter((poem) => poem.isMine),
    [store.poems],
  );

  const value = useMemo<AppContextValue>(
    () => ({
      ready,
      store,
      poems: store.poems,
      publicPoems,
      myPoems,
      savedIds: store.savedIds,
      muralUnlocked: store.muralUnlocked,
      handle: user?.handle ?? store.handle,
      user,
      settings,
      setHandle,
      publishPoem,
      toggleSave,
      react,
      smile,
      setVisibility: setVisibilityInStore,
      deletePoem: deletePoemInStore,
      register: registerInStore,
      login: loginInStore,
      logout: logoutInStore,
      updateProfile: updateProfileInStore,
      myWhispers: store.myWhispers,
    }),
    [
      ready,
      store,
      user,
      settings,
      publicPoems,
      myPoems,
      setHandle,
      publishPoem,
      toggleSave,
      react,
      smile,
    ],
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
