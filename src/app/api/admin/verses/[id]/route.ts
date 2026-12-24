import { NextResponse } from "next/server";
import { mapAdminVerse, requireAdminUser } from "@/lib/admin";
import { getSql } from "@/lib/db";
import { dbEmotion } from "@/lib/verses";

export const runtime = "nodejs";

type RouteContext = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, context: RouteContext) {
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

  let body: {
    content?: string;
    emotion?: string;
    isPublic?: boolean;
    isAnonymous?: boolean;
  };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: "Não consegui ler esse pedido." }, { status: 400 });
  }

  const content =
    typeof body.content === "string" ? body.content.trim() : current.content;
  if (content.length < 3 || content.length > 500) {
    return NextResponse.json(
      { error: "O verso precisa ter entre 3 e 500 letras." },
      { status: 400 },
    );
  }

  const emotion =
    typeof body.emotion === "string"
      ? dbEmotion(body.emotion)
      : dbEmotion(current.emotion);
  if (!emotion) {
    return NextResponse.json({ error: "Escolha uma das 6 emoções." }, { status: 400 });
  }

  const isPublic =
    typeof body.isPublic === "boolean" ? body.isPublic : current.is_public;
  const isAnonymous =
    typeof body.isAnonymous === "boolean" ? body.isAnonymous : current.is_anonymous;
  const authorHandle = isAnonymous
    ? null
    : current.user_handle ?? current.author_handle;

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

export async function DELETE(_request: Request, context: RouteContext) {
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
