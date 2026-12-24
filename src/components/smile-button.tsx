"use client";

import { motion } from "motion/react";
import { SmilingFace } from "@/components/smiling-face";
import { VOCAB } from "@/lib/vocabulary";
import { cn } from "@/lib/utils";

export function SmileButton({
  count,
  active,
  onClick,
}: {
  count: number;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <motion.button
      type="button"
      onClick={onClick}
      whileTap={{ scale: 0.92 }}
      animate={active ? { scale: [1, 1.12, 1] } : { scale: 1 }}
      transition={{ type: "spring", stiffness: 420, damping: 16 }}
      aria-pressed={active}
      aria-label={active ? VOCAB.sorriu : VOCAB.sorrir}
      className={cn(
        "inline-flex h-9 items-center gap-1.5 rounded-full border-2 border-black px-2.5 text-xs font-extrabold",
        active ? "bg-black text-white" : "bg-white text-black",
      )}
    >
      <motion.span
        animate={active ? { rotate: [0, -12, 10, 0] } : { rotate: 0 }}
        transition={{ type: "spring", stiffness: 380, damping: 14 }}
        className="inline-flex"
      >
        <SmilingFace className="h-5 w-5" ink={active ? "#FFFFFF" : "#111111"} />
      </motion.span>
      <span>{active ? VOCAB.sorriu : VOCAB.sorrir}</span>
      <span className="tabular-nums">{count}</span>
    </motion.button>
  );
}
