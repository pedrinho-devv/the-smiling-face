"use client";

import Link from "next/link";
import { Suspense, useMemo, useRef, useState } from "react";
import { Camera, Shield, Sparkles, Trash2 } from "lucide-react";
import { AppHeader } from "@/components/app-header";
import { AuthCard } from "@/components/auth-card";
import { CadernoAuthNotice } from "@/components/caderno-auth-notice";
import { EmptyVerses } from "@/components/empty-verses";
import { ProfileAvatar } from "@/components/profile-avatar";
import { SmilingFace } from "@/components/smiling-face";
import { Input } from "@/components/ui/input";
import { useApp } from "@/components/app-provider";
import { useStory } from "@/components/story-provider";
import { fileToAvatarDataUrl } from "@/lib/crop-avatar";
import { AVATAR_COLORS, EMOTIONS, emotionFromColor } from "@/lib/emotions";
import { formatRelativeTime } from "@/lib/relative-time";
import { VOCAB } from "@/lib/vocabulary";
import { cn } from "@/lib/utils";

type Filter = "todos" | "varal" | "privado";

export function CadernoScreen() {
  const { user, myPoems, logout, updateProfile, setVisibility, deletePoem } =
    useApp();
  const { openStory } = useStory();
  const [filter, setFilter] = useState<Filter>("todos");
  const visible = useMemo(() => {
    if (filter === "varal") return myPoems.filter((poem) => poem.isPublic);
    if (filter === "privado") return myPoems.filter((poem) => !poem.isPublic);
    return myPoems;
  }, [filter, myPoems]);

  return (
    <div className={user ? "space-y-5" : "space-y-4"}>
      <AppHeader
        title={VOCAB.caderno}
        kicker={user ? `@${user.handle}` : "sua conta poética"}
      />
      <CadernoNoticeSlot />
      {!user ? (
        <AuthCard />
      ) : (
        <>
          <ProfileEditor
            key={user.id}
            user={user}
            onSave={updateProfile}
            onLogout={logout}
          />

          {user.isAdmin ? (
            <Link
              href="/admin"
              className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-full border-2 border-black bg-[#111] text-sm font-bold text-white shadow-[4px_4px_0_#FFD400]"
            >
              <Shield className="h-4 w-4" />
              Painel Adm
            </Link>
          ) : null}

          <div className="grid grid-cols-3 gap-2 rounded-full border-2 border-black bg-white p-1">
            {(
              [
                ["todos", VOCAB.todos],
                ["varal", VOCAB.noVaral],
                ["privado", VOCAB.soPraMim],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setFilter(id)}
                className={cn(
                  "h-10 rounded-full text-[11px] font-extrabold",
                  filter === id ? "bg-black text-white" : "text-black",
                )}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="space-y-3">
            {visible.length === 0 ? (
              myPoems.length === 0 ? (
                <EmptyVerses
                  title="Seu caderno ainda está em branco."
                  description="Escreva o primeiro verso em Hoje. Ele pode ir para o Varal ou ficar só pra você, na Gaveta."
                />
              ) : (
                <p className="text-sm text-neutral-600">Nenhum verso nesse filtro ainda.</p>
              )
            ) : (
              visible.map((poem) => {
                const meta = EMOTIONS[poem.emotion];
                return (
                  <article
                    key={poem.id}
                    className="rounded-[22px] border-2 border-black bg-white p-4"
                  >
                    <div className="mb-3 flex items-center gap-3">
                      <ProfileAvatar
                        src={poem.isAnonymous ? null : poem.authorAvatarUrl ?? user.avatarUrl}
                        color={poem.authorAvatarColor ?? user.avatarColor}
                        name={poem.isAnonymous ? null : user.displayName}
                        anonymous={poem.isAnonymous}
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
                          {poem.isAnonymous ? VOCAB.anonimo : `@${user.handle}`}
                        </p>
                      </div>
                    </div>
                    <p className="whitespace-pre-wrap font-serif text-lg leading-snug">
                      {poem.text}
                    </p>
                    <p className="mt-2 text-xs font-semibold text-neutral-500">
                      {poem.isPublic ? VOCAB.abertoNoVaral : VOCAB.soPraMim} ·{" "}
                      {formatRelativeTime(poem.createdAt)}
                    </p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => void setVisibility(poem.id, !poem.isPublic)}
                        className="inline-flex h-9 items-center rounded-full border-2 border-black bg-[#FFD400] px-3 text-xs font-bold"
                      >
                        {poem.isPublic ? VOCAB.tornarPrivado : VOCAB.soltarNoVaral}
                      </button>
                      <button
                        type="button"
                        onClick={() => openStory(poem)}
                        className="inline-flex h-9 items-center gap-1 rounded-full border-2 border-black bg-white px-3 text-xs font-bold"
                      >
                        <Sparkles className="h-3.5 w-3.5" />
                        {VOCAB.story}
                      </button>
                      <button
                        type="button"
                        onClick={() => void deletePoem(poem.id)}
                        className="inline-flex h-9 items-center gap-1 rounded-full border-2 border-black bg-white px-3 text-xs font-bold"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        {VOCAB.apagar}
                      </button>
                    </div>
                  </article>
                );
              })
            )}
          </div>
        </>
      )}
    </div>
  );
}

function CadernoNoticeSlot() {
  return (
    <Suspense fallback={null}>
      <CadernoAuthNotice />
    </Suspense>
  );
}

function ProfileEditor({
  user,
  onSave,
  onLogout,
}: {
  user: NonNullable<ReturnType<typeof useApp>["user"]>;
  onSave: ReturnType<typeof useApp>["updateProfile"];
  onLogout: ReturnType<typeof useApp>["logout"];
}) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [bio, setBio] = useState(user.bio);
  const [displayName, setDisplayName] = useState(user.displayName);
  const [handle, setHandle] = useState(user.handle);
  const [avatarColor, setAvatarColor] = useState(user.avatarColor);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(user.avatarUrl);
  const [saving, setSaving] = useState(false);
  const [photoBusy, setPhotoBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  function openPicker() {
    fileRef.current?.click();
  }

  async function onPickPhoto(file: File | undefined) {
    if (!file) return;
    setPhotoBusy(true);
    setError(null);
    try {
      const next = await fileToAvatarDataUrl(file);
      setAvatarUrl(next);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Não consegui usar essa foto.");
    } finally {
      setPhotoBusy(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  async function saveProfile() {
    setSaving(true);
    setError(null);
    setToast(null);
    const result = await onSave({
      displayName,
      handle,
      bio,
      avatarColor,
      avatarUrl,
    });
    setSaving(false);
    if (!result.ok) {
      setError(result.error ?? "Não consegui guardar o perfil agora.");
      return;
    }
    setToast("Perfil atualizado!");
  }

  return (
    <section className="rounded-[28px] border-2 border-black bg-white p-4 shadow-[6px_6px_0_#111]">
      <div className="flex items-start gap-3">
        <button
          type="button"
          onClick={openPicker}
          className="relative shrink-0"
          aria-label={avatarUrl ? "Trocar foto" : "Colocar foto"}
        >
          <ProfileAvatar
            src={avatarUrl}
            color={avatarColor}
            name={displayName || handle}
            size="lg"
          />
          <span className="absolute -bottom-1 -right-1 flex h-8 w-8 items-center justify-center rounded-full border-2 border-black bg-[#FFD400]">
            <Camera className="h-4 w-4" />
          </span>
        </button>
        <div className="min-w-0 flex-1">
          <p className="text-lg font-extrabold">Seu caderno</p>
          <p className="text-xs font-semibold text-neutral-500">
            {user.publicVerseCount} no varal · {user.privateVerseCount} só pra mim
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={openPicker}
              disabled={photoBusy}
              className="inline-flex h-9 items-center rounded-full border-2 border-black bg-[#FFD400] px-3 text-xs font-bold disabled:opacity-60"
            >
              {photoBusy ? "Preparando..." : avatarUrl ? "Trocar foto" : "Colocar foto"}
            </button>
            {avatarUrl ? (
              <button
                type="button"
                onClick={() => setAvatarUrl(null)}
                className="inline-flex h-9 items-center rounded-full border-2 border-black bg-white px-3 text-xs font-bold"
              >
                Remover foto
              </button>
            ) : null}
          </div>
        </div>
      </div>

      <input
        ref={fileRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="hidden"
        onChange={(event) => void onPickPhoto(event.target.files?.[0])}
      />

      <label className="mt-4 block text-xs font-bold uppercase tracking-wide">
        Nome
        <Input
          value={displayName}
          onChange={(event) => setDisplayName(event.target.value.slice(0, 50))}
          aria-label="Nome"
          className="mt-1"
        />
      </label>
      <label className="mt-3 block text-xs font-bold uppercase tracking-wide">
        @usuário
        <Input
          value={handle}
          onChange={(event) => setHandle(event.target.value.replace(/^@/, "").toLowerCase())}
          aria-label="Usuário"
          autoCapitalize="none"
          autoCorrect="off"
          className="mt-1"
        />
      </label>
      <label className="mt-3 block text-xs font-bold uppercase tracking-wide">
        Bio
        <textarea
          value={bio}
          onChange={(event) => setBio(event.target.value.slice(0, 160))}
          placeholder="Uma bio curta"
          className="mt-1 min-h-[72px] w-full resize-none rounded-[18px] border-2 border-black bg-[#FAF7F2] p-3 text-sm font-medium normal-case tracking-normal outline-none"
        />
      </label>
      <div className="mt-3">
        <p className="mb-2 text-xs font-bold uppercase tracking-wide">Cor do caderno</p>
        <div className="flex flex-wrap gap-2">
          {AVATAR_COLORS.map((color) => (
            <button
              key={color}
              type="button"
              aria-label={`Mascote ${emotionFromColor(color)}`}
              onClick={() => setAvatarColor(color)}
              className={cn(
                "group flex h-10 w-10 items-center justify-center rounded-full border-2 border-black",
                avatarColor === color ? "shadow-[3px_3px_0_#111]" : "",
              )}
              style={{ background: color }}
            >
              <SmilingFace
                emotion={emotionFromColor(color)}
                decorative
                plate
                className="h-8 w-8"
              />
            </button>
          ))}
        </div>
      </div>
      {error ? <p className="mt-3 text-sm font-semibold text-[#FF5B5B]">{error}</p> : null}
      {toast ? (
        <p
          role="status"
          className="mt-3 rounded-[18px] border-2 border-black bg-[#FFD400] px-3 py-2 text-sm font-bold"
        >
          {toast}
        </p>
      ) : null}
      <div className="mt-4 flex gap-2">
        <button
          type="button"
          onClick={() => void saveProfile()}
          disabled={saving}
          className="inline-flex h-11 flex-1 items-center justify-center rounded-full bg-black text-sm font-bold text-white disabled:opacity-60"
        >
          {saving ? "Salvando..." : "Salvar alterações"}
        </button>
        <button
          type="button"
          onClick={() => void onLogout()}
          className="inline-flex h-11 items-center justify-center rounded-full border-2 border-black bg-white px-4 text-sm font-bold"
        >
          {VOCAB.sair}
        </button>
      </div>
    </section>
  );
}
