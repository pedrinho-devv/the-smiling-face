import Fuse from "fuse.js";
import { EMOTIONS } from "@/lib/emotions";
import type { EmotionId, Poem } from "@/lib/types";

export type SearchablePoem = Poem & {
  emotionLabel: string;
};

export type SearchQuery = {
  text: string;
  emotion?: EmotionId | "todas";
};

/**
 * Search abstraction: Fuse.js today, Typesense-ready tomorrow.
 * Keep callers on `searchPoems` so the engine can be swapped later.
 */
export function toSearchable(poems: Poem[]): SearchablePoem[] {
  return poems.map((poem) => ({
    ...poem,
    emotionLabel: EMOTIONS[poem.emotion].label,
  }));
}

export function searchPoems(poems: Poem[], query: SearchQuery): Poem[] {
  const emotion = query.emotion && query.emotion !== "todas" ? query.emotion : null;
  const scoped = emotion ? poems.filter((poem) => poem.emotion === emotion) : poems;
  const text = query.text.trim();

  if (!text) {
    return scoped;
  }

  const fuse = new Fuse(toSearchable(scoped), {
    includeScore: true,
    threshold: 0.38,
    ignoreLocation: true,
    keys: [
      { name: "text", weight: 0.55 },
      { name: "author", weight: 0.2 },
      { name: "emotionLabel", weight: 0.15 },
      { name: "prompt", weight: 0.1 },
    ],
  });

  return fuse.search(text).map((result) => result.item);
}
