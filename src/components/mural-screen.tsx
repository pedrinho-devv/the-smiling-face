"use client";

import Link from "next/link";
import { AppHeader } from "@/components/app-header";
import { SpeechBubble } from "@/components/speech-bubble";
import { useApp } from "@/components/app-provider";

export function MuralScreen() {
  const { poems, muralUnlocked, ready } = useApp();

  return (
    <div>
      <AppHeader title="Mural" kicker={`${poems.length} versos`} />
      {!ready ? (
        <p className="text-sm text-neutral-500">Abrindo o mural...</p>
      ) : !muralUnlocked ? (
        <section className="rounded-[28px] border-2 border-black bg-white p-5 shadow-[6px_6px_0_#111]">
          <p className="text-lg font-extrabold">O mural espera o seu verso.</p>
          <p className="mt-2 text-sm leading-relaxed text-neutral-600">
            Publique um poema em Hoje para ouvir o que a cidade está sorrindo
            por dentro.
          </p>
          <Link
            href="/"
            className="mt-4 inline-flex h-11 items-center rounded-full bg-black px-4 text-sm font-bold text-white"
          >
            Escrever em Hoje
          </Link>
        </section>
      ) : (
        <div className="space-y-4">
          {poems.map((poem, index) => (
            <SpeechBubble key={poem.id} poem={poem} index={index} />
          ))}
        </div>
      )}
    </div>
  );
}
