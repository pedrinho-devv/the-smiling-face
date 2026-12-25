import { neon, type NeonQueryFunction } from "@neondatabase/serverless";

let cached: NeonQueryFunction<false, false> | null = null;
let schemaReady: Promise<void> | null = null;
let adminSchemaReady: Promise<void> | null = null;
let verseSchemaReady: Promise<void> | null = null;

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

export async function ensureUserSchema() {
  if (!schemaReady) {
    schemaReady = (async () => {
      const sql = getSql();
      if (!sql) return;
      await sql`ALTER TABLE users ADD COLUMN IF NOT EXISTS google_sub TEXT UNIQUE`;
      await sql`ALTER TABLE users ADD COLUMN IF NOT EXISTS email TEXT`;
      await sql`ALTER TABLE users ADD COLUMN IF NOT EXISTS avatar_url TEXT`;
      await sql`ALTER TABLE users DROP CONSTRAINT IF EXISTS users_handle_check`;
      try {
        await sql`
          ALTER TABLE users
          ADD CONSTRAINT users_handle_check
          CHECK (handle ~ '^[a-z0-9._-]{2,30}$')
        `;
      } catch {
        // Another instance may have recreated the constraint first.
      }
    })().catch((error) => {
      schemaReady = null;
      throw error;
    });
  }
  return schemaReady;
}

export async function ensureGoogleAuthColumns() {
  return ensureUserSchema();
}

export async function ensureVerseSchema() {
  if (!verseSchemaReady) {
    verseSchemaReady = (async () => {
      const sql = getSql();
      if (!sql) return;
      await sql`ALTER TABLE verses DROP CONSTRAINT IF EXISTS verses_emotion_check`;
      try {
        await sql`
          ALTER TABLE verses
          ADD CONSTRAINT verses_emotion_check
          CHECK (
            emotion = ANY (
              ARRAY[
                'leve'::text,
                'ironico'::text,
                'intenso'::text,
                'saudade'::text,
                'sonhador'::text,
                'em-paz'::text,
                'natal'::text,
                'romantico'::text
              ]
            )
          )
        `;
      } catch {
        // Another instance may have recreated the constraint first.
      }
    })().catch((error) => {
      verseSchemaReady = null;
      throw error;
    });
  }
  return verseSchemaReady;
}

export async function ensureAdminSchema() {
  if (!adminSchemaReady) {
    adminSchemaReady = (async () => {
      const sql = getSql();
      if (!sql) return;
      await ensureUserSchema();
      await sql`ALTER TABLE users ADD COLUMN IF NOT EXISTS is_admin BOOLEAN NOT NULL DEFAULT false`;
      await sql`
        CREATE TABLE IF NOT EXISTS site_settings (
          key TEXT PRIMARY KEY,
          value JSONB NOT NULL,
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
      `;
    })().catch((error) => {
      adminSchemaReady = null;
      throw error;
    });
  }
  return adminSchemaReady;
}
