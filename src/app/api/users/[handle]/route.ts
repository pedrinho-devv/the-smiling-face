import { NextResponse } from "next/server";
import { sanitizeAvatarUrl } from "@/lib/avatar";
import { getActorKey, isValidHandle, normalizeHandle } from "@/lib/auth";
import { ensureUserSchema, getSql, hasDatabase } from "@/lib/db";
import { jsonError } from "@/lib/http";
import { mapVerse, type VerseRow } from "@/lib/verses";
import { VOCAB } from "@/lib/vocabulary";

export const runtime = "nodejs";

type RouteContext = { params: Promise<{ handle: string }> };

export async function GET(_request: Request, context: RouteContext) {
  const { handle: raw } = await context.params;
  let decoded = raw;
  try {
    decoded = decodeURIComponent(raw);
  } catch {
    return jsonError("Esse caderno ainda não existe.", 404);
  }
  const handle = normalizeHandle(decoded);
  if (!isValidHandle(handle)) {
    return jsonError("Esse caderno ainda não existe.", 404);
  }

  if (!hasDatabase()) {
    return jsonError("Sem banco agora.", 503, { fallback: true });
  }

  const sql = getSql();
  if (!sql) {
    return jsonError("Banco indisponível.", 503, { fallback: true });
  }
  await ensureUserSchema();

  const { actorKey, user } = await getActorKey();
  const users = await sql`
    SELECT id, handle, display_name, bio, avatar_color, avatar_url, created_at
    FROM users
    WHERE handle = ${handle}
    LIMIT 1
  `;

  const profile = users[0] as
    | {
        id: string;
        handle: string;
        display_name: string;
        bio: string;
        avatar_color: string;
        avatar_url: string | null;
        created_at: string | Date;
      }
    | undefined;

  const verses = (await sql`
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
      AND v.is_anonymous = false
      AND v.author_handle = ${handle}
    ORDER BY v.created_at DESC
  `) as VerseRow[];

  if (!profile && verses.length === 0) {
    return jsonError("Esse caderno ainda não existe.", 404);
  }

  return NextResponse.json({
    user: profile
      ? {
          handle: profile.handle,
          displayName: profile.display_name,
          bio: profile.bio,
          avatarColor: profile.avatar_color,
          avatarUrl: sanitizeAvatarUrl(profile.avatar_url),
          createdAt:
            profile.created_at instanceof Date
              ? profile.created_at.toISOString()
              : new Date(profile.created_at).toISOString(),
        }
      : {
          handle,
          displayName: handle.replace(/[._]/g, " "),
          bio: "Versos abertos no varal.",
          avatarColor: "#FFD400",
          avatarUrl: null,
          createdAt: verses[0]?.created_at
            ? new Date(verses[0].created_at).toISOString()
            : new Date().toISOString(),
        },
    verses: verses.map((row) => mapVerse(row, user?.id ?? null)),
    title: VOCAB.cadernoDe(handle),
  });
}
