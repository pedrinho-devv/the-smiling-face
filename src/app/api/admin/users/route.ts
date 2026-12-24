import { NextResponse } from "next/server";
import { likePattern, mapAdminUser, requireAdminUser } from "@/lib/admin";
import { getSql } from "@/lib/db";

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
  const limit = Math.min(Math.max(Number(url.searchParams.get("limit") ?? 50) || 50, 1), 100);
  const offset = Math.max(Number(url.searchParams.get("offset") ?? 0) || 0, 0);

  const countRows = await sql`
    SELECT COUNT(*)::int AS total
    FROM users u
    WHERE (
      ${q}::text IS NULL
      OR u.handle ILIKE ${q} ESCAPE '\\'
      OR u.display_name ILIKE ${q} ESCAPE '\\'
      OR COALESCE(u.email, '') ILIKE ${q} ESCAPE '\\'
    )
  `;

  const rows = await sql`
    SELECT
      u.id, u.handle, u.display_name, u.email, u.bio, u.avatar_color, u.is_admin, u.google_sub, u.created_at,
      COUNT(v.id) FILTER (WHERE v.is_public = true)::int AS public_count,
      COUNT(v.id) FILTER (WHERE v.is_public = false)::int AS private_count,
      (
        SELECT COUNT(*)::int FROM sessions s
        WHERE s.user_id = u.id AND s.expires_at > NOW()
      ) AS active_sessions
    FROM users u
    LEFT JOIN verses v ON v.user_id = u.id
    WHERE (
      ${q}::text IS NULL
      OR u.handle ILIKE ${q} ESCAPE '\\'
      OR u.display_name ILIKE ${q} ESCAPE '\\'
      OR COALESCE(u.email, '') ILIKE ${q} ESCAPE '\\'
    )
    GROUP BY u.id
    ORDER BY u.created_at DESC
    LIMIT ${limit}
    OFFSET ${offset}
  `;

  return NextResponse.json({
    users: (rows as Parameters<typeof mapAdminUser>[0][]).map(mapAdminUser),
    total: (countRows[0] as { total: number }).total,
    limit,
    offset,
  });
}
