import { NextResponse } from "next/server";
import { mapAdminUser, requireAdminUser } from "@/lib/admin";
import {
  findUserByHandle,
  isValidHandle,
  normalizeHandle,
} from "@/lib/auth";
import { getSql } from "@/lib/db";

export const runtime = "nodejs";

type RouteContext = { params: Promise<{ id: string }> };

async function loadAdminUser(id: string) {
  const sql = getSql();
  if (!sql) return null;
  const rows = await sql`
    SELECT
      u.id, u.handle, u.display_name, u.email, u.bio, u.avatar_color, u.is_admin, u.google_sub, u.created_at,
      COUNT(v.id) FILTER (WHERE v.is_public = true)::int AS public_count,
      COUNT(v.id) FILTER (WHERE v.is_public = false)::int AS private_count,
      (
        SELECT COUNT(*)::int FROM sessions s
        WHERE s.user_id = u.id AND s.expires_at > NOW()
      ) AS active_sessions
    FROM users u
    LEFT JOIN verses v ON v.user_id = u.id
    WHERE u.id = ${id}
    GROUP BY u.id
    LIMIT 1
  `;
  const row = rows[0] as Parameters<typeof mapAdminUser>[0] | undefined;
  return row ? mapAdminUser(row) : null;
}

export async function PATCH(request: Request, context: RouteContext) {
  const auth = await requireAdminUser();
  if (!auth.ok) return auth.response;

  const sql = getSql();
  if (!sql) {
    return NextResponse.json({ error: "Banco indisponível." }, { status: 503 });
  }

  const { id } = await context.params;
  const current = await loadAdminUser(id);
  if (!current) {
    return NextResponse.json({ error: "Esse caderno não existe." }, { status: 404 });
  }

  let body: {
    displayName?: string;
    handle?: string;
    bio?: string;
    isAdmin?: boolean;
    revokeSessions?: boolean;
  };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: "Não consegui ler esse pedido." }, { status: 400 });
  }

  if (body.revokeSessions === true) {
    await sql`DELETE FROM sessions WHERE user_id = ${id}`;
  }

  const displayName =
    typeof body.displayName === "string"
      ? body.displayName.trim()
      : current.displayName;
  if (displayName.length < 1 || displayName.length > 40) {
    return NextResponse.json({ error: "Escolha um nome de até 40 letras." }, { status: 400 });
  }

  const bio =
    typeof body.bio === "string" ? body.bio.trim().slice(0, 160) : current.bio;

  let handle = current.handle;
  if (typeof body.handle === "string") {
    handle = normalizeHandle(body.handle);
    if (!isValidHandle(handle)) {
      return NextResponse.json(
        { error: "O @usuário precisa ter 2 a 30 letras minúsculas, números, ponto, hífen ou _." },
        { status: 400 },
      );
    }
    if (handle !== current.handle) {
      const taken = await findUserByHandle(handle);
      if (taken && taken.id !== id) {
        return NextResponse.json({ error: "Esse @handle já tem um caderno." }, { status: 409 });
      }
    }
  }

  let isAdmin = current.isAdmin;
  if (typeof body.isAdmin === "boolean") {
    if (id === auth.user.id && body.isAdmin === false) {
      return NextResponse.json(
        { error: "Você não pode remover o próprio acesso de administrador." },
        { status: 400 },
      );
    }
    isAdmin = body.isAdmin;
  }

  try {
    await sql`
      UPDATE users
      SET
        display_name = ${displayName},
        handle = ${handle},
        bio = ${bio},
        is_admin = ${isAdmin}
      WHERE id = ${id}
    `;
  } catch {
    return NextResponse.json({ error: "Esse @handle já tem um caderno." }, { status: 409 });
  }

  if (handle !== current.handle) {
    await sql`
      UPDATE verses
      SET author_handle = ${handle}
      WHERE user_id = ${id}
        AND author_handle IS NOT NULL
    `;
  }

  const user = await loadAdminUser(id);
  return NextResponse.json({ user });
}

export async function DELETE(_request: Request, context: RouteContext) {
  const auth = await requireAdminUser();
  if (!auth.ok) return auth.response;

  const sql = getSql();
  if (!sql) {
    return NextResponse.json({ error: "Banco indisponível." }, { status: 503 });
  }

  const { id } = await context.params;
  if (id === auth.user.id) {
    return NextResponse.json(
      { error: "Você não pode apagar a própria conta de administrador." },
      { status: 400 },
    );
  }

  const existing = await sql`SELECT id FROM users WHERE id = ${id} LIMIT 1`;
  if (!existing[0]) {
    return NextResponse.json({ error: "Esse caderno não existe." }, { status: 404 });
  }

  await sql`
    DELETE FROM verse_reactions
    WHERE verse_id IN (SELECT id FROM verses WHERE user_id = ${id})
  `;
  await sql`DELETE FROM verses WHERE user_id = ${id}`;
  await sql`DELETE FROM sessions WHERE user_id = ${id}`;
  await sql`DELETE FROM users WHERE id = ${id}`;

  return NextResponse.json({ ok: true });
}
