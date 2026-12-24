import { NextResponse } from "next/server";
import { hasDatabase } from "@/lib/db";
import { DEFAULT_SITE_SETTINGS, getSiteSettings } from "@/lib/site-settings";

export const runtime = "nodejs";

export async function GET() {
  if (!hasDatabase()) {
    return NextResponse.json({ settings: DEFAULT_SITE_SETTINGS, fallback: true });
  }

  try {
    const settings = await getSiteSettings();
    return NextResponse.json({ settings });
  } catch {
    return NextResponse.json({ settings: DEFAULT_SITE_SETTINGS, fallback: true });
  }
}
