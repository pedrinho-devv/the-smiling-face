import { NextResponse } from "next/server";
import { likePattern, mapAdminVerse, requireAdminUser } from "@/lib/admin";
import { getSql } from "@/lib/db";
import { dbEmotion } from "@/lib/verses";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const auth = await requireAdminUser();
  if (!auth.ok) return auth.response;

  const sql = getSql();
  if (!sql) {
    return NextResponse.json({ error: "Banco indisponível." }, { status: 503 });
  }

  const url = new URL(request.url);
  const qRaw = url.searchParams.get("q")?.trim().slice(0, 80) ?? "";
  const q = qRaw ? likePattern(qRaw) : null;
  const visibility = url.searchParams.get("visibility") ?? "all";
  const emotionParam = url.searchParams.get("emotion");
  const emotion = emotionParam && emotionParam !== "all" ? dbEmotion(emotionParam) : null;
  const limit = Math.min(Math.max(Number(url.searchParams.get("limit") ?? 40) || 40, 1), 100);
  const offset = Math.max(Number(url.searchParams.get("offset") ?? 0) || 0, 0);

  const publicFilter =
    visibility === "public" ? true : visibility === "private" ? false : null;

  const countRows = await sql`
    SELECT COUNT(*)::int AS total
    FROM verses v
    LEFT JOIN users u ON u.id = v.user_id
    WHERE (${publicFilter}::boolean IS NULL OR v.is_public = ${publicFilter})
      AND (${emotion}::text IS NULL OR v.emotion = ${emotion})
      AND (
        ${q}::text IS NULL
        OR v.content ILIKE ${q} ESCAPE '\\'
        OR COALESCE(v.author_handle, '') ILIKE ${q} ESCAPE '\\'
        OR COALESCE(u.display_name, '') ILIKE ${q} ESCAPE '\\'
        OR COALESCE(u.handle, '') ILIKE ${q} ESCAPE '\\'
      )
  `;

  const rows = await sql`
    SELECT v.*, u.display_name
    FROM verses v
    LEFT JOIN users u ON u.id = v.user_id
    WHERE (${publicFilter}::boolean IS NULL OR v.is_public = ${publicFilter})
      AND (${emotion}::text IS NULL OR v.emotion = ${emotion})
      AND (
        ${q}::text IS NULL
        OR v.content ILIKE ${q} ESCAPE '\\'
        OR COALESCE(v.author_handle, '') ILIKE ${q} ESCAPE '\\'
        OR COALESCE(u.display_name, '') ILIKE ${q} ESCAPE '\\'
        OR COALESCE(u.handle, '') ILIKE ${q} ESCAPE '\\'
      )
    ORDER BY v.created_at DESC
    LIMIT ${limit}
    OFFSET ${offset}
  `;

  return NextResponse.json({
    verses: (rows as Parameters<typeof mapAdminVerse>[0][]).map(mapAdminVerse),
    total: (countRows[0] as { total: number }).total,
    limit,
    offset,
  });
}
