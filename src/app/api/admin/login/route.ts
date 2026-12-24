import { NextResponse } from "next/server";
import {
  createSession,
  findAdminByEmail,
  getVerseCounts,
  SESSION_COOKIE,
  sessionCookieOptions,
  toPublicUser,
  verifyPassword,
} from "@/lib/auth";
import { ensureAdminSchema, hasDatabase } from "@/lib/db";

export const runtime = "nodejs";

const INVALID = { error: "E-mail ou senha inválidos." };

export async function POST(request: Request) {
  if (!hasDatabase()) {
    return NextResponse.json({ error: "Banco indisponível." }, { status: 503 });
  }

  await ensureAdminSchema();

  let body: { email?: string; password?: string };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: "Não consegui ler esse pedido." }, { status: 400 });
  }

  const email = (body.email ?? "").trim();
  const password = body.password ?? "";
  const user = email ? await findAdminByEmail(email) : null;

  if (!user || !verifyPassword(password, user.password_hash)) {
    return NextResponse.json(INVALID, { status: 401 });
  }

  const token = await createSession(user.id);
  const counts = await getVerseCounts(user.id);
  const response = NextResponse.json({
    ok: true,
    user: toPublicUser(user, counts),
  });
  response.cookies.set(SESSION_COOKIE, token, sessionCookieOptions());
  return response;
}
