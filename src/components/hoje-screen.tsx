"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import gsap from "gsap";
import { Lock } from "lucide-react";
import { motion } from "motion/react";
import { AppHeader } from "@/components/app-header";
import { AuthCard } from "@/components/auth-card";
import { MagneticButton } from "@/components/magnetic-button";
import { SmilingFace } from "@/components/smiling-face";
import { HeartSticker, MoonSticker, SparkSticker } from "@/components/stickers";
import { VoiceCapture } from "@/components/voice-capture";
import { useApp } from "@/components/app-provider";
import { useStory } from "@/components/story-provider";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
} from "@/components/ui/sheet";
import { EMOTION_LIST, EMOTIONS } from "@/lib/emotions";
import { formatTodayLabel, getTodaysPrompt } from "@/lib/prompts";
import type { EmotionId, Poem } from "@/lib/types";
import { VOCAB } from "@/lib/vocabulary";
import { cn } from "@/lib/utils";

const MAX_CHARS = 500;

export function HojeScreen() {
  const { publishPoem, user, publicPoems, ready, settings } = useApp();
  const { openStory } = useStory();
  const heroRef = useRef<HTMLElement>(null);
  const faceRef = useRef<HTMLDivElement>(null);
  const [emotion, setEmotion] = useState<EmotionId>("leve");
  const [text, setText] = useState("");
  const [anonymous, setAnonymous] = useState(false);
  const [isPublic, setIsPublic] = useState(true);
  const [interim, setInterim] = useState("");
  const [published, setPublished] = useState<Poem | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [authOpen, setAuthOpen] = useState(false);

  const today = useMemo(() => formatTodayLabel(), []);
  const prompt = useMemo(
    () => settings.customDailyPrompt.trim() || getTodaysPrompt(),
    [settings.customDailyPrompt],
  );
  const meta = EMOTIONS[emotion];
  const remaining = MAX_CHARS - text.length;
  const canPublish = text.trim().length >= 3 && remaining >= 0;

  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.from(".hero-kicker, .hero-title, .hero-prompt, .hero-sticker", {
        y: 18,
        opacity: 0,
        duration: 0.7,
        stagger: 0.08,
        ease: "power3.out",
      });
      if (faceRef.current) {
        gsap.to(faceRef.current, {
          y: -6,
          duration: 1.8,
          yoyo: true,
          repeat: -1,
          ease: "sine.inOut",
        });
      }
    }, heroRef);

    return () => ctx.revert();
  }, []);

  function handleTranscript(chunk: string, isFinal: boolean) {
    if (isFinal) {
      setText((current) => {
        const spacer = current && !current.endsWith("\n") ? " " : "";
        return `${current}${spacer}${chunk}`.slice(0, MAX_CHARS);
      });
      setInterim("");
    } else {
      setInterim(chunk);
    }
  }

  function chooseVisibility(nextPublic: boolean) {
    if (!nextPublic && !user) {
      setAuthOpen(true);
      return;
    }
    setIsPublic(nextPublic);
  }

  async function handlePublish() {
    if (!canPublish) return;
    if (!isPublic && !user) {
      setAuthOpen(true);
      return;
    }
    setError(null);
    if (!settings.allowAnonymous && !user) {
      setAuthOpen(true);
      setError("Versos anônimos estão desativados. Entre no Meu Caderno para publicar.");
      return;
    }
    const publishAnonymous = settings.allowAnonymous ? anonymous || !user : false;
    const result = await publishPoem({
      text,
      emotion,
      prompt,
      isPublic,
      isAnonymous: publishAnonymous,
      author: publishAnonymous || !user ? VOCAB.anonimo : `@${user.handle}`,
    });
    if (result.needsAuth) {
      setAuthOpen(true);
      setError(result.error ?? null);
      return;
    }
    if (!result.poem) {
      setError(result.error ?? "Não consegui guardar esse verso agora.");
      return;
    }
    setPublished(result.poem);
    setText("");
    setInterim("");
  }

  return (
    <div className="space-y-5">
      <AppHeader title={VOCAB.hoje} kicker="the smiling face" />

      <section
        ref={heroRef}
        className="relative overflow-hidden rounded-[32px] bg-[#141414] px-5 py-6 text-[#F6F1E8]"
      >
        <div className="hero-kicker mb-4 flex items-center justify-between text-xs font-semibold text-white/70">
          <span className="inline-flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-[#FF5B5B]" />
            {today.dayMonth}
          </span>
          <span>{today.weekday}</span>
        </div>
        <h2 className="hero-title text-4xl font-extrabold tracking-tight">Hoje</h2>
        <p className="hero-prompt mt-4 text-[22px] font-semibold leading-snug">
          {prompt.split(" ").map((word, index) => (
            <span key={`${word}-${index}`} className="hero-sticker mr-1 inline">
              {word}{" "}
            </span>
          ))}
        </p>
        <div className="mt-5 flex items-center gap-2">
          <SparkSticker className="hero-sticker" />
          <HeartSticker className="hero-sticker" />
          <MoonSticker className="hero-sticker" />
          <div ref={faceRef} className="ml-auto">
            <SmilingFace emotion={emotion} className="h-14 w-14" glow />
          </div>
        </div>
      </section>

      <section className="rounded-[28px] border-2 border-black bg-white p-4 shadow-[6px_6px_0_#111]">
        <p className="mb-3 text-xs font-bold uppercase tracking-[0.18em]">
          Escolha a emoção
        </p>
        <div className="grid grid-cols-4 gap-1.5 sm:gap-2">
          {EMOTION_LIST.map((item) => (
            <motion.button
              key={item.id}
              type="button"
              onClick={() => setEmotion(item.id)}
              whileTap={{ scale: 0.96 }}
              className={cn(
                "group flex flex-col items-center gap-1 rounded-2xl border-2 border-black px-1 py-2 text-[10px] font-extrabold leading-tight sm:px-2 sm:text-xs",
                emotion === item.id ? "shadow-[3px_3px_0_#111]" : "opacity-80",
              )}
              style={{
                background: item.color,
                color: item.ink,
              }}
            >
              <SmilingFace
                emotion={item.id}
                decorative
                plate
                className="h-10 w-10 sm:h-12 sm:w-12"
              />
              {item.label}
            </motion.button>
          ))}
        </div>
      </section>

      <motion.section
        layout
        className="rounded-[28px] border-2 border-black p-4 shadow-[6px_6px_0_#111]"
        animate={{ backgroundColor: meta.color, color: meta.ink }}
        transition={{ duration: 0.35 }}
      >
        <div className="mb-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <SmilingFace emotion={emotion} plate className="h-12 w-12" glow />
            <div>
              <p className="text-sm font-extrabold">{meta.label}</p>
              <p className="text-[11px] font-semibold opacity-70">
                {meta.description}
              </p>
            </div>
          </div>
          <span className="text-xs font-bold">{remaining}</span>
        </div>

        <textarea
          value={interim ? `${text}${text ? " " : ""}${interim}` : text}
          onChange={(event) => setText(event.target.value.slice(0, MAX_CHARS))}
          placeholder="Escreva o verso, a frase, o quase-dito..."
          className="min-h-[160px] w-full resize-none rounded-[22px] border-2 border-black/20 bg-white/80 p-3 font-serif text-lg leading-snug text-black outline-none"
        />

        <div className="mt-3">
          <VoiceCapture onTranscript={handleTranscript} />
        </div>

        <div className="mt-4 grid grid-cols-2 gap-2 rounded-full border-2 border-black bg-white/80 p-1">
          <button
            type="button"
            onClick={() => chooseVisibility(true)}
            className={cn(
              "h-10 rounded-full text-[11px] font-extrabold",
              isPublic ? "bg-black text-white" : "text-black",
            )}
          >
            {VOCAB.abertoNoVaral}
          </button>
          <button
            type="button"
            onClick={() => chooseVisibility(false)}
            className={cn(
              "inline-flex h-10 items-center justify-center gap-1 rounded-full text-[11px] font-extrabold",
              !isPublic ? "bg-black text-white" : "text-black",
            )}
          >
            <Lock className="h-3.5 w-3.5" />
            {VOCAB.soPraMim}
          </button>
        </div>

        {settings.allowAnonymous ? (
          <div className="mt-4 flex items-center gap-2">
            <button
              type="button"
              onClick={() => setAnonymous((value) => !value)}
              className={cn(
                "rounded-full border-2 border-black px-3 py-1 text-xs font-bold",
                anonymous ? "bg-black text-white" : "bg-white text-black",
              )}
            >
              {anonymous ? VOCAB.anonimo : VOCAB.assinar}
            </button>
            {!anonymous ? (
              <p className="text-xs font-bold">
                {user ? `@${user.handle}` : "Entre no caderno para assinar"}
              </p>
            ) : null}
          </div>
        ) : (
          <p className="mt-4 text-xs font-bold">
            {user
              ? `Assinado como @${user.handle}`
              : "Versos anônimos estão desativados. Entre no caderno para publicar."}
          </p>
        )}

        {error ? <p className="mt-3 text-sm font-semibold">{error}</p> : null}

        <div className="mt-4">
          <MagneticButton onClick={() => void handlePublish()} disabled={!canPublish}>
            {isPublic ? VOCAB.soltarNoVaral : VOCAB.guardarNaGaveta}
          </MagneticButton>
        </div>
      </motion.section>

      {ready && publicPoems.length === 0 && !published ? (
        <section className="rounded-[28px] border-2 border-black bg-white p-4">
          <p className="text-sm font-bold">O varal está pronto para o primeiro verso.</p>
          <p className="mt-1 text-sm text-neutral-600">
            Escreva o seu, escolha a emoção e solte no {VOCAB.varal}.
          </p>
        </section>
      ) : null}

      {published ? (
        <section className="rounded-[28px] border-2 border-black bg-white p-4">
          <p className="text-sm font-bold">
            {published.isPublic
              ? "Verso solto no varal."
              : "Verso guardado na gaveta."}
          </p>
          <p className="mt-1 text-sm text-neutral-600">
            Quer levar esse sorriso para os Stories?
          </p>
          <button
            type="button"
            onClick={() => openStory(published)}
            className="mt-3 inline-flex h-11 items-center rounded-full bg-black px-4 text-sm font-bold text-white"
          >
            Gerar Card para Stories
          </button>
        </section>
      ) : null}

      <Sheet open={authOpen} onOpenChange={setAuthOpen}>
        <SheetContent>
          <SheetTitle>Abra seu Meu Caderno</SheetTitle>
          <SheetDescription>
            Para guardar um verso só pra você, crie a conta em 5 segundos.
          </SheetDescription>
          <div className="mt-4">
            <AuthCard
              compact
              onSuccess={() => {
                setAuthOpen(false);
                setIsPublic(false);
              }}
            />
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
}
