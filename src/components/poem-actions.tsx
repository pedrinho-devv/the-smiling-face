"use client";

import { Sparkles } from "lucide-react";
import { SmileButton } from "@/components/smile-button";
import { useApp } from "@/components/app-provider";
import { useStory } from "@/components/story-provider";
import type { Poem } from "@/lib/types";
import { VOCAB } from "@/lib/vocabulary";

export function PoemActions({ poem }: { poem: Poem }) {
  const { smile } = useApp();
  const { openStory } = useStory();
  const smiled = poem.myReactions.includes("smile");

  return (
    <div className="flex flex-wrap items-center gap-2">
      <SmileButton
        count={poem.smilesCount}
        active={smiled}
        onClick={() => smile(poem.id)}
      />
      <button
        type="button"
        onClick={() => openStory(poem)}
        className="inline-flex h-9 items-center gap-1 rounded-full border-2 border-black bg-white px-3 text-xs font-bold text-black"
      >
        <Sparkles className="h-3.5 w-3.5" />
        {VOCAB.story}
      </button>
    </div>
  );
}
