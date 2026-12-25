import { NextResponse } from "next/server";
import { mapAdminVerse, requireAdminUser } from "@/lib/admin";
import { ensureVerseSchema, getSql } from "@/lib/db";
import { asBoolean, asTrimmedString, jsonError, readJsonObject, rejectCrossOrigin } from "@/lib/http";
import { dbEmotion } from "@/lib/verses";

export const runtime = "nodejs";

type RouteContext = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, context: RouteContext) {
  const csrf = rejectCrossOrigin(request);
  if (csrf) return csrf;

  const auth = await requireAdminUser();
  if (!auth.ok) return auth.response;

  const sql = getSql();
  if (!sql) {
    return NextResponse.json({ error: "Banco indisponível." }, { status: 503 });
  }

  const { id } = await context.params;
  const existing = await sql`
    SELECT v.*, u.display_name, u.handle AS user_handle
    FROM verses v
    LEFT JOIN users u ON u.id = v.user_id
    WHERE v.id = ${id}
    LIMIT 1
  `;
  const current = existing[0] as
    | (Parameters<typeof mapAdminVerse>[0] & { user_handle?: string | null })
    | undefined;
  if (!current) {
    return NextResponse.json({ error: "Esse verso não existe." }, { status: 404 });
  }

  const parsed = await readJsonObject(request);
  if (!parsed.ok) return jsonError(parsed.error, 400);
  const body = parsed.body;

  const content =
    body.content === undefined ? current.content : asTrimmedString(body.content, 500);
  if (!content || content.length < 3 || content.length > 500) {
    return jsonError("O verso precisa ter entre 3 e 500 letras.", 400);
  }

  const emotionRaw =
    body.emotion === undefined ? current.emotion : asTrimmedString(body.emotion, 24);
  const emotion = emotionRaw ? dbEmotion(emotionRaw) : null;
  if (!emotion) {
    return jsonError("Escolha uma das 8 emoções.", 400);
  }

  const isPublic =
    body.isPublic === undefined ? current.is_public : asBoolean(body.isPublic);
  const isAnonymous =
    body.isAnonymous === undefined ? current.is_anonymous : asBoolean(body.isAnonymous);
  if (isPublic === null || isAnonymous === null) {
    return jsonError("Não consegui ler esse pedido.", 400);
  }
  const authorHandle = isAnonymous
    ? null
    : current.user_handle ?? current.author_handle;

  await ensureVerseSchema();

  const rows = await sql`
    UPDATE verses
    SET
      content = ${content},
      emotion = ${emotion},
      is_public = ${isPublic},
      is_anonymous = ${isAnonymous},
      author_handle = ${authorHandle}
    WHERE id = ${id}
    RETURNING *
  `;

  const updated = rows[0] as Parameters<typeof mapAdminVerse>[0];
  return NextResponse.json({
    verse: mapAdminVerse({ ...updated, display_name: current.display_name }),
  });
}

export async function DELETE(request: Request, context: RouteContext) {
  const csrf = rejectCrossOrigin(request);
  if (csrf) return csrf;

  const auth = await requireAdminUser();
  if (!auth.ok) return auth.response;

  const sql = getSql();
  if (!sql) {
    return NextResponse.json({ error: "Banco indisponível." }, { status: 503 });
  }

  const { id } = await context.params;
  await sql`DELETE FROM verse_reactions WHERE verse_id = ${id}`;
  const rows = await sql`
    DELETE FROM verses
    WHERE id = ${id}
    RETURNING id
  `;
  if (!rows[0]) {
    return NextResponse.json({ error: "Esse verso não existe." }, { status: 404 });
  }
  return NextResponse.json({ ok: true });
}
