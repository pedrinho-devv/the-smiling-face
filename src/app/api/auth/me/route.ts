import { NextResponse } from "next/server";
import { parseAvatarUrl } from "@/lib/avatar";
import {
  findUserByHandle,
  getSessionUser,
  getVerseCounts,
  isValidAvatarColor,
  isValidHandle,
  normalizeHandle,
  toPublicUser,
} from "@/lib/auth";
import { ensureUserSchema, getSql, hasDatabase } from "@/lib/db";

export const runtime = "nodejs";

export async function GET() {
  if (!hasDatabase()) {
    return NextResponse.json({ user: null, fallback: true });
  }
  const user = await getSessionUser();
  return NextResponse.json({ user });
}

export async function PATCH(request: Request) {
  if (!hasDatabase()) {
    return NextResponse.json({ error: "As contas precisam do banco.", fallback: true }, { status: 503 });
  }

  const current = await getSessionUser();
  if (!current) {
    return NextResponse.json({ error: "Entre no seu caderno para editar o perfil." }, { status: 401 });
  }

  let body: {
    displayName?: string;
    handle?: string;
    bio?: string;
    avatarColor?: string;
    avatarUrl?: string | null;
  };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: "Não consegui ler esse pedido." }, { status: 400 });
  }

  const displayName = (body.displayName ?? current.displayName).trim();
  const handle = normalizeHandle(body.handle ?? current.handle);
  const bio = (body.bio ?? current.bio).trim();
  const avatarColor = (body.avatarColor ?? current.avatarColor).trim();

  if (displayName.length < 1 || displayName.length > 50) {
    return NextResponse.json({ error: "Escolha um nome de até 50 letras." }, { status: 400 });
  }
  if (!isValidHandle(handle)) {
    return NextResponse.json(
      {
        error:
          "O @usuário precisa ter 2 a 30 letras minúsculas, números, ponto, hífen ou _.",
      },
      { status: 400 },
    );
  }
  if (bio.length > 160) {
    return NextResponse.json({ error: "A bio pode ter até 160 letras." }, { status: 400 });
  }
  if (!isValidAvatarColor(avatarColor)) {
    return NextResponse.json({ error: "Essa cor de caderno não vale." }, { status: 400 });
  }

  let avatarUrl = current.avatarUrl;
  if ("avatarUrl" in body) {
    const parsed = parseAvatarUrl(body.avatarUrl ?? null);
    if (!parsed.ok) {
      return NextResponse.json({ error: parsed.error }, { status: 400 });
    }
    avatarUrl = parsed.url;
  }

  const sql = getSql();
  if (!sql) {
    return NextResponse.json({ error: "Banco indisponível.", fallback: true }, { status: 503 });
  }
  await ensureUserSchema();

  if (handle !== current.handle) {
    const taken = await findUserByHandle(handle);
    if (taken && taken.id !== current.id) {
      return NextResponse.json(
        { error: "Esse @usuário já tem um caderno. Escolha outro." },
        { status: 409 },
      );
    }
  }

  try {
    const [userRows] = await sql.transaction([
      sql`
        UPDATE users
        SET
          display_name = ${displayName},
          handle = ${handle},
          bio = ${bio},
          avatar_color = ${avatarColor},
          avatar_url = ${avatarUrl}
        WHERE id = ${current.id}
        RETURNING id, handle, display_name, bio, avatar_color, avatar_url, created_at, is_admin
      `,
      sql`
        UPDATE verses
        SET author_handle = ${handle}
        WHERE user_id = ${current.id}
          AND is_anonymous = false
      `,
    ]);
    const row = userRows[0] as {
      id: string;
      handle: string;
      display_name: string;
      bio: string;
      avatar_color: string;
      avatar_url: string | null;
      created_at: string | Date;
      is_admin: boolean;
    };

    const counts = await getVerseCounts(current.id);
    return NextResponse.json({ user: toPublicUser(row, counts) });
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    if (/unique|duplicate|users_handle_key/i.test(message)) {
      return NextResponse.json(
        { error: "Esse @usuário já tem um caderno. Escolha outro." },
        { status: 409 },
      );
    }
    return NextResponse.json(
      { error: "Não consegui guardar o perfil agora." },
      { status: 500 },
    );
  }
}
