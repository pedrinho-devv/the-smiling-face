import { sanitizeAvatarUrl } from "@/lib/avatar";
import { isEmotionId } from "@/lib/emotions";
import { ensureUserSchema, ensureVerseSchema, getSql } from "@/lib/db";
import type { EmotionId, Poem, ReactionKind, VerseScope, WhisperId } from "@/lib/types";
import { VOCAB } from "@/lib/vocabulary";

export type VerseRow = {
  id: string;
  user_id: string | null;
  author_handle: string | null;
  is_anonymous: boolean;
  is_public: boolean;
  emotion: string;
  prompt_text: string;
  content: string;
  smiles_count: number;
  whisper_touched: number;
  whisper_same: number;
  whisper_saved: number;
  created_at: string | Date;
  my_reactions?: string[] | null;
  author_avatar_url?: string | null;
  author_avatar_color?: string | null;
  author_display_name?: string | null;
};

const KIND_COLUMN: Record<ReactionKind, string> = {
  smile: "smiles_count",
  touched: "whisper_touched",
  same: "whisper_same",
  saved: "whisper_saved",
};

export function dbEmotion(emotion: string): EmotionId | null {
  if (emotion === "empaz") return "em-paz";
  return isEmotionId(emotion) ? emotion : null;
}

export function authorLabel(row: Pick<VerseRow, "is_anonymous" | "author_handle">) {
  if (row.is_anonymous || !row.author_handle) return VOCAB.anonimo;
  return `@${row.author_handle.replace(/^@/, "")}`;
}

function toIso(value: string | Date) {
  return value instanceof Date ? value.toISOString() : new Date(value).toISOString();
}

export function mapVerse(row: VerseRow, userId?: string | null): Poem {
  const reactions = (row.my_reactions ?? []).filter(Boolean) as ReactionKind[];
  const emotion = dbEmotion(row.emotion) ?? "leve";
  const anonymous = row.is_anonymous || !row.author_handle;
  return {
    id: row.id,
    text: row.content,
    author: authorLabel(row),
    authorHandle: anonymous ? null : row.author_handle,
    authorDisplayName: anonymous ? null : row.author_display_name ?? null,
    authorAvatarUrl: anonymous ? null : sanitizeAvatarUrl(row.author_avatar_url),
    authorAvatarColor: anonymous ? null : row.author_avatar_color ?? null,
    emotion,
    createdAt: toIso(row.created_at),
    prompt: row.prompt_text || undefined,
    isMine: Boolean(userId && row.user_id === userId),
    isPublic: row.is_public,
    isAnonymous: row.is_anonymous,
    smilesCount: row.smiles_count,
    whispers: {
      "me-tocou": row.whisper_touched,
      "senti-igual": row.whisper_same,
      guardei: row.whisper_saved,
    },
    myReactions: reactions,
  };
}

export function withAuthorProfile(
  row: VerseRow,
  author?: {
    displayName?: string | null;
    avatarUrl?: string | null;
    avatarColor?: string | null;
  } | null,
): VerseRow {
  if (row.is_anonymous || !author) {
    return {
      ...row,
      author_display_name: null,
      author_avatar_url: null,
      author_avatar_color: null,
    };
  }
  return {
    ...row,
    author_display_name: author.displayName ?? row.author_display_name ?? null,
    author_avatar_url: sanitizeAvatarUrl(author.avatarUrl ?? row.author_avatar_url ?? null),
    author_avatar_color: author.avatarColor ?? row.author_avatar_color ?? null,
  };
}

export function reactionColumn(kind: ReactionKind) {
  return KIND_COLUMN[kind];
}

