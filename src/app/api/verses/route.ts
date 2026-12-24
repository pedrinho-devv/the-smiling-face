import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import {
  getActorKey,
  getSessionUser,
  VISITOR_COOKIE,
  visitorCookieOptions,
} from "@/lib/auth";
import { getSql, hasDatabase } from "@/lib/db";
import { getSiteSettings } from "@/lib/site-settings";
import type { VerseScope } from "@/lib/types";
import { dbEmotion, listVerses, mapVerse, withAuthorProfile, type VerseRow } from "@/lib/verses";
import { VOCAB } from "@/lib/vocabulary";

export const runtime = "nodejs";

function parseScope(value: string | null): VerseScope {
  if (value === "mine" || value === "all" || value === "public") return value;
  return "public";
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const scope = parseScope(url.searchParams.get("scope"));
  const emotion = url.searchParams.get("emotion");
  const q = url.searchParams.get("q");

  if (!hasDatabase()) {
    return NextResponse.json({ verses: [], fallback: true });
  }

  const user = await getSessionUser();
  if (scope === "mine" && !user) {
    return NextResponse.json({ error: "Entre no Meu Caderno para ver seus versos." }, { status: 401 });
  }

  const actor = await getActorKey();
  const verses = await listVerses({
    scope,
    emotion,
    q,
    userId: user?.id ?? null,
    actorKey: actor.actorKey,
  });
  const response = NextResponse.json({ verses });
  if (actor.createdVisitor && actor.visitorId) {
    response.cookies.set(VISITOR_COOKIE, actor.visitorId, visitorCookieOptions());
  }
  return response;
}

export async function POST(request: Request) {
  if (!hasDatabase()) {
    return NextResponse.json(
      { error: "Sem banco agora. O verso fica guardado neste aparelho.", fallback: true },
      { status: 503 },
    );
  }

  let body: {
    content?: string;
    emotion?: string;
    isPublic?: boolean;
    isAnonymous?: boolean;
    promptText?: string;
  };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: "Não consegui ler esse verso." }, { status: 400 });
  }

  const content = (body.content ?? "").trim();
  const emotion = dbEmotion(body.emotion ?? "");
  const isPublic = body.isPublic !== false;
  const isAnonymous = Boolean(body.isAnonymous);
  const promptText = (body.promptText ?? "").trim().slice(0, 240);

  if (content.length < 3 || content.length > 500) {
    return NextResponse.json({ error: "O verso precisa ter entre 3 e 500 letras." }, { status: 400 });
  }
  if (!emotion) {
    return NextResponse.json({ error: "Escolha uma das 6 emoções." }, { status: 400 });
  }

  const user = await getSessionUser();
  if (!isPublic && !user) {
    return NextResponse.json(
      { error: "Para guardar na gaveta, abra seu Meu Caderno. Leva 5 segundos." },
      { status: 401 },
    );
  }

  const settings = await getSiteSettings();
  const willBeAnonymous = isAnonymous || !user;
  if (!settings.allowAnonymous && willBeAnonymous) {
    return NextResponse.json(
      {
        error:
          "Versos anônimos estão desativados no momento. Entre no Meu Caderno para assinar o seu.",
      },
      { status: 403 },
    );
  }

  const sql = getSql();
  if (!sql) {
    return NextResponse.json({ error: "Banco indisponível.", fallback: true }, { status: 503 });
  }

  const id = randomUUID();
  const authorHandle = willBeAnonymous ? null : user?.handle ?? null;
  const rows = (await sql`
    INSERT INTO verses (
      id, user_id, author_handle, is_anonymous, is_public, emotion, prompt_text, content
    ) VALUES (
      ${id},
      ${user?.id ?? null},
      ${authorHandle},
      ${willBeAnonymous},
      ${isPublic},
      ${emotion},
      ${promptText},
      ${content}
    )
    RETURNING *
  `) as VerseRow[];

  const verse = mapVerse(
    withAuthorProfile(
      { ...rows[0], my_reactions: [] },
      user && !isAnonymous
        ? {
            displayName: user.displayName,
            avatarUrl: user.avatarUrl,
            avatarColor: user.avatarColor,
          }
        : null,
    ),
    user?.id ?? null,
  );

  return NextResponse.json({
    verse: {
      ...verse,
      author: verse.isAnonymous ? VOCAB.anonimo : verse.author,
    },
  });
}
