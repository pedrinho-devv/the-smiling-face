import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import {
  createSession,
  findUserByHandle,
  getVerseCounts,
  hashPassword,
  isAcceptablePassword,
  isValidAvatarColor,
  isValidHandle,
  MAX_PASSWORD_LENGTH,
  MIN_PASSWORD_LENGTH,
  normalizeHandle,
  SESSION_COOKIE,
  sessionCookieOptions,
  toPublicUser,
} from "@/lib/auth";
import { ensureUserSchema, getSql, hasDatabase } from "@/lib/db";
import {
  asOptionalString,
  asTrimmedString,
  jsonError,
  readJsonObject,
  rejectCrossOrigin,
} from "@/lib/http";
import { enforceRateLimit } from "@/lib/rate-limit";
import { getSiteSettings } from "@/lib/site-settings";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const csrf = rejectCrossOrigin(request);
  if (csrf) return csrf;

  const limited = enforceRateLimit(request, "auth-register", 5, 15 * 60 * 1000);
  if (limited) return limited;

  if (!hasDatabase()) {
    return NextResponse.json(
      { error: "As contas precisam do banco. Por agora, o caderno local continua aberto.", fallback: true },
      { status: 503 },
    );
  }

  const sql = getSql();
  if (!sql) {
    return jsonError("Banco indisponível.", 503, { fallback: true });
  }
  await ensureUserSchema();

  const settings = await getSiteSettings();
  if (!settings.allowRegistrations) {
    return jsonError("Os cadastros estão fechados no momento.", 403);
  }

  const parsed = await readJsonObject(request);
  if (!parsed.ok) return jsonError(parsed.error, 400);

  const handleRaw = asTrimmedString(parsed.body.handle, 40);
  const displayName = asTrimmedString(parsed.body.displayName, 50);
  const password = typeof parsed.body.password === "string" ? parsed.body.password : null;
  const bio = asOptionalString(parsed.body.bio, 160);
  const avatarColorRaw = asOptionalString(parsed.body.avatarColor, 16);
  if (!handleRaw || displayName === null || password === null || bio === null || avatarColorRaw === null) {
    return jsonError("Não consegui ler esse pedido.", 400);
  }

  const handle = normalizeHandle(handleRaw);
  const avatarColor = avatarColorRaw || "#FFD400";

  if (!isValidHandle(handle)) {
    return jsonError(
      "O @handle precisa ter 2 a 30 letras minúsculas, números, ponto, hífen ou _.",
      400,
    );
  }
  if (displayName.length < 1 || displayName.length > 40) {
    return jsonError("Escolha um nome de até 40 letras.", 400);
  }
  if (!isAcceptablePassword(password) || password.length > MAX_PASSWORD_LENGTH) {
    return jsonError(`A senha precisa ter pelo menos ${MIN_PASSWORD_LENGTH} caracteres.`, 400);
  }
  if (!isValidAvatarColor(avatarColor)) {
    return jsonError("Essa cor de rostinho não vale.", 400);
  }

  const existing = await findUserByHandle(handle);
  if (existing) {
    return jsonError("Esse @handle já tem um caderno.", 409);
  }

  const id = randomUUID();
  try {
    await sql`
      INSERT INTO users (id, handle, display_name, bio, avatar_color, password_hash)
      VALUES (${id}, ${handle}, ${displayName}, ${bio}, ${avatarColor}, ${hashPassword(password)})
    `;
  } catch {
    return jsonError("Esse @handle já tem um caderno.", 409);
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
