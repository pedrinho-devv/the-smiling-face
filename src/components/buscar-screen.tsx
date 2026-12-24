"use client";

import { useMemo, useState } from "react";
import { AppHeader } from "@/components/app-header";
import { EmptyVerses } from "@/components/empty-verses";
import { PoemActions } from "@/components/poem-actions";
import { ProfileAvatar } from "@/components/profile-avatar";
import { SmilingFace } from "@/components/smiling-face";
import { Input } from "@/components/ui/input";
import { useApp } from "@/components/app-provider";
import { EMOTION_LIST, EMOTIONS } from "@/lib/emotions";
import { searchPoems } from "@/lib/search";
import type { EmotionId } from "@/lib/types";
import { VOCAB } from "@/lib/vocabulary";
import { cn } from "@/lib/utils";

export function BuscarScreen() {
  const { poems } = useApp();
  const [text, setText] = useState("");
  const [emotion, setEmotion] = useState<EmotionId | "todas">("todas");

  const results = useMemo(
    () => searchPoems(poems, { text, emotion }),
    [poems, text, emotion],
  );

  return (
    <div>
      <AppHeader title={VOCAB.buscar} kicker="busca instantânea" />
      <Input
        value={text}
        onChange={(event) => setText(event.target.value)}
        placeholder="verso, autor, emoção..."
        aria-label="Buscar versos"
      />
      <div className="mt-3 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setEmotion("todas")}
          className={cn(
            "rounded-full border-2 border-black px-3 py-1 text-xs font-bold",
            emotion === "todas" ? "bg-black text-white" : "bg-white",
          )}
        >
          Todas
        </button>
        {EMOTION_LIST.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setEmotion(item.id)}
            className={cn(
              "group inline-flex items-center gap-1.5 rounded-full border-2 border-black py-1 pl-1.5 pr-3 text-xs font-bold",
              emotion === item.id ? "shadow-[2px_2px_0_#111]" : "",
            )}
            style={{ background: item.color, color: item.ink }}
          >
            <SmilingFace emotion={item.id} decorative plate className="h-7 w-7" />
            {item.label}
          </button>
        ))}
      </div>

      <p className="mt-4 text-xs font-semibold text-neutral-500">
        {results.length} {results.length === 1 ? "resultado" : "resultados"}
      </p>

      <div className="mt-3 space-y-3">
        {poems.length === 0 ? (
          <EmptyVerses
            title="Ainda não há versos para buscar."
            description="Publique o primeiro verso em Hoje e ele aparece aqui, pronto para ser encontrado."
          />
        ) : results.length === 0 ? (
          <section className="rounded-[28px] border-2 border-black bg-white p-5 shadow-[6px_6px_0_#111]">
            <p className="text-lg font-extrabold">Nenhum verso combina com essa busca.</p>
            <p className="mt-2 text-sm leading-relaxed text-neutral-600">
              Tente outra palavra, outro autor ou outra emoção.
            </p>
          </section>
        ) : null}
        {results.map((poem) => {
          const meta = EMOTIONS[poem.emotion];
          return (
            <article
              key={poem.id}
              className="rounded-[22px] border-2 border-black bg-white p-4"
            >
              <div className="flex items-center gap-3">
                <ProfileAvatar
                  src={poem.authorAvatarUrl}
                  color={poem.authorAvatarColor}
                  name={poem.authorDisplayName ?? poem.authorHandle ?? poem.author}
                  anonymous={poem.isAnonymous || !poem.authorHandle}
                  size="sm"
                />
                <div className="min-w-0">
                  <span
                    className="inline-flex items-center gap-1 rounded-full py-0.5 pl-0.5 pr-2 text-[11px] font-extrabold"
                    style={{ background: meta.color, color: meta.ink }}
                  >
                    <SmilingFace
                      emotion={poem.emotion}
                      decorative
                      plate
                      className="h-6 w-6"
                    />
                    {meta.label}
                  </span>
                  <p className="mt-1 truncate text-xs font-semibold text-neutral-500">
                    {poem.author}
                    {!poem.isPublic ? ` · ${VOCAB.soPraMim}` : ""}
                  </p>
                </div>
              </div>
              <p className="mt-2 whitespace-pre-wrap font-serif text-lg leading-snug">
                {poem.text}
              </p>
              <div className="mt-3">
                <PoemActions poem={poem} />
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
