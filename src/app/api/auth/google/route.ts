import { NextResponse } from "next/server";
import {
  buildGoogleAuthUrl,
  createGoogleState,
  getRequestOrigin,
  googleAuthConfigured,
  googleNextPath,
  googleRedirectUri,
  GOOGLE_NEXT_COOKIE,
  GOOGLE_STATE_COOKIE,
  googleStateCookieOptions,
} from "@/lib/google-auth";
import { enforceRateLimit } from "@/lib/rate-limit";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const limited = enforceRateLimit(request, "auth-google", 20, 15 * 60 * 1000);
  if (limited) return limited;

  const origin = getRequestOrigin(request);
  const url = new URL(request.url);

  if (!googleAuthConfigured()) {
    return NextResponse.redirect(
      new URL("/caderno?auth_error=google_not_configured", origin),
    );
  }

  const state = createGoogleState();
  const nextPath = googleNextPath(url.searchParams.get("next"));
  const redirectUri = googleRedirectUri(origin);
  const location = buildGoogleAuthUrl({
    clientId: process.env.GOOGLE_CLIENT_ID as string,
    redirectUri,
    state,
  });

  const response = NextResponse.redirect(location);
  response.cookies.set(GOOGLE_STATE_COOKIE, state, googleStateCookieOptions());
  response.cookies.set(GOOGLE_NEXT_COOKIE, nextPath, googleStateCookieOptions());
  return response;
}
