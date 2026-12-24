"use client";

import Link from "next/link";
import { VOCAB } from "@/lib/vocabulary";

export function EmptyVerses({
  title,
  description,
  actionLabel = `Escrever em ${VOCAB.hoje}`,
}: {
  title: string;
  description: string;
  actionLabel?: string;
}) {
  return (
    <section className="rounded-[28px] border-2 border-black bg-white p-5 shadow-[6px_6px_0_#111]">
      <p className="text-lg font-extrabold">{title}</p>
      <p className="mt-2 text-sm leading-relaxed text-neutral-600">{description}</p>
      <Link
        href="/"
        className="mt-4 inline-flex h-11 items-center rounded-full bg-black px-4 text-sm font-bold text-white"
      >
        {actionLabel}
      </Link>
    </section>
  );
}
