import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import {
  createSession,
  findUserByHandle,
  getVerseCounts,
  hashPassword,
  isValidAvatarColor,
  isValidHandle,
  normalizeHandle,
  SESSION_COOKIE,
  sessionCookieOptions,
  toPublicUser,
} from "@/lib/auth";
import { getSql, hasDatabase } from "@/lib/db";
import { getSiteSettings } from "@/lib/site-settings";

export const runtime = "nodejs";

export async function POST(request: Request) {
  if (!hasDatabase()) {
    return NextResponse.json(
      { error: "As contas precisam do banco. Por agora, o caderno local continua aberto.", fallback: true },
      { status: 503 },
    );
  }

  const sql = getSql();
  if (!sql) {
    return NextResponse.json({ error: "Banco indisponível.", fallback: true }, { status: 503 });
  }

  const settings = await getSiteSettings();
  if (!settings.allowRegistrations) {
    return NextResponse.json(
      { error: "Os cadastros estão fechados no momento." },
      { status: 403 },
    );
  }

  let body: {
    handle?: string;
    displayName?: string;
    password?: string;
    bio?: string;
    avatarColor?: string;
  };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: "Não consegui ler esse pedido." }, { status: 400 });
  }

  const handle = normalizeHandle(body.handle ?? "");
  const displayName = (body.displayName ?? "").trim();
  const password = body.password ?? "";
  const bio = (body.bio ?? "").trim().slice(0, 160);
  const avatarColor = body.avatarColor?.trim() || "#FFD400";

  if (!isValidHandle(handle)) {
    return NextResponse.json(
      { error: "O @handle precisa ter 2 a 30 letras minúsculas, números, ponto, hífen ou _." },
      { status: 400 },
    );
  }
  if (displayName.length < 1 || displayName.length > 40) {
    return NextResponse.json({ error: "Escolha um nome de até 40 letras." }, { status: 400 });
  }
  if (password.length < 6) {
    return NextResponse.json({ error: "A senha precisa ter pelo menos 6 caracteres." }, { status: 400 });
  }
  if (!isValidAvatarColor(avatarColor)) {
    return NextResponse.json({ error: "Essa cor de rostinho não vale." }, { status: 400 });
  }

  const existing = await findUserByHandle(handle);
  if (existing) {
    return NextResponse.json({ error: "Esse @handle já tem um caderno." }, { status: 409 });
  }

  const id = randomUUID();
  try {
    await sql`
      INSERT INTO users (id, handle, display_name, bio, avatar_color, password_hash)
      VALUES (${id}, ${handle}, ${displayName}, ${bio}, ${avatarColor}, ${hashPassword(password)})
    `;
  } catch {
    return NextResponse.json({ error: "Esse @handle já tem um caderno." }, { status: 409 });
  }

  const token = await createSession(id);
  const counts = await getVerseCounts(id);
  const user = toPublicUser(
    {
      id,
      handle,
      display_name: displayName,
      bio,
      avatar_color: avatarColor,
      avatar_url: null,
      created_at: new Date(),
      is_admin: false,
    },
    counts,
  );

  const response = NextResponse.json({ user });
  response.cookies.set(SESSION_COOKIE, token, sessionCookieOptions());
  return response;
}
