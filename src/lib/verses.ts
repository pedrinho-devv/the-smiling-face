import { isEmotionId } from "@/lib/emotions";
import { getSql } from "@/lib/db";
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
  return {
    id: row.id,
    text: row.content,
    author: authorLabel(row),
    authorHandle: row.is_anonymous ? null : row.author_handle,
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

  const emotion = options.emotion ? dbEmotion(options.emotion) : null;
  const q = options.q?.trim() ? `%${options.q.trim()}%` : null;
  const actorKey = options.actorKey ?? "";
  const userId = options.userId ?? null;

  let rows: VerseRow[] = [];

  if (options.scope === "mine") {
    if (!userId) return [];
    rows = (await sql`
      SELECT v.*,
        COALESCE(
          ARRAY(
            SELECT r.kind FROM verse_reactions r
            WHERE r.verse_id = v.id AND r.actor_key = ${actorKey}
          ),
          ARRAY[]::text[]
        ) AS my_reactions
      FROM verses v
      WHERE v.user_id = ${userId}
        AND (${emotion}::text IS NULL OR v.emotion = ${emotion})
        AND (
          ${q}::text IS NULL
          OR v.content ILIKE ${q}
          OR COALESCE(v.author_handle, '') ILIKE ${q}
          OR v.prompt_text ILIKE ${q}
        )
      ORDER BY v.created_at DESC
    `) as VerseRow[];
  } else if (options.scope === "all") {
    rows = (await sql`
      SELECT v.*,
        COALESCE(
          ARRAY(
            SELECT r.kind FROM verse_reactions r
            WHERE r.verse_id = v.id AND r.actor_key = ${actorKey}
          ),
          ARRAY[]::text[]
        ) AS my_reactions
      FROM verses v
      WHERE (v.is_public = true OR (${userId}::text IS NOT NULL AND v.user_id = ${userId}))
        AND (${emotion}::text IS NULL OR v.emotion = ${emotion})
        AND (
          ${q}::text IS NULL
          OR v.content ILIKE ${q}
          OR COALESCE(v.author_handle, '') ILIKE ${q}
          OR v.prompt_text ILIKE ${q}
        )
      ORDER BY v.created_at DESC
    `) as VerseRow[];
  } else {
    rows = (await sql`
      SELECT v.*,
        COALESCE(
          ARRAY(
            SELECT r.kind FROM verse_reactions r
            WHERE r.verse_id = v.id AND r.actor_key = ${actorKey}
          ),
          ARRAY[]::text[]
        ) AS my_reactions
      FROM verses v
      WHERE v.is_public = true
        AND (${emotion}::text IS NULL OR v.emotion = ${emotion})
        AND (
          ${q}::text IS NULL
          OR v.content ILIKE ${q}
          OR COALESCE(v.author_handle, '') ILIKE ${q}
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

export function whisperFromKind(kind: ReactionKind): WhisperId | null {
  if (kind === "touched") return "me-tocou";
  if (kind === "same") return "senti-igual";
  if (kind === "saved") return "guardei";
  return null;
}
