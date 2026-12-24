"use client";

import { useMemo, useState } from "react";
import { motion } from "motion/react";
import { AppHeader } from "@/components/app-header";
import { FolderCard } from "@/components/folder-card";
import { PoemActions } from "@/components/poem-actions";
import { SmilingFace } from "@/components/smiling-face";
import { useApp } from "@/components/app-provider";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
} from "@/components/ui/sheet";
import { EMOTION_LIST, EMOTIONS } from "@/lib/emotions";
import type { EmotionId } from "@/lib/types";
import { formatRelativeTime } from "@/lib/relative-time";

export function PastasScreen() {
  const { poems } = useApp();
  const [openEmotion, setOpenEmotion] = useState<EmotionId | null>(null);

  const grouped = useMemo(() => {
    return EMOTION_LIST.map((emotion) => ({
      emotion,
      items: poems.filter((poem) => poem.emotion === emotion.id),
    }));
  }, [poems]);

  const active = openEmotion ? EMOTIONS[openEmotion] : null;
  const activePoems = openEmotion
    ? poems.filter((poem) => poem.emotion === openEmotion)
    : [];

  return (
    <div>
      <AppHeader title="Pastas" kicker="6 emoções" />
      <p className="mb-6 text-sm text-neutral-600">
        Cada pasta guarda um jeito de sorrir por dentro.
      </p>
      <div className="grid grid-cols-2 gap-x-3 gap-y-8">
        {grouped.map(({ emotion, items }) => (
          <FolderCard
            key={emotion.id}
            emotion={emotion.id}
            poems={items}
            onOpen={() => setOpenEmotion(emotion.id)}
          />
        ))}
      </div>

      <Sheet
        open={Boolean(openEmotion)}
        onOpenChange={(open) => !open && setOpenEmotion(null)}
      >
        <SheetContent>
          {active ? (
            <>
              <div className="mb-4 flex items-center gap-3 pr-8">
                <div
                  className="flex h-12 w-12 items-center justify-center rounded-full border-2 border-black"
                  style={{ background: active.color }}
                >
                  <SmilingFace emotion={active.id} />
                </div>
                <div>
                  <SheetTitle>{active.label}</SheetTitle>
                  <SheetDescription>
                    {activePoems.length} versos · {active.description}
                  </SheetDescription>
                </div>
              </div>
              <div className="space-y-3 overflow-y-auto pb-6">
                {activePoems.map((poem, index) => (
                  <motion.article
                    key={poem.id}
                    initial={{ opacity: 0, y: 16 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.04 }}
                    className="rounded-[22px] border-2 border-black bg-white p-4"
                  >
                    <p className="whitespace-pre-wrap font-serif text-lg leading-snug">
                      {poem.text}
                    </p>
                    <p className="mt-2 text-xs font-semibold text-neutral-500">
                      {poem.author} · {formatRelativeTime(poem.createdAt)}
                    </p>
                    <div className="mt-3">
                      <PoemActions poem={poem} />
                    </div>
                  </motion.article>
                ))}
              </div>
            </>
          ) : null}
        </SheetContent>
      </Sheet>
    </div>
  );
}
