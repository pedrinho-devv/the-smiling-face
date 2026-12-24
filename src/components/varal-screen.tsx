"use client";

import { useState } from "react";
import { AppHeader } from "@/components/app-header";
import { CadernoSheet } from "@/components/caderno-sheet";
import { EmptyVerses } from "@/components/empty-verses";
import { SpeechBubble } from "@/components/speech-bubble";
import { useApp } from "@/components/app-provider";
import { VOCAB } from "@/lib/vocabulary";

export function VaralScreen() {
  const { publicPoems, ready } = useApp();
  const [handle, setHandle] = useState<string | null>(null);

  return (
    <div>
      <AppHeader
        title={VOCAB.varal}
        kicker={`${publicPoems.length} ${publicPoems.length === 1 ? "verso aberto" : "versos abertos"}`}
      />
      {!ready ? (
        <p className="text-sm text-neutral-500">Abrindo o varal...</p>
      ) : publicPoems.length === 0 ? (
        <EmptyVerses
          title="O varal ainda está vazio."
          description="Solte o primeiro verso em Hoje e ele aparece aqui, colorido, para a cidade sorrir junto."
          actionLabel={VOCAB.soltarNoVaral}
        />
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
