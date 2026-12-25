import {
  createHash,
  randomBytes,
  scryptSync,
  timingSafeEqual,
} from "node:crypto";
import { cookies } from "next/headers";
import { sanitizeAvatarUrl } from "@/lib/avatar";
import { ensureAdminSchema, ensureUserSchema, getSql, hasDatabase } from "@/lib/db";
import type { PublicUser } from "@/lib/types";

export const SESSION_COOKIE = "tsf_session";
export const VISITOR_COOKIE = "tsf_visitor";
export const SESSION_DAYS = 30;
const SCRYPT_KEYLEN = 64;
export const MIN_PASSWORD_LENGTH = 8;
export const MAX_PASSWORD_LENGTH = 128;
export const MAX_LOGIN_PASSWORD_LENGTH = 1024;
const VISITOR_ID_RE = /^[a-f0-9]{32}$/;
const SESSION_TOKEN_RE = /^[a-f0-9]{64}$/;
const DUMMY_PASSWORD_HASH = hashPassword("timing-safe-dummy-password");
const HANDLE_RE = /^[a-z0-9._-]{2,30}$/;
const AVATAR_COLORS = [
  "#FFD400",
  "#FF9500",
  "#FF5B5B",
  "#2E7CF6",
  "#C8B6FF",
  "#3DD598",
  "#E63946",
  "#FF6BA9",
  "#111111",
];

export type SessionUser = PublicUser;

type UserRow = {
  id: string;
  handle: string;
  display_name: string;
  bio: string;
  avatar_color: string;
  avatar_url?: string | null;
  password_hash: string;
  created_at: string | Date;
  google_sub?: string | null;
  email?: string | null;
  is_admin?: boolean | null;
};

export const GOOGLE_PASSWORD_PREFIX = "google_oauth:";

export function isGooglePasswordHash(stored: string) {
  return stored.startsWith(GOOGLE_PASSWORD_PREFIX);
}

export function googlePasswordPlaceholder() {
  return `${GOOGLE_PASSWORD_PREFIX}${randomBytes(24).toString("hex")}`;
}

export function normalizeHandle(value: string) {
  return value.trim().replace(/^@/, "").toLowerCase();
}

export function isValidHandle(handle: string) {
  return HANDLE_RE.test(handle) && !/^\.+$/.test(handle);
}

export function isValidAvatarColor(color: string) {
  return AVATAR_COLORS.includes(color) || /^#[0-9A-Fa-f]{6}$/.test(color);
}

export function hashPassword(password: string) {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(password, salt, SCRYPT_KEYLEN).toString("hex");
  return `${salt}:${hash}`;
}

export function isAcceptablePassword(password: string) {
  return (
    password.length >= MIN_PASSWORD_LENGTH &&
    password.length <= MAX_PASSWORD_LENGTH &&
    password.trim().length >= MIN_PASSWORD_LENGTH
  );
}

export function verifyPassword(password: string, stored: string) {
  if (isGooglePasswordHash(stored)) {
    verifyPassword(password, DUMMY_PASSWORD_HASH);
    return false;
  }
  const [salt, hash] = stored.split(":");
  if (!salt || !hash) {
    verifyPassword(password, DUMMY_PASSWORD_HASH);
    return false;
  }
  const next = scryptSync(password, salt, SCRYPT_KEYLEN);
  const prev = Buffer.from(hash, "hex");
  if (prev.length !== next.length) return false;
  return timingSafeEqual(prev, next);
}

export function verifyPasswordAgainstUser(password: string, stored: string | null | undefined) {
  if (!stored) {
    verifyPassword(password, DUMMY_PASSWORD_HASH);
    return false;
  }
  return verifyPassword(password, stored);
}

export function isSessionToken(token: string | undefined): token is string {
  return Boolean(token && SESSION_TOKEN_RE.test(token));
}

export function isVisitorId(value: string | null | undefined): value is string {
  return Boolean(value && VISITOR_ID_RE.test(value));
}

export function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

export function cookieSecure() {
  return process.env.NODE_ENV === "production";
}

export function sessionCookieOptions() {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: cookieSecure(),
    path: "/",
    maxAge: SESSION_DAYS * 24 * 60 * 60,
  };
}

export function visitorCookieOptions() {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: cookieSecure(),
    path: "/",
    maxAge: 365 * 24 * 60 * 60,
  };
}

function toIso(value: string | Date) {
  return value instanceof Date ? value.toISOString() : new Date(value).toISOString();
}

