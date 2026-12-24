import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import {
  createSession,
  SESSION_COOKIE,
  sessionCookieOptions,
} from "@/lib/auth";
import { ensureGoogleAuthColumns, hasDatabase } from "@/lib/db";
import {
  exchangeGoogleCode,
  fetchGoogleProfile,
  findOrCreateGoogleUser,
  findUserByGoogleSub,
  getRequestOrigin,
  googleAuthConfigured,
  googleNextPath,
  googleRedirectUri,
  GOOGLE_NEXT_COOKIE,
  GOOGLE_STATE_COOKIE,
  googleStateCookieOptions,
  statesMatch,
} from "@/lib/google-auth";
import { enforceRateLimit } from "@/lib/rate-limit";
import { getSiteSettings } from "@/lib/site-settings";

export const runtime = "nodejs";

function clearOauthCookies(response: NextResponse) {
  response.cookies.set(GOOGLE_STATE_COOKIE, "", {
    ...googleStateCookieOptions(),
    maxAge: 0,
  });
  response.cookies.set(GOOGLE_NEXT_COOKIE, "", {
    ...googleStateCookieOptions(),
    maxAge: 0,
  });
}

function failRedirect(origin: string) {
  const response = NextResponse.redirect(
    new URL("/caderno?auth_error=google_failed", origin),
  );
  clearOauthCookies(response);
  return response;
}

export async function GET(request: Request) {
  const limited = enforceRateLimit(request, "auth-google-callback", 20, 15 * 60 * 1000);
  if (limited) return limited;

  const origin = getRequestOrigin(request);
  const url = new URL(request.url);
  const cookieStore = await cookies();
  const expectedState = cookieStore.get(GOOGLE_STATE_COOKIE)?.value;
  const receivedState = url.searchParams.get("state");
  const code = url.searchParams.get("code");
  const oauthError = url.searchParams.get("error");
  const nextPath = googleNextPath(cookieStore.get(GOOGLE_NEXT_COOKIE)?.value);

  if (!googleAuthConfigured() || !hasDatabase()) {
    return failRedirect(origin);
  }
  if (
    oauthError ||
    !code ||
    code.length > 2048 ||
    !receivedState ||
    receivedState.length > 128 ||
    !statesMatch(expectedState, receivedState)
  ) {
    return failRedirect(origin);
  }

  try {
    await ensureGoogleAuthColumns();
    const tokens = await exchangeGoogleCode({
      code,
      redirectUri: googleRedirectUri(origin),
    });
    const profile = await fetchGoogleProfile(tokens.accessToken, tokens.idToken);
    const existing = await findUserByGoogleSub(profile.sub);
    if (!existing) {
      const settings = await getSiteSettings();
      if (!settings.allowRegistrations) {
        const closed = NextResponse.redirect(
          new URL("/caderno?auth_error=registrations_closed", origin),
        );
        clearOauthCookies(closed);
        return closed;
      }
    }
    const user = existing ?? (await findOrCreateGoogleUser(profile));
    const token = await createSession(user.id);

    const welcome = nextPath.includes("?")
      ? `${nextPath}&welcome=google`
      : `${nextPath}?welcome=google`;
    const response = NextResponse.redirect(new URL(welcome, origin));
    clearOauthCookies(response);
    response.cookies.set(SESSION_COOKIE, token, sessionCookieOptions());
    return response;
  } catch {
    return failRedirect(origin);
  }
}
