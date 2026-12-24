"use client";

import { useEffect, useState } from "react";
import { SpeechBubble } from "@/components/speech-bubble";
import { SmilingFace } from "@/components/smiling-face";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
} from "@/components/ui/sheet";
import { fetchPublicCaderno } from "@/lib/api";
import { emotionFromColor } from "@/lib/emotions";
import type { Poem } from "@/lib/types";
import { VOCAB } from "@/lib/vocabulary";

export function CadernoSheet({
  handle,
  onClose,
}: {
  handle: string | null;
  onClose: () => void;
}) {
  return (
    <Sheet open={Boolean(handle)} onOpenChange={(open) => !open && onClose()}>
      <SheetContent>
        {handle ? <CadernoSheetBody key={handle} handle={handle} /> : null}
      </SheetContent>
    </Sheet>
  );
}

function CadernoSheetBody({ handle }: { handle: string }) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [profile, setProfile] = useState<{
    handle: string;
    displayName: string;
    bio: string;
    avatarColor: string;
  } | null>(null);
  const [verses, setVerses] = useState<Poem[]>([]);

  useEffect(() => {
    let cancelled = false;
    void fetchPublicCaderno(handle).then((result) => {
      if (cancelled) return;
      setLoading(false);
      if (!result.ok || !result.user) {
        setError(result.error ?? "Esse caderno ainda não abriu.");
        setProfile(null);
        setVerses([]);
        return;
      }
      setProfile(result.user);
      setVerses(result.verses ?? []);
    });
    return () => {
      cancelled = true;
    };
  }, [handle]);

  return (
    <>
      <SheetTitle>{VOCAB.cadernoDe(handle)}</SheetTitle>
      <SheetDescription>
        Só os versos abertos no varal aparecem aqui.
      </SheetDescription>
      {loading ? (
        <p className="mt-4 text-sm text-neutral-500">Abrindo o caderno...</p>
      ) : error ? (
        <p className="mt-4 text-sm text-neutral-600">{error}</p>
      ) : profile ? (
        <div className="mt-4 space-y-4 overflow-y-auto pb-6">
          <div className="flex items-center gap-3 rounded-[24px] border-2 border-black bg-white p-3">
            <div
              className="flex h-16 w-16 items-center justify-center rounded-full"
              style={{ background: `${profile.avatarColor}55` }}
            >
              <SmilingFace
                emotion={emotionFromColor(profile.avatarColor)}
                className="h-16 w-16"
                glow
              />
            </div>
            <div>
              <p className="text-lg font-extrabold">{profile.displayName}</p>
              <p className="text-xs font-semibold text-neutral-500">@{profile.handle}</p>
              {profile.bio ? (
                <p className="mt-1 text-sm text-neutral-700">{profile.bio}</p>
              ) : null}
            </div>
          </div>
          {verses.length === 0 ? (
            <p className="text-sm leading-relaxed text-neutral-600">
              Esse caderno ainda não tem versos abertos no varal.
            </p>
          ) : (
            verses.map((poem, index) => (
              <SpeechBubble key={poem.id} poem={poem} index={index} />
            ))
          )}
        </div>
      ) : null}
    </>
  );
}
