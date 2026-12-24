import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { getSql, hasDatabase } from "@/lib/db";
import { asBoolean, jsonError, readJsonObject, rejectCrossOrigin } from "@/lib/http";
import { getVerseById, getVerseWithAuthor } from "@/lib/verses";

export const runtime = "nodejs";

type RouteContext = { params: Promise<{ id: string }> };

function isVerseId(id: string) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
    id,
  );
}

export async function PATCH(request: Request, context: RouteContext) {
  const csrf = rejectCrossOrigin(request);
  if (csrf) return csrf;

  if (!hasDatabase()) {
    return jsonError("Sem banco agora.", 503, { fallback: true });
  }

  const user = await getSessionUser();
  if (!user) {
    return jsonError("Entre no Meu Caderno para mudar a visibilidade.", 401);
  }

  const { id } = await context.params;
  if (!isVerseId(id)) {
    return jsonError("Esse verso não está no seu caderno.", 404);
  }
  const verse = await getVerseById(id);
  if (!verse || verse.user_id !== user.id) {
    return jsonError("Esse verso não está no seu caderno.", 404);
  }

  const parsed = await readJsonObject(request);
  if (!parsed.ok) return jsonError(parsed.error, 400);

  const requested = parsed.body.isPublic;
  const nextPublic =
    requested === undefined ? !verse.is_public : asBoolean(requested);
  if (nextPublic === null) {
    return jsonError("Não consegui ler esse pedido.", 400);
  }

  const sql = getSql();
  if (!sql) {
    return jsonError("Banco indisponível.", 503, { fallback: true });
  }

  await sql`
    UPDATE verses
    SET is_public = ${nextPublic}
    WHERE id = ${id} AND user_id = ${user.id}
  `;

  const mapped = await getVerseWithAuthor(id, { userId: user.id });
  if (!mapped) {
    return jsonError("Esse verso não está no seu caderno.", 404);
  }
  return NextResponse.json({ verse: mapped });
}

export async function DELETE(request: Request, context: RouteContext) {
  const csrf = rejectCrossOrigin(request);
  if (csrf) return csrf;

  if (!hasDatabase()) {
    return jsonError("Sem banco agora.", 503, { fallback: true });
  }

  const user = await getSessionUser();
  if (!user) {
    return jsonError("Entre no Meu Caderno para apagar um verso.", 401);
  }

  const { id } = await context.params;
  if (!isVerseId(id)) {
    return jsonError("Esse verso não está no seu caderno.", 404);
  }
  const sql = getSql();
  if (!sql) {
    return jsonError("Banco indisponível.", 503, { fallback: true });
  }

  const rows = await sql`
    DELETE FROM verses
    WHERE id = ${id} AND user_id = ${user.id}
    RETURNING id
  `;
  if (!rows[0]) {
    return jsonError("Esse verso não está no seu caderno.", 404);
  }
  return NextResponse.json({ ok: true });
}
