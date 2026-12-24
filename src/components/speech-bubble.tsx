"use client";

import { motion } from "motion/react";
import { SmilingFace } from "@/components/smiling-face";
import { PoemActions } from "@/components/poem-actions";
import { useApp } from "@/components/app-provider";
import { EMOTIONS } from "@/lib/emotions";
import { formatRelativeTime } from "@/lib/relative-time";
import type { Poem, WhisperId } from "@/lib/types";
import { cn } from "@/lib/utils";

const WHISPERS: { id: WhisperId; label: string }[] = [
  { id: "me-tocou", label: "me tocou" },
  { id: "senti-igual", label: "senti igual" },
  { id: "guardei", label: "guardei" },
];

export function SpeechBubble({
  poem,
  index,
}: {
  poem: Poem;
  index: number;
}) {
  const { react, myWhispers } = useApp();
  const emotion = EMOTIONS[poem.emotion];
  const mine = myWhispers[poem.id] ?? [];
  const alignRight = index % 2 === 1;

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
          <div className="flex h-11 w-11 items-center justify-center rounded-full bg-white/80">
            <SmilingFace emotion={poem.emotion} className="h-8 w-8" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-extrabold">{poem.author}</p>
            <p className="text-[11px] font-semibold opacity-70">
              {emotion.label} · {formatRelativeTime(poem.createdAt)}
            </p>
          </div>
        </div>
        <p className="whitespace-pre-wrap font-serif text-[17px] leading-snug">
          {poem.text}
        </p>
        <div className="mt-3 flex flex-wrap gap-1.5">
          {WHISPERS.map((whisper) => {
            const active = mine.includes(whisper.id);
            return (
              <button
                key={whisper.id}
                type="button"
                onClick={() => react(poem.id, whisper.id)}
                className={cn(
                  "rounded-full border border-black/20 px-2.5 py-1 text-[11px] font-bold",
                  active ? "bg-black text-white" : "bg-white/70 text-black",
                )}
              >
                {whisper.label} · {poem.whispers[whisper.id]}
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
