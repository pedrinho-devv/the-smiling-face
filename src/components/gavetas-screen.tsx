"use client";

import { useMemo, useState } from "react";
import { motion } from "motion/react";
import { AppHeader } from "@/components/app-header";
import { EmptyVerses } from "@/components/empty-verses";
import { FolderCard } from "@/components/folder-card";
import { PoemActions } from "@/components/poem-actions";
import { ProfileAvatar } from "@/components/profile-avatar";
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
import { BILHETES, VOCAB } from "@/lib/vocabulary";

export function GavetasScreen() {
  const { poems, react } = useApp();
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
      <AppHeader title={VOCAB.gavetas} kicker="6 emoções" />
      <p className="mb-6 text-sm text-neutral-600">
        Cada gaveta guarda um jeito de sorrir por dentro. As suas, mesmo as
        privadas, também moram aqui.
      </p>
      {poems.length === 0 ? (
        <div className="mb-6">
          <EmptyVerses
            title="As gavetas ainda estão vazias."
            description="Escreva o primeiro verso em Hoje. Ele encontra a gaveta da emoção que você escolher."
          />
        </div>
      ) : null}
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
                  className="flex h-16 w-16 items-center justify-center rounded-full"
                  style={{ background: `${active.color}33` }}
                >
                  <SmilingFace
                    emotion={active.id}
                    plate
                    className="h-14 w-14"
                    glow
                  />
                </div>
                <div>
                  <SheetTitle>{active.label}</SheetTitle>
                  <SheetDescription>
                    {activePoems.length} {activePoems.length === 1 ? "verso" : "versos"} · {active.description}
                  </SheetDescription>
                </div>
              </div>
              <div className="space-y-3 overflow-y-auto pb-6">
                {activePoems.length === 0 ? (
                  <EmptyVerses
                    title="Essa gaveta ainda está vazia."
                    description="Quando o primeiro verso dessa emoção chegar, ele aparece aqui."
                  />
                ) : null}
                {activePoems.map((poem, index) => (
                  <motion.article
                    key={poem.id}
                    initial={{ opacity: 0, y: 16 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.04 }}
                    className="rounded-[22px] border-2 border-black bg-white p-4"
                  >
                    <div className="mb-3 flex items-center gap-3">
                      <ProfileAvatar
                        src={poem.authorAvatarUrl}
                        color={poem.authorAvatarColor}
                        name={poem.authorDisplayName ?? poem.authorHandle ?? poem.author}
                        anonymous={poem.isAnonymous || !poem.authorHandle}
                        size="sm"
                      />
                      <p className="min-w-0 truncate text-xs font-semibold text-neutral-500">
                        {poem.author} · {formatRelativeTime(poem.createdAt)}
                        {!poem.isPublic ? ` · ${VOCAB.soPraMim}` : ""}
                      </p>
                    </div>
                    <p className="whitespace-pre-wrap font-serif text-lg leading-snug">
                      {poem.text}
                    </p>
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {BILHETES.map((bilhete) => (
                        <button
                          key={bilhete.id}
                          type="button"
                          onClick={() => react(poem.id, bilhete.id)}
                          className="rounded-full border border-black/20 bg-[#FAF7F2] px-2.5 py-1 text-[11px] font-bold"
                        >
                          {bilhete.label} · {poem.whispers[bilhete.id]}
                        </button>
                      ))}
                    </div>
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
