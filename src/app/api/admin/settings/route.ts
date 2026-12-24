import { NextResponse } from "next/server";
import { requireAdminUser } from "@/lib/admin";
import { jsonError, readJsonObject, rejectCrossOrigin } from "@/lib/http";
import { getSiteSettings, saveSiteSettings } from "@/lib/site-settings";
import type { SiteSettings } from "@/lib/types";

export const runtime = "nodejs";

export async function GET() {
  const auth = await requireAdminUser();
  if (!auth.ok) return auth.response;

  const settings = await getSiteSettings();
  return NextResponse.json({ settings });
}

export async function PATCH(request: Request) {
  const csrf = rejectCrossOrigin(request);
  if (csrf) return csrf;

  const auth = await requireAdminUser();
  if (!auth.ok) return auth.response;

  const parsed = await readJsonObject(request);
  if (!parsed.ok) return jsonError(parsed.error, 400);
  const body = parsed.body as Partial<SiteSettings>;

  const patch: Partial<SiteSettings> = {};
  if (typeof body.customDailyPrompt === "string") {
    patch.customDailyPrompt = body.customDailyPrompt;
  }
  if (typeof body.announcementBanner === "string") {
    patch.announcementBanner = body.announcementBanner;
  }
  if (typeof body.allowRegistrations === "boolean") {
    patch.allowRegistrations = body.allowRegistrations;
  }
  if (typeof body.allowAnonymous === "boolean") {
    patch.allowAnonymous = body.allowAnonymous;
  }
  if (typeof body.maintenanceMode === "boolean") {
    patch.maintenanceMode = body.maintenanceMode;
  }
  if (typeof body.maintenanceMessage === "string") {
    patch.maintenanceMessage = body.maintenanceMessage;
  }

  const settings = await saveSiteSettings(patch);
  return NextResponse.json({ ok: true, settings });
}
