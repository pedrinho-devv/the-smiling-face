"use client";

import { useEffect, useState } from "react";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  deleteAdminVerse,
  fetchAdminVerses,
  patchAdminVerse,
} from "@/lib/admin-api";
import { EMOTION_LIST, EMOTIONS, isEmotionId } from "@/lib/emotions";
import type { AdminVerse } from "@/lib/types";
import { cn } from "@/lib/utils";

export function VersesPanel() {
  const [q, setQ] = useState("");
  const [visibility, setVisibility] = useState("all");
  const [emotion, setEmotion] = useState("all");
  const [verses, setVerses] = useState<AdminVerse[]>([]);
  const [total, setTotal] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState<AdminVerse | null>(null);
  const [pendingDelete, setPendingDelete] = useState<AdminVerse | null>(null);

  async function load() {
    const result = await fetchAdminVerses({ q, visibility, emotion, limit: 50 });
    if (!result.ok) {
      setError(result.error ?? "Não consegui carregar os versos.");
      return;
    }
    setError(null);
    setVerses(result.verses ?? []);
    setTotal(result.total ?? 0);
  }

  useEffect(() => {
    let cancelled = false;
    void fetchAdminVerses({ q, visibility, emotion, limit: 50 }).then((result) => {
      if (cancelled) return;
      if (!result.ok) {
        setError(result.error ?? "Não consegui carregar os versos.");
        return;
      }
      setError(null);
      setVerses(result.verses ?? []);
      setTotal(result.total ?? 0);
    });
    return () => {
      cancelled = true;
    };
    // Search text is applied by the Buscar button.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visibility, emotion]);

  return (
    <div className="space-y-4">
      <div className="grid gap-2 md:grid-cols-[1fr_auto_auto_auto]">
        <Input
          value={q}
          onChange={(event) => setQ(event.target.value)}
          placeholder="Buscar verso, @ ou nome"
          aria-label="Buscar versos"
        />
        <select
          value={visibility}
          onChange={(event) => setVisibility(event.target.value)}
          className="h-12 rounded-full border-2 border-black bg-white px-4 text-sm font-bold"
        >
          <option value="all">Todos</option>
          <option value="public">Públicos</option>
          <option value="private">Privados</option>
        </select>
        <select
          value={emotion}
          onChange={(event) => setEmotion(event.target.value)}
          className="h-12 rounded-full border-2 border-black bg-white px-4 text-sm font-bold"
        >
          <option value="all">Emoções</option>
          {EMOTION_LIST.map((item) => (
            <option key={item.id} value={item.id}>
              {item.label}
            </option>
          ))}
        </select>
        <button
          type="button"
          onClick={() => void load()}
          className="h-12 rounded-full bg-black px-4 text-sm font-bold text-white"
        >
          Buscar
        </button>
      </div>

      <p className="text-xs font-bold text-neutral-500">{total} versos</p>
      {error ? <p className="text-sm font-semibold text-[#FF5B5B]">{error}</p> : null}

      <div className="space-y-3">
        {verses.map((verse) => {
          const meta = isEmotionId(verse.emotion) ? EMOTIONS[verse.emotion] : null;
          return (
            <article
              key={verse.id}
              className="rounded-[22px] border-2 border-black bg-white p-4"
            >
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className="rounded-full px-2 py-0.5 text-[11px] font-extrabold"
                  style={{ background: meta?.color ?? "#eee", color: meta?.ink ?? "#111" }}
                >
                  {meta?.label ?? verse.emotion}
                </span>
                <span className="text-[11px] font-bold text-neutral-500">
                  {verse.isPublic ? "Público" : "Privado"} ·{" "}
                  {verse.isAnonymous ? "Anônimo" : verse.authorHandle ? `@${verse.authorHandle}` : "Sem @"}
                </span>
              </div>
              <p className="mt-2 whitespace-pre-wrap font-serif text-lg leading-snug">
                {verse.content}
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setEditing(verse)}
                  className="h-9 rounded-full border-2 border-black bg-[#FFD400] px-3 text-xs font-bold"
                >
                  Editar
                </button>
                <button
                  type="button"
                  onClick={() =>
                    void patchAdminVerse(verse.id, { isPublic: !verse.isPublic }).then(() => load())
                  }
                  className="h-9 rounded-full border-2 border-black bg-white px-3 text-xs font-bold"
                >
                  {verse.isPublic ? "Tornar privado" : "Tornar público"}
                </button>
                <button
                  type="button"
                  onClick={() => setPendingDelete(verse)}
                  className="h-9 rounded-full border-2 border-black bg-white px-3 text-xs font-bold"
                >
                  Apagar
                </button>
              </div>
            </article>
          );
        })}
      </div>

      {editing ? (
        <VerseEditor
          key={editing.id}
          verse={editing}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            void load();
          }}
        />
      ) : null}

      <Dialog open={Boolean(pendingDelete)} onOpenChange={() => setPendingDelete(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Apagar este verso?</DialogTitle>
            <DialogDescription>
              Essa ação remove o verso e as reações. Não dá para desfazer.
            </DialogDescription>
          </DialogHeader>
          <button
            type="button"
            onClick={() => {
              if (!pendingDelete) return;
              void deleteAdminVerse(pendingDelete.id).then(() => {
                setPendingDelete(null);
                void load();
              });
            }}
            className="h-11 rounded-full bg-[#FF5B5B] text-sm font-bold text-white"
          >
            Apagar verso
          </button>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function VerseEditor({
  verse,
  onClose,
  onSaved,
}: {
  verse: AdminVerse;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [content, setContent] = useState(verse.content);
  const [emotion, setEmotion] = useState(verse.emotion);
  const [isPublic, setIsPublic] = useState(verse.isPublic);
  const [isAnonymous, setIsAnonymous] = useState(verse.isAnonymous);
  const [error, setError] = useState<string | null>(null);

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="w-[min(92vw,520px)]">
        <DialogHeader>
          <DialogTitle>Editar verso</DialogTitle>
          <DialogDescription>Altere o texto, a emoção e a visibilidade.</DialogDescription>
        </DialogHeader>
        <textarea
          value={content}
          onChange={(event) => setContent(event.target.value.slice(0, 500))}
          className="min-h-[140px] w-full rounded-[18px] border-2 border-black bg-white p-3 font-serif text-base outline-none"
        />
        <div className="grid grid-cols-4 gap-2">
          {EMOTION_LIST.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setEmotion(item.id)}
              className={cn(
                "rounded-2xl border-2 border-black px-1 py-2 text-[10px] font-extrabold leading-tight sm:px-2 sm:text-[11px]",
                emotion === item.id ? "shadow-[3px_3px_0_#111]" : "",
              )}
              style={{ background: item.color, color: item.ink }}
            >
              {item.label}
            </button>
          ))}
        </div>
        <label className="flex items-center gap-2 text-sm font-bold">
          <input
            type="checkbox"
            checked={isPublic}
            onChange={(event) => setIsPublic(event.target.checked)}
          />
          Público no Varal
        </label>
        <label className="flex items-center gap-2 text-sm font-bold">
          <input
            type="checkbox"
            checked={isAnonymous}
            onChange={(event) => setIsAnonymous(event.target.checked)}
          />
          Anônimo
        </label>
        {error ? <p className="text-sm font-semibold text-[#FF5B5B]">{error}</p> : null}
        <button
          type="button"
          onClick={() => {
            void patchAdminVerse(verse.id, {
              content,
              emotion,
              isPublic,
              isAnonymous,
            }).then((result) => {
              if (!result.ok) {
                setError(result.error ?? "Não consegui salvar.");
                return;
              }
              onSaved();
            });
          }}
          className="h-11 rounded-full bg-black text-sm font-bold text-white"
        >
          Salvar verso
        </button>
      </DialogContent>
    </Dialog>
  );
}
