import { NextResponse } from "next/server";
import {
  getSessionUser,
  getVerseCounts,
  isValidAvatarColor,
  toPublicUser,
} from "@/lib/auth";
import { getSql, hasDatabase } from "@/lib/db";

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

  let body: { displayName?: string; bio?: string; avatarColor?: string };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: "Não consegui ler esse pedido." }, { status: 400 });
  }

  const displayName = (body.displayName ?? current.displayName).trim();
  const bio = (body.bio ?? current.bio).trim().slice(0, 160);
  const avatarColor = (body.avatarColor ?? current.avatarColor).trim();

  if (displayName.length < 1 || displayName.length > 40) {
    return NextResponse.json({ error: "Escolha um nome de até 40 letras." }, { status: 400 });
  }
  if (!isValidAvatarColor(avatarColor)) {
    return NextResponse.json({ error: "Essa cor de rostinho não vale." }, { status: 400 });
  }

  const sql = getSql();
  if (!sql) {
    return NextResponse.json({ error: "Banco indisponível.", fallback: true }, { status: 503 });
  }

  const rows = await sql`
    UPDATE users
    SET display_name = ${displayName}, bio = ${bio}, avatar_color = ${avatarColor}
    WHERE id = ${current.id}
    RETURNING id, handle, display_name, bio, avatar_color, created_at
  `;
  const row = rows[0] as {
    id: string;
    handle: string;
    display_name: string;
    bio: string;
    avatar_color: string;
    created_at: string | Date;
  };
  const counts = await getVerseCounts(current.id);
  return NextResponse.json({ user: toPublicUser(row, counts) });
}
