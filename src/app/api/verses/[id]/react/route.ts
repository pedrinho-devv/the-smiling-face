import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import {
  getActorKey,
  VISITOR_COOKIE,
  visitorCookieOptions,
} from "@/lib/auth";
import { getSql, hasDatabase } from "@/lib/db";
import { REACTION_KINDS, type ReactionKind } from "@/lib/types";
import { getVerseById, mapVerse, reactionColumn, type VerseRow } from "@/lib/verses";

export const runtime = "nodejs";

type RouteContext = { params: Promise<{ id: string }> };

function isKind(value: string): value is ReactionKind {
  return (REACTION_KINDS as readonly string[]).includes(value);
}

export async function POST(request: Request, context: RouteContext) {
  if (!hasDatabase()) {
    return NextResponse.json({ error: "Sem banco agora.", fallback: true }, { status: 503 });
  }

  let body: { kind?: string };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: "Não consegui ler essa reação." }, { status: 400 });
  }

  const kind = body.kind ?? "";
  if (!isKind(kind)) {
    return NextResponse.json({ error: "Essa reação não existe por aqui." }, { status: 400 });
  }

  const { id } = await context.params;
  const verse = await getVerseById(id);
  if (!verse) {
    return NextResponse.json({ error: "Esse verso já saiu do varal." }, { status: 404 });
  }

  const actor = await getActorKey();
  if (!verse.is_public && verse.user_id !== actor.user?.id) {
    return NextResponse.json({ error: "Esse verso é só de quem escreveu." }, { status: 403 });
  }

  const sql = getSql();
  if (!sql) {
    return NextResponse.json({ error: "Banco indisponível.", fallback: true }, { status: 503 });
  }

  const existing = await sql`
    SELECT id FROM verse_reactions
    WHERE verse_id = ${id} AND actor_key = ${actor.actorKey} AND kind = ${kind}
    LIMIT 1
  `;

  const active = existing.length === 0;
  const column = reactionColumn(kind);

  if (active) {
    await sql`
      INSERT INTO verse_reactions (id, verse_id, actor_key, kind)
      VALUES (${randomUUID()}, ${id}, ${actor.actorKey}, ${kind})
      ON CONFLICT (verse_id, actor_key, kind) DO NOTHING
    `;
  } else {
    await sql`
      DELETE FROM verse_reactions
      WHERE verse_id = ${id} AND actor_key = ${actor.actorKey} AND kind = ${kind}
    `;
  }

  // Column names come from a fixed allow-list in reactionColumn().
  const updated = (await sql.query(
    `UPDATE verses
     SET ${column} = GREATEST(0, ${column} + $1)
     WHERE id = $2
     RETURNING *`,
    [active ? 1 : -1, id],
  )) as VerseRow[];

  const reactions = (await sql`
    SELECT kind FROM verse_reactions
    WHERE verse_id = ${id} AND actor_key = ${actor.actorKey}
  `) as { kind: string }[];

  const response = NextResponse.json({
    active,
    kind,
    verse: mapVerse(
      { ...updated[0], my_reactions: reactions.map((row) => row.kind) },
      actor.user?.id ?? null,
    ),
    counts: {
      smilesCount: updated[0].smiles_count,
      whisperTouched: updated[0].whisper_touched,
      whisperSame: updated[0].whisper_same,
      whisperSaved: updated[0].whisper_saved,
    },
  });

  if (actor.createdVisitor && actor.visitorId) {
    response.cookies.set(VISITOR_COOKIE, actor.visitorId, visitorCookieOptions());
  }

  return response;
}
