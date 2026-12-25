import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import {
  getActorKey,
  getSessionUser,
  VISITOR_COOKIE,
  visitorCookieOptions,
} from "@/lib/auth";
import { ensureVerseSchema, getSql, hasDatabase } from "@/lib/db";
import {
  asBoolean,
  asOptionalString,
  asTrimmedString,
  jsonError,
  readJsonObject,
  rejectCrossOrigin,
} from "@/lib/http";
import { enforceRateLimit } from "@/lib/rate-limit";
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

  if (emotion && emotion.length > 24) {
    return jsonError("Essa emoção não existe por aqui.", 400);
  }
  if (q && q.length > 80) {
    return jsonError("A busca pode ter até 80 letras.", 400);
  }

  if (!hasDatabase()) {
    return NextResponse.json({ verses: [], fallback: true });
  }

  const user = await getSessionUser();
  if (scope === "mine" && !user) {
    return jsonError("Entre no Meu Caderno para ver seus versos.", 401);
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
  const csrf = rejectCrossOrigin(request);
  if (csrf) return csrf;

  const limited = enforceRateLimit(request, "verses-create", 20, 10 * 60 * 1000);
  if (limited) return limited;

  if (!hasDatabase()) {
    return NextResponse.json(
      { error: "Sem banco agora. O verso fica guardado neste aparelho.", fallback: true },
      { status: 503 },
    );
  }

  const parsed = await readJsonObject(request);
  if (!parsed.ok) return jsonError("Não consegui ler esse verso.", 400);

  const content = asTrimmedString(parsed.body.content, 500);
  const emotionRaw = asTrimmedString(parsed.body.emotion, 24);
  const promptText = asOptionalString(parsed.body.promptText, 240);
  const isPublicValue = parsed.body.isPublic === undefined ? true : asBoolean(parsed.body.isPublic);
  const isAnonymousValue =
    parsed.body.isAnonymous === undefined ? false : asBoolean(parsed.body.isAnonymous);

  if (content === null || emotionRaw === null || promptText === null) {
    return jsonError("Não consegui ler esse verso.", 400);
  }
  if (isPublicValue === null || isAnonymousValue === null) {
    return jsonError("Não consegui ler esse verso.", 400);
  }

  const emotion = dbEmotion(emotionRaw);
  const isPublic = isPublicValue;
  const isAnonymous = isAnonymousValue;

  if (content.length < 3 || content.length > 500) {
    return jsonError("O verso precisa ter entre 3 e 500 letras.", 400);
  }
  if (!emotion) {
    return jsonError("Escolha uma das 8 emoções.", 400);
  }

  const user = await getSessionUser();
  if (!isPublic && !user) {
    return jsonError("Para guardar na gaveta, abra seu Meu Caderno. Leva 5 segundos.", 401);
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
    return jsonError("Banco indisponível.", 503, { fallback: true });
  }

  await ensureVerseSchema();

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