export async function getVerseCounts(userId: string) {
  const sql = getSql();
  if (!sql) return { publicVerseCount: 0, privateVerseCount: 0 };
  const rows = await sql`
    SELECT
      COUNT(*) FILTER (WHERE is_public = true)::int AS public_count,
      COUNT(*) FILTER (WHERE is_public = false)::int AS private_count
    FROM verses
    WHERE user_id = ${userId}
  `;
  const row = rows[0] as { public_count: number; private_count: number } | undefined;
  return {
    publicVerseCount: row?.public_count ?? 0,
    privateVerseCount: row?.private_count ?? 0,
  };
}

export function toPublicUser(
  row: Omit<UserRow, "password_hash">,
  counts = { publicVerseCount: 0, privateVerseCount: 0 },
): PublicUser {
  return {
    id: row.id,
    handle: row.handle,
    displayName: row.display_name,
    bio: row.bio,
    avatarColor: row.avatar_color,
    avatarUrl: sanitizeAvatarUrl(row.avatar_url),
    createdAt: toIso(row.created_at),
    publicVerseCount: counts.publicVerseCount,
    privateVerseCount: counts.privateVerseCount,
    isAdmin: Boolean(row.is_admin),
  };
}

export async function createSession(userId: string) {
  const sql = getSql();
  if (!sql) throw new Error("Banco indisponível");
  const token = randomBytes(32).toString("hex");
  const id = hashToken(token);
  const expires = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000);
  await sql`
    INSERT INTO sessions (id, user_id, expires_at)
    VALUES (${id}, ${userId}, ${expires.toISOString()})
  `;
  return token;
}

export async function deleteSessionByToken(token: string | undefined) {
  const sql = getSql();
  if (!sql || !isSessionToken(token)) return;
  await sql`DELETE FROM sessions WHERE id = ${hashToken(token)}`;
}

export async function getSessionUser(): Promise<SessionUser | null> {
  if (!hasDatabase()) return null;
  const sql = getSql();
  if (!sql) return null;
  await ensureUserSchema();

  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (!isSessionToken(token)) return null;

  await ensureAdminSchema();
  const rows = await sql`
    SELECT u.id, u.handle, u.display_name, u.bio, u.avatar_color, u.avatar_url, u.created_at, u.is_admin
    FROM sessions s
    JOIN users u ON u.id = s.user_id
    WHERE s.id = ${hashToken(token)}
      AND s.expires_at > NOW()
    LIMIT 1
  `;
  const row = rows[0] as Omit<UserRow, "password_hash"> | undefined;
  if (!row) return null;
  const counts = await getVerseCounts(row.id);
  return toPublicUser(row, counts);
}

export async function getActorKey() {
  const user = await getSessionUser();
  if (user) return { actorKey: `user:${user.id}`, user, visitorId: null as string | null };

  const cookieStore = await cookies();
  const cookieVisitor = cookieStore.get(VISITOR_COOKIE)?.value ?? null;
  let visitorId = isVisitorId(cookieVisitor) ? cookieVisitor : null;
  let created = false;
  if (!visitorId) {
    visitorId = randomBytes(16).toString("hex");
    created = true;
  }
  return { actorKey: `visitor:${visitorId}`, user: null, visitorId, createdVisitor: created };
}

export async function findUserByHandle(handle: string) {
  const sql = getSql();
  if (!sql) return null;
  await ensureUserSchema();
  await ensureAdminSchema();
  const rows = await sql`
    SELECT id, handle, display_name, bio, avatar_color, avatar_url, password_hash, created_at, google_sub, email, is_admin
    FROM users
    WHERE handle = ${handle}
    LIMIT 1
  `;
  return (rows[0] as UserRow | undefined) ?? null;
}

export function looksLikeEmail(value: string) {
  const trimmed = value.trim();
  return trimmed.includes("@") && trimmed.includes(".") && !trimmed.startsWith("@");
}

export async function findUserByEmail(email: string) {
  const sql = getSql();
  if (!sql) return null;
  await ensureUserSchema();
  await ensureAdminSchema();
  const normalized = email.trim().toLowerCase();
  if (!normalized) return null;
  const rows = await sql`
    SELECT id, handle, display_name, bio, avatar_color, avatar_url, password_hash, created_at, google_sub, email, is_admin
    FROM users
    WHERE LOWER(email) = ${normalized}
    LIMIT 1
  `;
  return (rows[0] as UserRow | undefined) ?? null;
}

export async function findAdminByEmail(email: string) {
  const sql = getSql();
  if (!sql) return null;
  await ensureUserSchema();
  await ensureAdminSchema();
  const normalized = email.trim().toLowerCase();
  if (!normalized) return null;
  const rows = await sql`
    SELECT id, handle, display_name, bio, avatar_color, avatar_url, password_hash, created_at, google_sub, email, is_admin
    FROM users
    WHERE LOWER(email) = ${normalized}
      AND is_admin = true
    LIMIT 1
  `;
  return (rows[0] as UserRow | undefined) ?? null;
}