export async function listVerses(options: {
  scope: VerseScope;
  emotion?: string | null;
  q?: string | null;
  userId?: string | null;
  actorKey?: string | null;
}) {
  const sql = getSql();
  if (!sql) return [];
  await ensureUserSchema();
  await ensureVerseSchema();

  const emotion = options.emotion ? dbEmotion(options.emotion) : null;
  const rawQuery = options.q?.trim().slice(0, 80) ?? "";
  const q = rawQuery ? `%${rawQuery.replace(/[%_]/g, "")}%` : null;
  const actorKey = options.actorKey ?? "";
  const userId = options.userId ?? null;

  let rows: VerseRow[] = [];

  if (options.scope === "mine") {
    if (!userId) return [];
    rows = (await sql`
      SELECT v.*,
        CASE WHEN v.is_anonymous THEN NULL ELSE u.avatar_url END AS author_avatar_url,
        CASE WHEN v.is_anonymous THEN NULL ELSE u.avatar_color END AS author_avatar_color,
        CASE WHEN v.is_anonymous THEN NULL ELSE u.display_name END AS author_display_name,
        COALESCE(
          ARRAY(
            SELECT r.kind FROM verse_reactions r
            WHERE r.verse_id = v.id AND r.actor_key = ${actorKey}
          ),
          ARRAY[]::text[]
        ) AS my_reactions
      FROM verses v
      LEFT JOIN users u ON u.id = v.user_id
      WHERE v.user_id = ${userId}
        AND (${emotion}::text IS NULL OR v.emotion = ${emotion})
        AND (
          ${q}::text IS NULL
          OR v.content ILIKE ${q}
          OR (v.is_anonymous = false AND COALESCE(v.author_handle, '') ILIKE ${q})
          OR v.prompt_text ILIKE ${q}
        )
      ORDER BY v.created_at DESC
    `) as VerseRow[];
  } else if (options.scope === "all") {
    rows = (await sql`
      SELECT v.*,
        CASE WHEN v.is_anonymous THEN NULL ELSE u.avatar_url END AS author_avatar_url,
        CASE WHEN v.is_anonymous THEN NULL ELSE u.avatar_color END AS author_avatar_color,
        CASE WHEN v.is_anonymous THEN NULL ELSE u.display_name END AS author_display_name,
        COALESCE(
          ARRAY(
            SELECT r.kind FROM verse_reactions r
            WHERE r.verse_id = v.id AND r.actor_key = ${actorKey}
          ),
          ARRAY[]::text[]
        ) AS my_reactions
      FROM verses v
      LEFT JOIN users u ON u.id = v.user_id
      WHERE (v.is_public = true OR (${userId}::text IS NOT NULL AND v.user_id = ${userId}))
        AND (${emotion}::text IS NULL OR v.emotion = ${emotion})
        AND (
          ${q}::text IS NULL
          OR v.content ILIKE ${q}
          OR (v.is_anonymous = false AND COALESCE(v.author_handle, '') ILIKE ${q})
          OR v.prompt_text ILIKE ${q}
        )
      ORDER BY v.created_at DESC
    `) as VerseRow[];
  } else {
    rows = (await sql`
      SELECT v.*,
        CASE WHEN v.is_anonymous THEN NULL ELSE u.avatar_url END AS author_avatar_url,
        CASE WHEN v.is_anonymous THEN NULL ELSE u.avatar_color END AS author_avatar_color,
        CASE WHEN v.is_anonymous THEN NULL ELSE u.display_name END AS author_display_name,
        COALESCE(
          ARRAY(
            SELECT r.kind FROM verse_reactions r
            WHERE r.verse_id = v.id AND r.actor_key = ${actorKey}
          ),
          ARRAY[]::text[]
        ) AS my_reactions
      FROM verses v
      LEFT JOIN users u ON u.id = v.user_id
      WHERE v.is_public = true
        AND (${emotion}::text IS NULL OR v.emotion = ${emotion})
        AND (
          ${q}::text IS NULL
          OR v.content ILIKE ${q}
          OR (v.is_anonymous = false AND COALESCE(v.author_handle, '') ILIKE ${q})
          OR v.prompt_text ILIKE ${q}
        )
      ORDER BY v.created_at DESC
    `) as VerseRow[];
  }

  return rows.map((row) => mapVerse(row, userId));
}

export async function getVerseById(id: string) {
  const sql = getSql();
  if (!sql) return null;
  const rows = (await sql`SELECT * FROM verses WHERE id = ${id} LIMIT 1`) as VerseRow[];
  return rows[0] ?? null;
}

export async function getVerseWithAuthor(
  id: string,
  options?: { actorKey?: string | null; userId?: string | null },
) {
  const sql = getSql();
  if (!sql) return null;
  await ensureUserSchema();
  await ensureVerseSchema();
  const actorKey = options?.actorKey ?? "";
  const rows = (await sql`
    SELECT v.*,
      CASE WHEN v.is_anonymous THEN NULL ELSE u.avatar_url END AS author_avatar_url,
      CASE WHEN v.is_anonymous THEN NULL ELSE u.avatar_color END AS author_avatar_color,
      CASE WHEN v.is_anonymous THEN NULL ELSE u.display_name END AS author_display_name,
      COALESCE(
        ARRAY(
          SELECT r.kind FROM verse_reactions r
          WHERE r.verse_id = v.id AND r.actor_key = ${actorKey}
        ),
        ARRAY[]::text[]
      ) AS my_reactions
    FROM verses v
    LEFT JOIN users u ON u.id = v.user_id
    WHERE v.id = ${id}
    LIMIT 1
  `) as VerseRow[];
  const row = rows[0];
  if (!row) return null;
  const userId = options?.userId ?? null;
  if (!row.is_public && row.user_id !== userId) return null;
  return mapVerse(row, userId);
}

export function whisperFromKind(kind: ReactionKind): WhisperId | null {
  if (kind === "touched") return "me-tocou";
  if (kind === "same") return "senti-igual";
  if (kind === "saved") return "guardei";
  return null;
}
