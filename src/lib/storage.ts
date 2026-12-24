import { SEED_POEMS } from "@/lib/seed";
import type { AppStore, Poem, WhisperId } from "@/lib/types";

export const STORAGE_KEY = "smiling-face:v1";

export function createInitialStore(): AppStore {
  return {
    version: 1,
    poems: SEED_POEMS,
    savedIds: [],
    myWhispers: {},
    muralUnlocked: false,
    handle: "",
  };
}

export function loadStore(): AppStore {
  if (typeof window === "undefined") {
    return createInitialStore();
  }

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialStore();

    const parsed = JSON.parse(raw) as Partial<AppStore>;
    const seedIds = new Set(SEED_POEMS.map((poem) => poem.id));
    const storedPoems = Array.isArray(parsed.poems) ? parsed.poems : [];
    const mine = storedPoems.filter((poem) => !seedIds.has(poem.id));
    const mergedSeeds = SEED_POEMS.map((seed) => {
      const stored = storedPoems.find((poem) => poem.id === seed.id);
      return stored ? { ...seed, whispers: stored.whispers ?? seed.whispers } : seed;
    });

    return {
      version: 1,
      poems: [...mine, ...mergedSeeds],
      savedIds: Array.isArray(parsed.savedIds) ? parsed.savedIds : [],
      myWhispers:
        parsed.myWhispers && typeof parsed.myWhispers === "object"
          ? parsed.myWhispers
          : {},
      muralUnlocked: Boolean(parsed.muralUnlocked),
      handle: typeof parsed.handle === "string" ? parsed.handle : "",
    };
  } catch {
    return createInitialStore();
  }
}

export function saveStore(store: AppStore) {
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
}

export function createPoem(input: {
  text: string;
  author: string;
  emotion: Poem["emotion"];
  prompt?: string;
}): Poem {
  return {
    id: `mine-${crypto.randomUUID()}`,
    text: input.text.trim(),
    author: input.author,
    emotion: input.emotion,
    createdAt: new Date().toISOString(),
    prompt: input.prompt,
    isMine: true,
    whispers: { "me-tocou": 0, "senti-igual": 0, guardei: 0 },
  };
}

export function toggleWhisper(
  poem: Poem,
  whisper: WhisperId,
  already: boolean,
): Poem {
  const next = { ...poem.whispers };
  next[whisper] = Math.max(0, next[whisper] + (already ? -1 : 1));
  return { ...poem, whispers: next };
}
