import {
  createInitialStore,
  createPoem,
  loadStore,
  saveStore,
  toggleWhisper,
} from "@/lib/storage";
import type { AppStore, EmotionId, Poem, WhisperId } from "@/lib/types";

type Listener = () => void;

const listeners = new Set<Listener>();
const serverStore = createInitialStore();
let clientStore: AppStore | null = null;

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

function commit(next: AppStore) {
  clientStore = next;
  saveStore(next);
  emit();
}

export function publishPoemToStore(input: {
  text: string;
  author: string;
  emotion: EmotionId;
  prompt?: string;
}): Poem {
  const current = ensureClientStore();
  const poem = createPoem(input);
  commit({
    ...current,
    poems: [poem, ...current.poems],
    muralUnlocked: true,
    handle:
      input.author !== "Anônimo"
        ? input.author.replace(/^@/, "")
        : current.handle,
  });
  return poem;
}

export function toggleSaveInStore(id: string) {
  const current = ensureClientStore();
  const saved = current.savedIds.includes(id);
  commit({
    ...current,
    savedIds: saved
      ? current.savedIds.filter((item) => item !== id)
      : [...current.savedIds, id],
  });
}

export function reactInStore(id: string, whisper: WhisperId) {
  const current = ensureClientStore();
  const mine = current.myWhispers[id] ?? [];
  const already = mine.includes(whisper);
  commit({
    ...current,
    poems: current.poems.map((poem) =>
      poem.id === id ? toggleWhisper(poem, whisper, already) : poem,
    ),
    myWhispers: {
      ...current.myWhispers,
      [id]: already
        ? mine.filter((item) => item !== whisper)
        : [...mine, whisper],
    },
  });
}

export function setHandleInStore(handle: string) {
  const current = ensureClientStore();
  commit({ ...current, handle });
}
