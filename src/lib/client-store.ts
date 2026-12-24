import {
  createVerse,
  deleteVerse,
  fetchMe,
  fetchVerses,
  loginAccount,
  logoutAccount,
  patchVerse,
  reactToVerse,
  registerAccount,
  updateProfile,
} from "@/lib/api";
import {
  createInitialStore,
  createPoem,
  loadStore,
  saveStore,
  toggleSmile,
  toggleWhisper,
} from "@/lib/storage";
import type {
  AppStore,
  EmotionId,
  Poem,
  PublicUser,
  ReactionKind,
  WhisperId,
} from "@/lib/types";

type Listener = () => void;

const listeners = new Set<Listener>();
const serverStore = createInitialStore();
let clientStore: AppStore | null = null;
let currentUser: PublicUser | null = null;
let hydrated = false;
let hydratePromise: Promise<void> | null = null;

function emit() {
  listeners.forEach((listener) => listener());
}

function ensureClientStore() {
  if (!clientStore) {
    clientStore = loadStore();
  }
  return clientStore;
}

export function subscribeStore(listener: Listener) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getStoreSnapshot() {
  return ensureClientStore();
}

export function getServerStoreSnapshot() {
  return serverStore;
}

export function getUserSnapshot() {
  return currentUser;
}

export function getServerUserSnapshot() {
  return null;
}

function commit(next: AppStore) {
  clientStore = next;
  if (next.source === "local") {
    saveStore(next);
  }
  emit();
}

function replacePoem(poem: Poem) {
  const current = ensureClientStore();
  commit({
    ...current,
    poems: current.poems.map((item) => (item.id === poem.id ? poem : item)),
    savedIds: poem.myReactions.includes("saved")
      ? Array.from(new Set([...current.savedIds, poem.id]))
      : current.savedIds.filter((id) => id !== poem.id),
  });
}

export async function hydrateRemoteStore() {
  if (hydratePromise) return hydratePromise;
  hydratePromise = (async () => {
    try {
      const me = await fetchMe();
      if (me.fallback) {
        currentUser = null;
        hydrated = true;
        emit();
        return;
      }
      currentUser = me.user;
      const remote = await fetchVerses("all");
      if (remote.fallback || !remote.verses) {
        hydrated = true;
        emit();
        return;
      }
      const current = ensureClientStore();
      commit({
        ...current,
        poems: remote.verses,
        source: "remote",
        muralUnlocked: true,
        handle: me.user?.handle ?? current.handle,
        savedIds: remote.verses
          .filter((poem) => poem.myReactions.includes("saved"))
          .map((poem) => poem.id),
      });
    } catch {
      currentUser = null;
    } finally {
      hydrated = true;
      emit();
    }
  })();
  return hydratePromise;
}

export function isHydrated() {
  return hydrated;
}

export async function refreshRemote() {
  hydratePromise = null;
  hydrated = false;
  await hydrateRemoteStore();
}

export async function publishPoemToStore(input: {
  text: string;
  author: string;
  emotion: EmotionId;
  prompt?: string;
  isPublic: boolean;
  isAnonymous: boolean;
}): Promise<{ poem?: Poem; error?: string; needsAuth?: boolean }> {
  const current = ensureClientStore();

  if (current.source === "remote") {
    const result = await createVerse({
      content: input.text,
      emotion: input.emotion,
      isPublic: input.isPublic,
      isAnonymous: input.isAnonymous,
      promptText: input.prompt,
    });
    if (result.status === 401) {
      return { error: result.error, needsAuth: true };
    }
    if (!result.ok || !result.verse) {
      return { error: result.error ?? "Não consegui guardar esse verso agora." };
    }
    commit({
      ...current,
      poems: [result.verse, ...current.poems],
      muralUnlocked: true,
    });
    if (currentUser) {
      currentUser = {
        ...currentUser,
        publicVerseCount:
          currentUser.publicVerseCount + (result.verse.isPublic ? 1 : 0),
        privateVerseCount:
          currentUser.privateVerseCount + (result.verse.isPublic ? 0 : 1),
      };
      emit();
    }
    return { poem: result.verse };
  }

  if (!input.isPublic) {
    return {
      error: "Para guardar na gaveta, abra seu Meu Caderno.",
      needsAuth: true,
    };
  }

  const poem = createPoem(input);
  commit({
    ...current,
    poems: [poem, ...current.poems],
    muralUnlocked: true,
    handle:
      input.author !== "Anônimo" ? input.author.replace(/^@/, "") : current.handle,
  });
  return { poem };
}

