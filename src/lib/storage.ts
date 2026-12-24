import { SEED_POEMS } from "@/lib/seed";
import type { AppStore, Poem, ReactionKind, WhisperId } from "@/lib/types";
import { VOCAB } from "@/lib/vocabulary";

export const STORAGE_KEY = "smiling-face:v1";

export function normalizePoem(poem: Partial<Poem> & Pick<Poem, "id" | "text" | "author" | "emotion" | "createdAt">): Poem {
  const emotion = poem.emotion === ("empaz" as Poem["emotion"]) ? "em-paz" : poem.emotion;
  const isAnonymous = poem.isAnonymous ?? poem.author === VOCAB.anonimo;
  const handle = poem.authorHandle ?? (isAnonymous ? null : poem.author.replace(/^@/, "") || null);
  return {
    id: poem.id,
    text: poem.text,
    author: isAnonymous ? VOCAB.anonimo : poem.author.startsWith("@") ? poem.author : `@${poem.author}`,
    authorHandle: handle,
    emotion,
    createdAt: poem.createdAt,
    prompt: poem.prompt,
    isMine: poem.isMine,
    isPublic: poem.isPublic ?? true,
    isAnonymous,
    smilesCount: poem.smilesCount ?? 0,
    whispers: poem.whispers ?? { "me-tocou": 0, "senti-igual": 0, guardei: 0 },
    myReactions: poem.myReactions ?? [],
  };
}

export function createInitialStore(): AppStore {
  return {
    version: 2,
    poems: SEED_POEMS.map((poem) =>
      normalizePoem({
        ...poem,
        isPublic: true,
        isAnonymous: poem.author === "Anônimo",
        smilesCount: 0,
        myReactions: [],
      }),
    ),
    savedIds: [],
    myWhispers: {},
    mySmiles: [],
    muralUnlocked: true,
    handle: "",
    source: "local",
  };
}

export function loadStore(): AppStore {
  if (typeof window === "undefined") {
    return createInitialStore();
  }

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialStore();

    const parsed = JSON.parse(raw) as Partial<AppStore> & { poems?: Poem[] };
    const seedIds = new Set(SEED_POEMS.map((poem) => poem.id));
    const storedPoems = Array.isArray(parsed.poems) ? parsed.poems : [];
    const mine = storedPoems
      .filter((poem) => !seedIds.has(poem.id))
      .map((poem) => normalizePoem(poem));
    const mergedSeeds = SEED_POEMS.map((seed) => {
      const stored = storedPoems.find((poem) => poem.id === seed.id);
      return stored
        ? normalizePoem({ ...seed, whispers: stored.whispers ?? seed.whispers, smilesCount: stored.smilesCount })
        : normalizePoem(seed);
    });

    return {
      version: 2,
      poems: [...mine, ...mergedSeeds],
      savedIds: Array.isArray(parsed.savedIds) ? parsed.savedIds : [],
      myWhispers:
        parsed.myWhispers && typeof parsed.myWhispers === "object"
          ? parsed.myWhispers
          : {},
      mySmiles: Array.isArray(parsed.mySmiles) ? parsed.mySmiles : [],
      muralUnlocked: true,
      handle: typeof parsed.handle === "string" ? parsed.handle : "",
      source: "local",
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
  isPublic?: boolean;
  isAnonymous?: boolean;
}): Poem {
  const isAnonymous = Boolean(input.isAnonymous) || input.author === VOCAB.anonimo;
  return normalizePoem({
    id: `mine-${crypto.randomUUID()}`,
    text: input.text.trim(),
    author: isAnonymous ? VOCAB.anonimo : input.author,
    emotion: input.emotion,
    createdAt: new Date().toISOString(),
    prompt: input.prompt,
    isMine: true,
    isPublic: input.isPublic ?? true,
    isAnonymous,
    smilesCount: 0,
    whispers: { "me-tocou": 0, "senti-igual": 0, guardei: 0 },
    myReactions: [],
  });
}

export function toggleWhisper(
  poem: Poem,
  whisper: WhisperId,
  already: boolean,
): Poem {
  const next = { ...poem.whispers };
  next[whisper] = Math.max(0, next[whisper] + (already ? -1 : 1));
  const kind: ReactionKind =
    whisper === "me-tocou" ? "touched" : whisper === "senti-igual" ? "same" : "saved";
  const myReactions = already
    ? poem.myReactions.filter((item) => item !== kind)
    : [...poem.myReactions.filter((item) => item !== kind), kind];
  return { ...poem, whispers: next, myReactions };
}

export function toggleSmile(poem: Poem, already: boolean): Poem {
  return {
    ...poem,
    smilesCount: Math.max(0, poem.smilesCount + (already ? -1 : 1)),
    myReactions: already
      ? poem.myReactions.filter((item) => item !== "smile")
      : [...poem.myReactions.filter((item) => item !== "smile"), "smile"],
  };
}
