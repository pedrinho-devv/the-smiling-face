import { NextResponse } from "next/server";
import { googleAuthConfigured } from "@/lib/google-auth";

export const runtime = "nodejs";

export async function GET() {
  return NextResponse.json({ google: googleAuthConfigured() });
}
