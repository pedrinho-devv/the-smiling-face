"use client";

import { motion } from "motion/react";
import { ProfileAvatar } from "@/components/profile-avatar";
import { PoemActions } from "@/components/poem-actions";
import { useApp } from "@/components/app-provider";
import { EMOTIONS } from "@/lib/emotions";
import { formatRelativeTime } from "@/lib/relative-time";
import type { Poem } from "@/lib/types";
import { BILHETES, VOCAB } from "@/lib/vocabulary";
import { cn } from "@/lib/utils";

export function SpeechBubble({
  poem,
  index,
  onOpenHandle,
}: {
  poem: Poem;
  index: number;
  onOpenHandle?: (handle: string) => void;
}) {
  const { react } = useApp();
  const emotion = EMOTIONS[poem.emotion];
  const alignRight = index % 2 === 1;
  const canOpenHandle = Boolean(poem.authorHandle && !poem.isAnonymous);

  return (
    <motion.article
      initial={{ opacity: 0, y: 18, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ type: "spring", stiffness: 260, damping: 22, delay: index * 0.04 }}
      className={cn("flex", alignRight ? "justify-end" : "justify-start")}
    >
      <div
        className="relative w-[92%] rounded-[32px] border-2 border-black/10 px-4 py-4 shadow-[0_8px_0_rgba(0,0,0,0.06)]"
        style={{ background: emotion.color, color: emotion.ink }}
      >
        <div className="mb-3 flex items-center gap-3">
          <ProfileAvatar
            src={poem.authorAvatarUrl}
            color={poem.authorAvatarColor}
            name={poem.authorDisplayName ?? poem.authorHandle ?? poem.author}
            anonymous={poem.isAnonymous || !poem.authorHandle}
            size="sm"
            className="border-black/80"
          />
          <div className="min-w-0 flex-1">
            {canOpenHandle ? (
              <button
                type="button"
                onClick={() => onOpenHandle?.(poem.authorHandle!)}
                className="truncate text-left text-sm font-extrabold underline decoration-black/30 underline-offset-2"
              >
                {poem.author}
              </button>
            ) : (
              <p className="truncate text-sm font-extrabold">{poem.author}</p>
            )}
            <p className="text-[11px] font-semibold opacity-70">
              {emotion.label} · {formatRelativeTime(poem.createdAt)}
              {!poem.isPublic ? ` · ${VOCAB.soPraMim}` : ""}
            </p>
          </div>
        </div>
        <p className="whitespace-pre-wrap font-serif text-[17px] leading-snug">
          {poem.text}
        </p>
        <div className="mt-3 flex flex-wrap gap-1.5">
          {BILHETES.map((bilhete) => {
            const active = poem.myReactions.includes(bilhete.kind);
            return (
              <button
                key={bilhete.id}
                type="button"
                onClick={() => react(poem.id, bilhete.id)}
                className={cn(
                  "rounded-full border border-black/20 px-2.5 py-1 text-[11px] font-bold",
                  active ? "bg-black text-white" : "bg-white/70 text-black",
                )}
              >
                {bilhete.label} · {poem.whispers[bilhete.id]}
              </button>
            );
          })}
        </div>
        <div className="mt-3">
          <PoemActions poem={poem} />
        </div>
      </div>
    </motion.article>
  );
}
