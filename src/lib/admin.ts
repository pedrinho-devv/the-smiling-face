import { NextResponse } from "next/server";
import { getSessionUser, type SessionUser } from "@/lib/auth";
import { ensureAdminSchema, getSql, hasDatabase } from "@/lib/db";
import type { AdminUser, AdminVerse } from "@/lib/types";

export type { AdminUser, AdminVerse };

function toIso(value: string | Date) {
  return value instanceof Date ? value.toISOString() : new Date(value).toISOString();
}

export function likePattern(value: string) {
  return `%${value.replace(/[%_\\]/g, "\\$&")}%`;
}

export async function requireAdminUser(): Promise<
  | { ok: true; user: SessionUser }
  | { ok: false; response: NextResponse }
> {
  if (!hasDatabase()) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Banco indisponível." },
        { status: 503 },
      ),
    };
  }

  await ensureAdminSchema();
  const session = await getSessionUser();
  if (!session) {
    return {
      ok: false,
      response: NextResponse.json({ error: "Não autorizado." }, { status: 401 }),
    };
  }

  const sql = getSql();
  if (!sql) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Banco indisponível." },
        { status: 503 },
      ),
    };
  }

  const rows = await sql`
    SELECT is_admin
    FROM users
    WHERE id = ${session.id}
    LIMIT 1
  `;
  const isAdmin = Boolean((rows[0] as { is_admin?: boolean } | undefined)?.is_admin);
  if (!isAdmin) {
    return {
      ok: false,
      response: NextResponse.json({ error: "Acesso restrito." }, { status: 403 }),
    };
  }

  return { ok: true, user: { ...session, isAdmin: true } };
}

export function mapAdminVerse(row: {
  id: string;
  content: string;
  emotion: string;
  is_public: boolean;
  is_anonymous: boolean;
  prompt_text: string;
  author_handle: string | null;
  display_name?: string | null;
  user_id: string | null;
  smiles_count: number;
  whisper_touched: number;
  whisper_same: number;
  whisper_saved: number;
  created_at: string | Date;
}): AdminVerse {
  return {
    id: row.id,
    content: row.content,
    emotion: row.emotion,
    isPublic: row.is_public,
    isAnonymous: row.is_anonymous,
    promptText: row.prompt_text,
    authorHandle: row.author_handle,
    authorName: row.display_name ?? null,
    userId: row.user_id,
    smilesCount: row.smiles_count,
    whisperTouched: row.whisper_touched,
    whisperSame: row.whisper_same,
    whisperSaved: row.whisper_saved,
    createdAt: toIso(row.created_at),
  };
}

export function mapAdminUser(row: {
  id: string;
  handle: string;
  display_name: string;
  email: string | null;
  bio: string;
  avatar_color: string;
  is_admin: boolean;
  google_sub: string | null;
  created_at: string | Date;
  public_count: number;
  private_count: number;
  active_sessions: number;
}): AdminUser {
  return {
    id: row.id,
    handle: row.handle,
    displayName: row.display_name,
    email: row.email,
    bio: row.bio,
    avatarColor: row.avatar_color,
    isAdmin: Boolean(row.is_admin),
    hasGoogle: Boolean(row.google_sub),
    createdAt: toIso(row.created_at),
    publicVerseCount: row.public_count,
    privateVerseCount: row.private_count,
    activeSessionsCount: row.active_sessions,
  };
}
