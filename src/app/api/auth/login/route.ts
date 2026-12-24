import { NextResponse } from "next/server";
import {
  createSession,
  findUserByEmail,
  findUserByHandle,
  getVerseCounts,
  isGooglePasswordHash,
  looksLikeEmail,
  MAX_LOGIN_PASSWORD_LENGTH,
  normalizeHandle,
  SESSION_COOKIE,
  sessionCookieOptions,
  toPublicUser,
  verifyPasswordAgainstUser,
} from "@/lib/auth";
import { hasDatabase } from "@/lib/db";
import { asTrimmedString, jsonError, readJsonObject, rejectCrossOrigin } from "@/lib/http";
import { enforceRateLimit } from "@/lib/rate-limit";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const csrf = rejectCrossOrigin(request);
  if (csrf) return csrf;

  const limited = enforceRateLimit(request, "auth-login", 8, 15 * 60 * 1000);
  if (limited) return limited;

  if (!hasDatabase()) {
    return NextResponse.json(
      { error: "As contas precisam do banco. Por agora, o caderno local continua aberto.", fallback: true },
      { status: 503 },
    );
  }

  const parsed = await readJsonObject(request);
  if (!parsed.ok) return jsonError(parsed.error, 400);

  const identifier =
    asTrimmedString(parsed.body.email, 120) || asTrimmedString(parsed.body.handle, 120);
  const password = typeof parsed.body.password === "string" ? parsed.body.password : null;
  if (!identifier || password === null || password.length > MAX_LOGIN_PASSWORD_LENGTH) {
    return jsonError("Handle ou senha não combinam.", 401);
  }

  const user = looksLikeEmail(identifier)
    ? await findUserByEmail(identifier)
    : await findUserByHandle(normalizeHandle(identifier));
  const passwordOk = verifyPasswordAgainstUser(password, user?.password_hash);
  if (!user || isGooglePasswordHash(user.password_hash) || user.google_sub || !passwordOk) {
    return jsonError("Handle ou senha não combinam.", 401);
  }

  const token = await createSession(user.id);
  const counts = await getVerseCounts(user.id);
  const response = NextResponse.json({
    user: toPublicUser(
      {
        id: user.id,
        handle: user.handle,
        display_name: user.display_name,
        bio: user.bio,
        avatar_color: user.avatar_color,
        avatar_url: user.avatar_url,
        created_at: user.created_at,
        is_admin: user.is_admin,
      },
      counts,
    ),
  });
  response.cookies.set(SESSION_COOKIE, token, sessionCookieOptions());
  return response;
}
