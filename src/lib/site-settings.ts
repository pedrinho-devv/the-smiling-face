import { ensureAdminSchema, getSql } from "@/lib/db";
import type { SiteSettings } from "@/lib/types";

export const SITE_SETTINGS_KEY = "global";

export const DEFAULT_SITE_SETTINGS: SiteSettings = {
  customDailyPrompt: "",
  announcementBanner: "",
  allowRegistrations: true,
  allowAnonymous: true,
  maintenanceMode: false,
  maintenanceMessage: "O site está em manutenção. Volte daqui a pouco.",
};

function asBoolean(value: unknown, fallback: boolean) {
  return typeof value === "boolean" ? value : fallback;
}

function asTrimmedString(value: unknown, fallback: string, max: number) {
  if (typeof value !== "string") return fallback;
  return value.trim().slice(0, max);
}

export function normalizeSiteSettings(raw: unknown): SiteSettings {
  const source =
    raw && typeof raw === "object" && !Array.isArray(raw)
      ? (raw as Record<string, unknown>)
      : {};

  return {
    customDailyPrompt: asTrimmedString(
      source.customDailyPrompt,
      DEFAULT_SITE_SETTINGS.customDailyPrompt,
      240,
    ),
    announcementBanner: asTrimmedString(
      source.announcementBanner,
      DEFAULT_SITE_SETTINGS.announcementBanner,
      240,
    ),
    allowRegistrations: asBoolean(
      source.allowRegistrations,
      DEFAULT_SITE_SETTINGS.allowRegistrations,
    ),
    allowAnonymous: asBoolean(
      source.allowAnonymous,
      DEFAULT_SITE_SETTINGS.allowAnonymous,
    ),
    maintenanceMode: asBoolean(
      source.maintenanceMode,
      DEFAULT_SITE_SETTINGS.maintenanceMode,
    ),
    maintenanceMessage:
      asTrimmedString(
        source.maintenanceMessage,
        DEFAULT_SITE_SETTINGS.maintenanceMessage,
        280,
      ) || DEFAULT_SITE_SETTINGS.maintenanceMessage,
  };
}

export async function getSiteSettings(): Promise<SiteSettings> {
  const sql = getSql();
  if (!sql) return { ...DEFAULT_SITE_SETTINGS };

  await ensureAdminSchema();
  const rows = await sql`
    SELECT value
    FROM site_settings
    WHERE key = ${SITE_SETTINGS_KEY}
    LIMIT 1
  `;
  const row = rows[0] as { value?: unknown } | undefined;
  if (!row) return { ...DEFAULT_SITE_SETTINGS };
  return normalizeSiteSettings(row.value);
}

export async function saveSiteSettings(
  patch: Partial<SiteSettings>,
): Promise<SiteSettings> {
  const sql = getSql();
  if (!sql) throw new Error("Banco indisponível");

  const current = await getSiteSettings();
  const next = normalizeSiteSettings({ ...current, ...patch });
  const payload = JSON.stringify(next);

  await sql`
    INSERT INTO site_settings (key, value, updated_at)
    VALUES (${SITE_SETTINGS_KEY}, ${payload}::jsonb, NOW())
    ON CONFLICT (key)
    DO UPDATE SET value = EXCLUDED.value, updated_at = NOW()
  `;

  return next;
}
