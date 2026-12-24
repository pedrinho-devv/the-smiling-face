import { neon, type NeonQueryFunction } from "@neondatabase/serverless";

let cached: NeonQueryFunction<false, false> | null = null;
let googleColumnsReady: Promise<void> | null = null;

export function hasDatabase() {
  return Boolean(process.env.DATABASE_URL);
}

export function getSql() {
  const url = process.env.DATABASE_URL;
  if (!url) return null;
  if (!cached) {
    cached = neon(url);
  }
  return cached;
}

export async function ensureGoogleAuthColumns() {
  if (!googleColumnsReady) {
    googleColumnsReady = (async () => {
      const sql = getSql();
      if (!sql) return;
      await sql`ALTER TABLE users ADD COLUMN IF NOT EXISTS google_sub TEXT UNIQUE`;
      await sql`ALTER TABLE users ADD COLUMN IF NOT EXISTS email TEXT`;
    })().catch((error) => {
      googleColumnsReady = null;
      throw error;
    });
  }
  return googleColumnsReady;
}