export async function toggleSaveInStore(id: string) {
  const current = ensureClientStore();
  if (current.source === "remote") {
    const result = await reactToVerse(id, "saved");
    if (result.verse) replacePoem(result.verse);
    return;
  }
  const saved = current.savedIds.includes(id);
  commit({
    ...current,
    savedIds: saved
      ? current.savedIds.filter((item) => item !== id)
      : [...current.savedIds, id],
  });
}

export async function reactInStore(id: string, whisper: WhisperId) {
  const current = ensureClientStore();
  const kind: ReactionKind =
    whisper === "me-tocou" ? "touched" : whisper === "senti-igual" ? "same" : "saved";

  if (current.source === "remote") {
    const result = await reactToVerse(id, kind);
    if (result.verse) replacePoem(result.verse);
    return;
  }

  const mine = current.myWhispers[id] ?? [];
  const already = mine.includes(whisper);
  commit({
    ...current,
    poems: current.poems.map((poem) =>
      poem.id === id ? toggleWhisper(poem, whisper, already) : poem,
    ),
    myWhispers: {
      ...current.myWhispers,
      [id]: already ? mine.filter((item) => item !== whisper) : [...mine, whisper],
    },
  });
}

export async function smileInStore(id: string) {
  const current = ensureClientStore();
  if (current.source === "remote") {
    const result = await reactToVerse(id, "smile");
    if (result.verse) replacePoem(result.verse);
    return;
  }
  const already = current.mySmiles.includes(id);
  commit({
    ...current,
    poems: current.poems.map((poem) =>
      poem.id === id ? toggleSmile(poem, already) : poem,
    ),
    mySmiles: already
      ? current.mySmiles.filter((item) => item !== id)
      : [...current.mySmiles, id],
  });
}

export async function setVisibilityInStore(id: string, isPublic: boolean) {
  const current = ensureClientStore();
  if (current.source === "remote") {
    const result = await patchVerse(id, isPublic);
    if (result.verse) replacePoem(result.verse);
    return result;
  }
  commit({
    ...current,
    poems: current.poems.map((poem) =>
      poem.id === id ? { ...poem, isPublic } : poem,
    ),
  });
  return { ok: true };
}

export async function deletePoemInStore(id: string) {
  const current = ensureClientStore();
  if (current.source === "remote") {
    const result = await deleteVerse(id);
    if (!result.ok) return result;
  }
  commit({
    ...current,
    poems: current.poems.filter((poem) => poem.id !== id),
  });
  return { ok: true };
}

export function setHandleInStore(handle: string) {
  const current = ensureClientStore();
  commit({ ...current, handle });
}

export async function registerInStore(input: {
  handle: string;
  displayName: string;
  password: string;
  bio?: string;
  avatarColor?: string;
}) {
  const result = await registerAccount(input);
  if (result.ok && result.user) {
    currentUser = result.user;
    await refreshRemote();
  }
  return result;
}

export async function loginInStore(input: { handle: string; password: string }) {
  const result = await loginAccount(input);
  if (result.ok && result.user) {
    currentUser = result.user;
    await refreshRemote();
  }
  return result;
}

export async function logoutInStore() {
  await logoutAccount();
  currentUser = null;
  await refreshRemote();
}

export async function updateProfileInStore(input: {
  displayName?: string;
  handle?: string;
  bio?: string;
  avatarColor?: string;
  avatarUrl?: string | null;
}) {
  const result = await updateProfile(input);
  if (result.ok && result.user) {
    currentUser = result.user;
    const current = ensureClientStore();
    commit({
      ...current,
      handle: result.user.handle,
    });
    if (current.source === "remote") {
      const remote = await fetchVerses("all");
      if (remote.verses) {
        commit({
          ...ensureClientStore(),
          poems: remote.verses,
          handle: result.user.handle,
          savedIds: remote.verses
            .filter((poem) => poem.myReactions.includes("saved"))
            .map((poem) => poem.id),
        });
      }
    }
    emit();
  }
  return result;
}
