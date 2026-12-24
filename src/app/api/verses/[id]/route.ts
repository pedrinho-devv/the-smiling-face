import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { getSql, hasDatabase } from "@/lib/db";
import { getVerseById, getVerseWithAuthor } from "@/lib/verses";

export const runtime = "nodejs";

type RouteContext = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, context: RouteContext) {
  if (!hasDatabase()) {
    return NextResponse.json({ error: "Sem banco agora.", fallback: true }, { status: 503 });
  }

  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Entre no Meu Caderno para mudar a visibilidade." }, { status: 401 });
  }

  const { id } = await context.params;
  const verse = await getVerseById(id);
  if (!verse || verse.user_id !== user.id) {
    return NextResponse.json({ error: "Esse verso não está no seu caderno." }, { status: 404 });
  }

  let body: { isPublic?: boolean };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: "Não consegui ler esse pedido." }, { status: 400 });
  }

  const nextPublic = typeof body.isPublic === "boolean" ? body.isPublic : !verse.is_public;
  const sql = getSql();
  if (!sql) {
    return NextResponse.json({ error: "Banco indisponível.", fallback: true }, { status: 503 });
  }

  await sql`
    UPDATE verses
    SET is_public = ${nextPublic}
    WHERE id = ${id} AND user_id = ${user.id}
  `;

  const mapped = await getVerseWithAuthor(id, { userId: user.id });
  if (!mapped) {
    return NextResponse.json({ error: "Esse verso não está no seu caderno." }, { status: 404 });
  }
  return NextResponse.json({ verse: mapped });
}

export async function DELETE(_request: Request, context: RouteContext) {
  if (!hasDatabase()) {
    return NextResponse.json({ error: "Sem banco agora.", fallback: true }, { status: 503 });
  }

  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Entre no Meu Caderno para apagar um verso." }, { status: 401 });
  }

  const { id } = await context.params;
  const sql = getSql();
  if (!sql) {
    return NextResponse.json({ error: "Banco indisponível.", fallback: true }, { status: 503 });
  }

  const rows = await sql`
    DELETE FROM verses
    WHERE id = ${id} AND user_id = ${user.id}
    RETURNING id
  `;
  if (!rows[0]) {
    return NextResponse.json({ error: "Esse verso não está no seu caderno." }, { status: 404 });
  }
  return NextResponse.json({ ok: true });
}
