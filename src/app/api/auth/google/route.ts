import { NextResponse } from "next/server";
import {
  buildGoogleAuthUrl,
  createGoogleState,
  getRequestOrigin,
  googleAuthConfigured,
  googleRedirectUri,
  GOOGLE_STATE_COOKIE,
  googleStateCookieOptions,
} from "@/lib/google-auth";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const origin = getRequestOrigin(request);

  if (!googleAuthConfigured()) {
    return NextResponse.redirect(
      new URL("/caderno?auth_error=google_not_configured", origin),
    );
  }

  const state = createGoogleState();
  const redirectUri = googleRedirectUri(origin);
  const location = buildGoogleAuthUrl({
    clientId: process.env.GOOGLE_CLIENT_ID as string,
    redirectUri,
    state,
  });

  const response = NextResponse.redirect(location);
  response.cookies.set(GOOGLE_STATE_COOKIE, state, googleStateCookieOptions());
  return response;
}
