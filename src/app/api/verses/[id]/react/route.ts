import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import {
  getActorKey,
  VISITOR_COOKIE,
  visitorCookieOptions,
} from "@/lib/auth";
import { getSql, hasDatabase } from "@/lib/db";
import { asTrimmedString, jsonError, readJsonObject, rejectCrossOrigin } from "@/lib/http";
import { REACTION_KINDS, type ReactionKind } from "@/lib/types";
import { getVerseById, getVerseWithAuthor } from "@/lib/verses";

export const runtime = "nodejs";

type RouteContext = { params: Promise<{ id: string }> };

function isKind(value: string): value is ReactionKind {
  return (REACTION_KINDS as readonly string[]).includes(value);
}

function isVerseId(id: string) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
    id,
  );
}

async function bumpReactionCount(
  sql: NonNullable<ReturnType<typeof getSql>>,
  id: string,
  kind: ReactionKind,
  delta: 1 | -1,
) {
  if (kind === "smile") {
    return sql`
      UPDATE verses
      SET smiles_count = GREATEST(0, smiles_count + ${delta})
      WHERE id = ${id}
      RETURNING smiles_count, whisper_touched, whisper_same, whisper_saved
    `;
  }
  if (kind === "touched") {
    return sql`
      UPDATE verses
      SET whisper_touched = GREATEST(0, whisper_touched + ${delta})
      WHERE id = ${id}
      RETURNING smiles_count, whisper_touched, whisper_same, whisper_saved
    `;
  }
  if (kind === "same") {
    return sql`
      UPDATE verses
      SET whisper_same = GREATEST(0, whisper_same + ${delta})
      WHERE id = ${id}
      RETURNING smiles_count, whisper_touched, whisper_same, whisper_saved
    `;
  }
  return sql`
    UPDATE verses
    SET whisper_saved = GREATEST(0, whisper_saved + ${delta})
    WHERE id = ${id}
    RETURNING smiles_count, whisper_touched, whisper_same, whisper_saved
  `;
}

export async function POST(request: Request, context: RouteContext) {
  const csrf = rejectCrossOrigin(request);
  if (csrf) return csrf;

  if (!hasDatabase()) {
    return jsonError("Sem banco agora.", 503, { fallback: true });
  }

  const parsed = await readJsonObject(request);
  if (!parsed.ok) return jsonError("Não consegui ler essa reação.", 400);

  const kindRaw = asTrimmedString(parsed.body.kind, 24) ?? "";
  if (!isKind(kindRaw)) {
    return jsonError("Essa reação não existe por aqui.", 400);
  }
  const kind = kindRaw;

  const { id } = await context.params;
  if (!isVerseId(id)) {
    return jsonError("Esse verso já saiu do varal.", 404);
  }
  const verse = await getVerseById(id);
  if (!verse) {
    return jsonError("Esse verso já saiu do varal.", 404);
  }

  const actor = await getActorKey();
  if (!verse.is_public && verse.user_id !== actor.user?.id) {
    return jsonError("Esse verso já saiu do varal.", 404);
  }

  const sql = getSql();
  if (!sql) {
    return jsonError("Banco indisponível.", 503, { fallback: true });
  }

  const existing = await sql`
    SELECT id FROM verse_reactions
    WHERE verse_id = ${id} AND actor_key = ${actor.actorKey} AND kind = ${kind}
    LIMIT 1
  `;

  let delta: 1 | -1 | 0 = 0;
  if (existing.length === 0) {
    const inserted = await sql`
      INSERT INTO verse_reactions (id, verse_id, actor_key, kind)
      VALUES (${randomUUID()}, ${id}, ${actor.actorKey}, ${kind})
      ON CONFLICT (verse_id, actor_key, kind) DO NOTHING
      RETURNING id
    `;
    if (inserted[0]) delta = 1;
  } else {
    const removed = await sql`
      DELETE FROM verse_reactions
      WHERE verse_id = ${id} AND actor_key = ${actor.actorKey} AND kind = ${kind}
      RETURNING id
    `;
    if (removed[0]) delta = -1;
  }

  const updated = (
    delta === 0
      ? await sql`
          SELECT smiles_count, whisper_touched, whisper_same, whisper_saved
          FROM verses
          WHERE id = ${id}
        `
      : await bumpReactionCount(sql, id, kind, delta)
  ) as {
    smiles_count: number;
    whisper_touched: number;
    whisper_same: number;
    whisper_saved: number;
  }[];

  const mapped = await getVerseWithAuthor(id, {
    actorKey: actor.actorKey,
    userId: actor.user?.id ?? null,
  });

  const response = NextResponse.json({
    active: delta === 1,
    kind,
    verse: mapped,
    counts: {
      smilesCount: updated[0]?.smiles_count ?? 0,
      whisperTouched: updated[0]?.whisper_touched ?? 0,
      whisperSame: updated[0]?.whisper_same ?? 0,
      whisperSaved: updated[0]?.whisper_saved ?? 0,
    },
  });

  if (actor.createdVisitor && actor.visitorId) {
    response.cookies.set(VISITOR_COOKIE, actor.visitorId, visitorCookieOptions());
  }

  return response;
}
