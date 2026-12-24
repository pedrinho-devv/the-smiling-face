"use client";

import { motion } from "motion/react";
import { SmilingFace } from "@/components/smiling-face";
import { EMOTIONS } from "@/lib/emotions";
import type { EmotionId, Poem } from "@/lib/types";

export function FolderCard({
  emotion,
  poems,
  onOpen,
}: {
  emotion: EmotionId;
  poems: Poem[];
  onOpen: () => void;
}) {
  const meta = EMOTIONS[emotion];
  const peeks = poems.slice(0, 3);

  return (
    <motion.button
      type="button"
      onClick={onOpen}
      whileHover={{ y: -4 }}
      whileTap={{ scale: 0.98 }}
      className="group relative block w-full text-left"
    >
      <div className="relative mx-auto h-[204px] w-full max-w-[220px]">
        {peeks.map((poem, index) => (
          <motion.div
            key={poem.id}
            className="absolute left-1/2 top-1 h-[78px] w-[72%] -translate-x-1/2 rounded-md border border-black/10 bg-[#fffdf8] p-2 shadow-sm"
            style={{
              rotate: (index - 1) * 8,
              zIndex: index,
            }}
            whileHover={{ y: -10 - index * 2 }}
          >
            <p className="line-clamp-4 font-serif text-[9px] leading-tight text-neutral-700">
              {poem.text}
            </p>
          </motion.div>
        ))}

        <div
          className="absolute left-3 top-[70px] h-5 w-[42%] rounded-t-xl"
          style={{ background: meta.folderDeep }}
        />
        <div
          className="absolute inset-x-0 bottom-0 top-[84px] rounded-[22px] border-2 border-black/10 px-3 py-3 shadow-[0_10px_0_rgba(0,0,0,0.08)]"
          style={{ background: meta.folder, color: meta.ink }}
        >
          <p className="text-lg font-extrabold leading-none">{meta.label}</p>
          <p className="mt-1 text-xs font-semibold opacity-80">
            {poems.length} {poems.length === 1 ? "verso" : "versos"}
          </p>
          <div className="absolute bottom-2.5 right-2.5">
            <SmilingFace
              emotion={emotion}
              decorative
              plate
              className="h-14 w-14"
              glow
            />
          </div>
        </div>
      </div>
    </motion.button>
  );
}
