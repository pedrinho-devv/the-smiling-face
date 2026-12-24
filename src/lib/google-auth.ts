import { randomBytes, randomUUID, timingSafeEqual } from "node:crypto";
import {
  findUserByHandle,
  googlePasswordPlaceholder,
  isValidHandle,
} from "@/lib/auth";
import { googlePictureUrl } from "@/lib/avatar";
import { ensureUserSchema, getSql } from "@/lib/db";
import { AVATAR_COLORS } from "@/lib/emotions";

export const GOOGLE_STATE_COOKIE = "tsf_google_state";
export const GOOGLE_STATE_MAX_AGE = 10 * 60;

const GOOGLE_AUTH_URL = "https://accounts.google.com/o/oauth2/v2/auth";
const GOOGLE_TOKEN_URL = "https://oauth2.googleapis.com/token";
const GOOGLE_USERINFO_URL = "https://openidconnect.googleapis.com/v1/userinfo";

export type GoogleProfile = {
  sub: string;
  email: string | null;
  name: string | null;
  picture: string | null;
};

export function googleAuthConfigured() {
  return Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);
}

export function googleStateCookieOptions() {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: GOOGLE_STATE_MAX_AGE,
  };
}

export function createGoogleState() {
  return randomBytes(24).toString("hex");
}

export function statesMatch(expected: string | undefined, received: string | null) {
  if (!expected || !received) return false;
  const left = Buffer.from(expected);
  const right = Buffer.from(received);
  if (left.length !== right.length) return false;
  return timingSafeEqual(left, right);
}

export function getRequestOrigin(request: Request) {
  const configured = process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, "");
  if (configured) return configured;

  const url = new URL(request.url);
  const forwardedHost = request.headers.get("x-forwarded-host")?.split(",")[0]?.trim();
  const forwardedProto = request.headers.get("x-forwarded-proto")?.split(",")[0]?.trim();
  const host = forwardedHost || request.headers.get("host") || url.host;
  const proto = forwardedProto || url.protocol.replace(":", "") || "https";
  return `${proto}://${host}`;
}

export function googleRedirectUri(origin: string) {
  return `${origin}/api/auth/google/callback`;
}

export function buildGoogleAuthUrl(input: {
  clientId: string;
  redirectUri: string;
  state: string;
}) {
  const params = new URLSearchParams({
    client_id: input.clientId,
    redirect_uri: input.redirectUri,
    response_type: "code",
    scope: "openid email profile",
    state: input.state,
    prompt: "select_account",
  });
  return `${GOOGLE_AUTH_URL}?${params.toString()}`;
}

export async function exchangeGoogleCode(input: {
  code: string;
  redirectUri: string;
}) {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  if (!clientId || !clientSecret) {
    throw new Error("Google OAuth is not configured");
  }

  const body = new URLSearchParams({
    code: input.code,
    client_id: clientId,
    client_secret: clientSecret,
    redirect_uri: input.redirectUri,
    grant_type: "authorization_code",
  });

  const response = await fetch(GOOGLE_TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body,
  });
  if (!response.ok) {
    throw new Error("Google token exchange failed");
  }

  const data = (await response.json()) as { access_token?: string };
  if (!data.access_token) {
    throw new Error("Google token missing access_token");
  }
  return data.access_token;
}

export async function fetchGoogleProfile(accessToken: string): Promise<GoogleProfile> {
  const response = await fetch(GOOGLE_USERINFO_URL, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!response.ok) {
    throw new Error("Google userinfo failed");
  }

  const data = (await response.json()) as {
    sub?: string;
    email?: string;
    name?: string;
    picture?: string;
  };
  if (!data.sub) {
    throw new Error("Google profile missing sub");
  }

  return {
    sub: data.sub,
    email: data.email?.trim() || null,
    name: data.name?.trim() || null,
    picture: googlePictureUrl(data.picture),
  };
}

export function slugifyHandleSource(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .replace(/_+/g, "_")
    .slice(0, 24);
}

function randomDigits(length: number) {
  const digits = randomBytes(length)
    .toString("hex")
    .replace(/[a-f]/g, (char) => String(char.charCodeAt(0) % 10));
  return digits.slice(0, length);
}

