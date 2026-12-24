import { NextResponse } from "next/server";
import { getActorKey, normalizeHandle } from "@/lib/auth";
import { getSql, hasDatabase } from "@/lib/db";
import { mapVerse, type VerseRow } from "@/lib/verses";
import { VOCAB } from "@/lib/vocabulary";

export const runtime = "nodejs";

type RouteContext = { params: Promise<{ handle: string }> };

export async function GET(_request: Request, context: RouteContext) {
  const { handle: raw } = await context.params;
  const handle = normalizeHandle(decodeURIComponent(raw));

  if (!hasDatabase()) {
    return NextResponse.json({ error: "Sem banco agora.", fallback: true }, { status: 503 });
  }

  const sql = getSql();
  if (!sql) {
    return NextResponse.json({ error: "Banco indisponível.", fallback: true }, { status: 503 });
  }

  const { actorKey, user } = await getActorKey();
  const users = await sql`
    SELECT id, handle, display_name, bio, avatar_color, created_at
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
        created_at: string | Date;
      }
    | undefined;

  const verses = (await sql`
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
      AND v.is_anonymous = false
      AND v.author_handle = ${handle}
    ORDER BY v.created_at DESC
  `) as VerseRow[];

  if (!profile && verses.length === 0) {
    return NextResponse.json({ error: "Esse caderno ainda não existe." }, { status: 404 });
  }

  return NextResponse.json({
    user: profile
      ? {
          handle: profile.handle,
          displayName: profile.display_name,
          bio: profile.bio,
          avatarColor: profile.avatar_color,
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
          createdAt: verses[0]?.created_at
            ? new Date(verses[0].created_at).toISOString()
            : new Date().toISOString(),
        },
    verses: verses.map((row) => mapVerse(row, user?.id ?? null)),
    title: VOCAB.cadernoDe(handle),
  });
}
