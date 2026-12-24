"use client";

import { motion } from "motion/react";
import { cn } from "@/lib/utils";

export function SparkSticker({ className }: { className?: string }) {
  return (
    <motion.svg
      viewBox="0 0 32 32"
      className={cn("h-6 w-6", className)}
      whileHover={{ rotate: 12, scale: 1.08 }}
      whileTap={{ scale: 0.92 }}
      aria-hidden="true"
    >
      <path
        d="M16 2l2.4 9.2L28 14l-9.6 2.8L16 26l-2.4-9.2L4 14l9.6-2.8L16 2z"
        fill="#FFD400"
        stroke="#111"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
    </motion.svg>
  );
}

export function HeartSticker({ className }: { className?: string }) {
  return (
    <motion.svg
      viewBox="0 0 32 32"
      className={cn("h-6 w-6", className)}
      whileHover={{ y: -2, rotate: -8 }}
      whileTap={{ scale: 0.9 }}
      aria-hidden="true"
    >
      <path
        d="M16 27S5 20 5 12.5C5 8.9 7.7 6 11.2 6c2 0 3.7 1 4.8 2.5C17.1 7 18.8 6 20.8 6 24.3 6 27 8.9 27 12.5 27 20 16 27 16 27z"
        fill="#FF5B5B"
        stroke="#111"
        strokeWidth="1.6"
      />
    </motion.svg>
  );
}

export function MoonSticker({ className }: { className?: string }) {
  return (
    <motion.svg
      viewBox="0 0 32 32"
      className={cn("h-6 w-6", className)}
      whileHover={{ rotate: -10 }}
      aria-hidden="true"
    >
      <path
        d="M20 5a11 11 0 1 0 7 19 9 9 0 1 1-7-19z"
        fill="#C8B6FF"
        stroke="#111"
        strokeWidth="1.6"
      />
    </motion.svg>
  );
}
