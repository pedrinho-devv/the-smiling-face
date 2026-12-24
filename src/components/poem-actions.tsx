"use client";

import { Bookmark, Sparkles } from "lucide-react";
import { useApp } from "@/components/app-provider";
import { useStory } from "@/components/story-provider";
import type { Poem } from "@/lib/types";
import { cn } from "@/lib/utils";

export function PoemActions({ poem }: { poem: Poem }) {
  const { savedIds, toggleSave } = useApp();
  const { openStory } = useStory();
  const saved = savedIds.includes(poem.id);

  return (
    <div className="flex items-center gap-2">
      <button
        type="button"
        onClick={() => toggleSave(poem.id)}
        className={cn(
          "inline-flex h-9 items-center gap-1 rounded-full border-2 border-black px-3 text-xs font-bold",
          saved ? "bg-black text-white" : "bg-white text-black",
        )}
      >
        <Bookmark className="h-3.5 w-3.5" />
        {saved ? "Guardado" : "Guardar"}
      </button>
      <button
        type="button"
        onClick={() => openStory(poem)}
        className="inline-flex h-9 items-center gap-1 rounded-full border-2 border-black bg-white px-3 text-xs font-bold text-black"
      >
        <Sparkles className="h-3.5 w-3.5" />
        Story
      </button>
    </div>
  );
}
