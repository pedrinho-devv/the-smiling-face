import { NextResponse } from "next/server";
import {
  createSession,
  findAdminByEmail,
  getVerseCounts,
  MAX_LOGIN_PASSWORD_LENGTH,
  SESSION_COOKIE,
  sessionCookieOptions,
  toPublicUser,
  verifyPasswordAgainstUser,
} from "@/lib/auth";
import { ensureAdminSchema, hasDatabase } from "@/lib/db";
import { asTrimmedString, jsonError, readJsonObject, rejectCrossOrigin } from "@/lib/http";
import { enforceRateLimit } from "@/lib/rate-limit";

export const runtime = "nodejs";

const INVALID = "E-mail ou senha inválidos.";

export async function POST(request: Request) {
  const csrf = rejectCrossOrigin(request);
  if (csrf) return csrf;

  const limited = enforceRateLimit(request, "admin-login", 6, 15 * 60 * 1000);
  if (limited) return limited;

  if (!hasDatabase()) {
    return jsonError("Banco indisponível.", 503);
  }

  await ensureAdminSchema();

  const parsed = await readJsonObject(request);
  if (!parsed.ok) return jsonError(parsed.error, 400);

  const email = asTrimmedString(parsed.body.email, 120);
  const password = typeof parsed.body.password === "string" ? parsed.body.password : null;
  if (!email || password === null || password.length > MAX_LOGIN_PASSWORD_LENGTH) {
    return jsonError(INVALID, 401);
  }

  const user = await findAdminByEmail(email);
  const passwordOk = verifyPasswordAgainstUser(password, user?.password_hash);
  if (!user || !passwordOk) {
    return jsonError(INVALID, 401);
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
