import { NextResponse } from "next/server";
import {
  createSession,
  findUserByEmail,
  findUserByHandle,
  getVerseCounts,
  isGooglePasswordHash,
  looksLikeEmail,
  normalizeHandle,
  SESSION_COOKIE,
  sessionCookieOptions,
  toPublicUser,
  verifyPassword,
} from "@/lib/auth";
import { hasDatabase } from "@/lib/db";

export const runtime = "nodejs";

export async function POST(request: Request) {
  if (!hasDatabase()) {
    return NextResponse.json(
      { error: "As contas precisam do banco. Por agora, o caderno local continua aberto.", fallback: true },
      { status: 503 },
    );
  }

  let body: { handle?: string; email?: string; password?: string };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: "Não consegui ler esse pedido." }, { status: 400 });
  }

  const identifier = (body.email ?? body.handle ?? "").trim();
  const password = body.password ?? "";
  const user = looksLikeEmail(identifier)
    ? await findUserByEmail(identifier)
    : await findUserByHandle(normalizeHandle(identifier));
  if (user && (isGooglePasswordHash(user.password_hash) || user.google_sub)) {
    return NextResponse.json({ error: "Essa conta usa login com Google" }, { status: 401 });
  }
  if (!user || !verifyPassword(password, user.password_hash)) {
    return NextResponse.json({ error: "Handle ou senha não combinam." }, { status: 401 });
  }

  const token = await createSession(user.id);
  const counts = await getVerseCounts(user.id);
  const response = NextResponse.json({ user: toPublicUser(user, counts) });
  response.cookies.set(SESSION_COOKIE, token, sessionCookieOptions());
  return response;
}
