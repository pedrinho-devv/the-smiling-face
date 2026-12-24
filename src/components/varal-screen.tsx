"use client";

import { useState } from "react";
import { AppHeader } from "@/components/app-header";
import { CadernoSheet } from "@/components/caderno-sheet";
import { SpeechBubble } from "@/components/speech-bubble";
import { useApp } from "@/components/app-provider";
import { VOCAB } from "@/lib/vocabulary";

export function VaralScreen() {
  const { publicPoems, ready } = useApp();
  const [handle, setHandle] = useState<string | null>(null);

  return (
    <div>
      <AppHeader title={VOCAB.varal} kicker={`${publicPoems.length} versos abertos`} />
      {!ready ? (
        <p className="text-sm text-neutral-500">Abrindo o varal...</p>
      ) : publicPoems.length === 0 ? (
        <section className="rounded-[28px] border-2 border-black bg-white p-5 shadow-[6px_6px_0_#111]">
          <p className="text-lg font-extrabold">O varal ainda está vazio.</p>
          <p className="mt-2 text-sm leading-relaxed text-neutral-600">
            Solte o primeiro verso em Hoje e ele aparece aqui, colorido, para a
            cidade sorrir junto.
          </p>
        </section>
      ) : (
        <div className="space-y-4">
          {publicPoems.map((poem, index) => (
            <SpeechBubble
              key={poem.id}
              poem={poem}
              index={index}
              onOpenHandle={setHandle}
            />
          ))}
        </div>
      )}
      <CadernoSheet handle={handle} onClose={() => setHandle(null)} />
    </div>
  );
}