async function handleTaken(handle: string) {
  return Boolean(await findUserByHandle(handle));
}

export async function allocateGoogleHandle(profile: GoogleProfile) {
  const emailPrefix = profile.email?.split("@")[0] ?? "";
  const fromEmail = slugifyHandleSource(emailPrefix);
  const fromName = slugifyHandleSource(profile.name ?? "");
  let base = fromEmail || fromName || "verso";

  if (base.length < 3) {
    base = `${base}${randomDigits(3 - base.length + 2)}`.slice(0, 24);
  }
  if (!isValidHandle(base)) {
    base = `verso${randomDigits(4)}`;
  }

  if (!(await handleTaken(base))) return base;

  for (let attempt = 0; attempt < 16; attempt += 1) {
    const suffix = randomDigits(attempt < 8 ? 3 : 5);
    const trimmed = base.slice(0, Math.max(1, 24 - suffix.length)).replace(/_+$/g, "");
    const candidate = `${trimmed}${suffix}`.slice(0, 24);
    if (isValidHandle(candidate) && !(await handleTaken(candidate))) {
      return candidate;
    }
  }

  return `verso${randomBytes(6).toString("hex")}`.slice(0, 24);
}

export function pickGoogleAvatarColor() {
  const index = randomBytes(1)[0] % AVATAR_COLORS.length;
  return AVATAR_COLORS[index];
}

export function googleDisplayName(profile: GoogleProfile, handle: string) {
  const name = (profile.name || handle).trim().slice(0, 40);
  return name || handle;
}

type GoogleUserRow = {
  id: string;
  handle: string;
  display_name: string;
  bio: string;
  avatar_color: string;
  avatar_url: string | null;
  created_at: string | Date;
};

export async function findUserByGoogleSub(sub: string) {
  const sql = getSql();
  if (!sql) return null;
  await ensureUserSchema();
  const rows = await sql`
    SELECT id, handle, display_name, bio, avatar_color, avatar_url, created_at
    FROM users
    WHERE google_sub = ${sub}
    LIMIT 1
  `;
  return (rows[0] as GoogleUserRow | undefined) ?? null;
}

async function maybeSaveGooglePicture(user: GoogleUserRow, picture: string | null) {
  if (!picture || user.avatar_url) return user;
  const sql = getSql();
  if (!sql) return user;
  const rows = await sql`
    UPDATE users
    SET avatar_url = ${picture}
    WHERE id = ${user.id}
      AND avatar_url IS NULL
    RETURNING id, handle, display_name, bio, avatar_color, avatar_url, created_at
  `;
  return (rows[0] as GoogleUserRow | undefined) ?? user;
}

export async function findOrCreateGoogleUser(profile: GoogleProfile) {
  const existing = await findUserByGoogleSub(profile.sub);
  if (existing) {
    return maybeSaveGooglePicture(existing, profile.picture);
  }

  const sql = getSql();
  if (!sql) throw new Error("Banco indisponível");
  await ensureUserSchema();

  const handle = await allocateGoogleHandle(profile);
  const displayName = googleDisplayName(profile, handle);
  const avatarColor = pickGoogleAvatarColor();
  const avatarUrl = profile.picture;
  const id = randomUUID();

  try {
    const rows = await sql`
      INSERT INTO users (
        id, handle, display_name, bio, avatar_color, avatar_url, password_hash, google_sub, email
      )
      VALUES (
        ${id},
        ${handle},
        ${displayName},
        ${""},
        ${avatarColor},
        ${avatarUrl},
        ${googlePasswordPlaceholder()},
        ${profile.sub},
        ${profile.email}
      )
      RETURNING id, handle, display_name, bio, avatar_color, avatar_url, created_at
    `;
    return rows[0] as GoogleUserRow;
  } catch {
    const raced = await findUserByGoogleSub(profile.sub);
    if (raced) return maybeSaveGooglePicture(raced, profile.picture);
    throw new Error("Não consegui criar o caderno com Google");
  }
}
