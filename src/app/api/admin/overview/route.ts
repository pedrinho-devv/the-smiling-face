import { NextResponse } from "next/server";
import { mapAdminUser, mapAdminVerse, requireAdminUser } from "@/lib/admin";
import { getSql } from "@/lib/db";

export const runtime = "nodejs";

export async function GET() {
  const auth = await requireAdminUser();
  if (!auth.ok) return auth.response;

  const sql = getSql();
  if (!sql) {
    return NextResponse.json({ error: "Banco indisponível." }, { status: 503 });
  }

  const [
    userCounts,
    verseCounts,
    reactionCounts,
    sessionCounts,
    recentUsersLast7d,
    recentVersesLast7d,
    emotionRows,
    recentVerseRows,
    recentUserRows,
  ] = await Promise.all([
    sql`SELECT COUNT(*)::int AS total FROM users`,
    sql`
      SELECT
        COUNT(*)::int AS total,
        COUNT(*) FILTER (WHERE is_public = true)::int AS public_count,
        COUNT(*) FILTER (WHERE is_public = false)::int AS private_count
      FROM verses
    `,
    sql`
      SELECT
        COALESCE(SUM(smiles_count), 0)::int AS smiles,
        COALESCE(SUM(whisper_touched), 0)::int AS touched,
        COALESCE(SUM(whisper_same), 0)::int AS same,
        COALESCE(SUM(whisper_saved), 0)::int AS saved
      FROM verses
    `,
    sql`SELECT COUNT(*)::int AS total FROM sessions WHERE expires_at > NOW()`,
    sql`SELECT COUNT(*)::int AS total FROM users WHERE created_at > NOW() - INTERVAL '7 days'`,
    sql`SELECT COUNT(*)::int AS total FROM verses WHERE created_at > NOW() - INTERVAL '7 days'`,
    sql`
      SELECT emotion, COUNT(*)::int AS total
      FROM verses
      GROUP BY emotion
      ORDER BY total DESC
    `,
    sql`
      SELECT v.*, u.display_name
      FROM verses v
      LEFT JOIN users u ON u.id = v.user_id
      ORDER BY v.created_at DESC
      LIMIT 8
    `,
    sql`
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
      GROUP BY u.id
      ORDER BY u.created_at DESC
      LIMIT 8
    `,
  ]);

  const verses = verseCounts[0] as {
    total: number;
    public_count: number;
    private_count: number;
  };
  const reactions = reactionCounts[0] as {
    smiles: number;
    touched: number;
    same: number;
    saved: number;
  };

  return NextResponse.json({
    totalUsers: (userCounts[0] as { total: number }).total,
    totalVerses: verses.total,
    publicVerses: verses.public_count,
    privateVerses: verses.private_count,
    totalSmiles: reactions.smiles,
    totalWhispers: reactions.touched + reactions.same + reactions.saved,
    whisperBreakdown: {
      touched: reactions.touched,
      same: reactions.same,
      saved: reactions.saved,
    },
    activeSessions: (sessionCounts[0] as { total: number }).total,
    usersLast7d: (recentUsersLast7d[0] as { total: number }).total,
    versesLast7d: (recentVersesLast7d[0] as { total: number }).total,
    emotionBreakdown: (emotionRows as { emotion: string; total: number }[]).map(
      (row) => ({ emotion: row.emotion, total: row.total }),
    ),
    recentVerses: (recentVerseRows as Parameters<typeof mapAdminVerse>[0][]).map(
      mapAdminVerse,
    ),
    recentUsers: (recentUserRows as Parameters<typeof mapAdminUser>[0][]).map(
      mapAdminUser,
    ),
  });
}
