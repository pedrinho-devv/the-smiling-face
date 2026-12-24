"use client";

import { useState } from "react";
import { GoogleMark } from "@/components/google-mark";
import { SmilingFace } from "@/components/smiling-face";
import { Input } from "@/components/ui/input";
import { useApp } from "@/components/app-provider";
import { AVATAR_COLORS, emotionFromColor } from "@/lib/emotions";
import { VOCAB } from "@/lib/vocabulary";
import { cn } from "@/lib/utils";

export function AuthCard({
  onSuccess,
  compact = false,
}: {
  onSuccess?: () => void;
  compact?: boolean;
}) {
  const { register, login, settings } = useApp();
  const [tab, setTab] = useState<"criar" | "entrar">("criar");
  const activeTab = settings.allowRegistrations ? tab : "entrar";
  const [handle, setHandle] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [bio, setBio] = useState("");
  const [avatarColor, setAvatarColor] = useState<string>(AVATAR_COLORS[0]);
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setPending(true);
    setError(null);
    const result =
      activeTab === "criar"
        ? await register({ handle, displayName, password, bio, avatarColor })
        : await login({ handle, password });
    setPending(false);
    if (!result.ok) {
      setError(result.error ?? "Não deu para abrir o caderno agora.");
      return;
    }
    onSuccess?.();
  }

  return (
    <section
      className={cn(
        "rounded-[28px] border-2 border-black bg-white p-4 shadow-[6px_6px_0_#111]",
        compact ? "" : "mt-2",
      )}
    >
      <div className="mb-4 flex items-center gap-3">
        <div
          className="flex h-14 w-14 items-center justify-center rounded-full"
          style={{ background: `${avatarColor}55` }}
        >
          <SmilingFace
            emotion={emotionFromColor(avatarColor)}
            className="h-14 w-14"
            glow
          />
        </div>
        <div>
          <p className="text-lg font-extrabold">{VOCAB.caderno}</p>
          <p className="text-xs font-semibold text-neutral-500">
            Leva 5 segundos: @handle, nome e senha.
          </p>
        </div>
      </div>

      <a
        href="/api/auth/google"
        className="mb-4 inline-flex h-12 w-full items-center justify-center gap-2 rounded-full border-2 border-black bg-white text-sm font-extrabold shadow-[3px_3px_0_#111] transition-transform active:translate-x-[1px] active:translate-y-[1px] active:shadow-none"
      >
        <GoogleMark className="h-5 w-5" />
        {VOCAB.continuarComGoogle}
      </a>

      <div className="mb-4 flex items-center gap-3">
        <span className="h-px flex-1 bg-black/15" />
        <p className="text-[11px] font-bold uppercase tracking-wide text-neutral-500">
          ou com @usuario e senha
        </p>
        <span className="h-px flex-1 bg-black/15" />
      </div>

      {settings.allowRegistrations ? (
        <div className="mb-4 grid grid-cols-2 gap-2 rounded-full border-2 border-black bg-[#FAF7F2] p-1">
          <button
            type="button"
            onClick={() => {
              setTab("criar");
              setError(null);
            }}
            className={cn(
              "h-10 rounded-full text-sm font-extrabold",
              activeTab === "criar" ? "bg-black text-white" : "text-black",
            )}
          >
            {VOCAB.criarConta}
          </button>
          <button
            type="button"
            onClick={() => {
              setTab("entrar");
              setError(null);
            }}
            className={cn(
              "h-10 rounded-full text-sm font-extrabold",
              activeTab === "entrar" ? "bg-black text-white" : "text-black",
            )}
          >
            {VOCAB.entrar}
          </button>
        </div>
      ) : (
        <p className="mb-4 rounded-[18px] border-2 border-black bg-[#FAF7F2] px-3 py-2 text-xs font-bold">
          Os cadastros estão fechados. Se você já tem conta, entre abaixo.
        </p>
      )}

      <form className="space-y-3" onSubmit={(event) => void handleSubmit(event)}>
        <Input
          value={handle}
          onChange={(event) => setHandle(event.target.value)}
          placeholder={activeTab === "entrar" ? "@ ou e-mail" : "@handle"}
          autoCapitalize="none"
          autoCorrect="off"
          aria-label="Handle"
        />
        {activeTab === "criar" ? (
          <>
            <Input
              value={displayName}
              onChange={(event) => setDisplayName(event.target.value)}
              placeholder="Seu nome"
              aria-label="Nome"
            />
            <Input
              value={bio}
              onChange={(event) => setBio(event.target.value)}
              placeholder="Bio curta, se quiser"
              aria-label="Bio"
            />
            <div>
              <p className="mb-2 text-xs font-bold uppercase tracking-wide">
                Rostinho
              </p>
              <div className="flex flex-wrap gap-2">
                {AVATAR_COLORS.map((color) => (
                  <button
                    key={color}
                    type="button"
                    aria-label={`Mascote ${emotionFromColor(color)}`}
                    onClick={() => setAvatarColor(color)}
                    className={cn(
                      "group flex h-11 w-11 items-center justify-center rounded-full border-2 border-black",
                      avatarColor === color ? "shadow-[3px_3px_0_#111]" : "",
                    )}
                    style={{ background: color }}
                  >
                    <SmilingFace
                      emotion={emotionFromColor(color)}
                      decorative
                      plate
                      className="h-9 w-9"
                    />
                  </button>
                ))}
              </div>
            </div>
          </>
        ) : null}
        <Input
          type="password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          placeholder="Senha com pelo menos 8 caracteres"
          minLength={activeTab === "criar" ? 8 : undefined}
          maxLength={activeTab === "criar" ? 128 : undefined}
          aria-label="Senha"
        />
        {error ? <p className="text-sm font-semibold text-[#FF5B5B]">{error}</p> : null}
        <button
          type="submit"
          disabled={pending}
          className="inline-flex h-12 w-full items-center justify-center rounded-full bg-black text-sm font-bold text-white disabled:opacity-60"
        >
          {pending ? "Abrindo..." : activeTab === "criar" ? VOCAB.criarConta : VOCAB.entrar}
        </button>
      </form>
    </section>
  );
}
