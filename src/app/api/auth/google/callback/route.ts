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
  googleRedirectUri,
  GOOGLE_STATE_COOKIE,
  googleStateCookieOptions,
  statesMatch,
} from "@/lib/google-auth";
import { getSiteSettings } from "@/lib/site-settings";

export const runtime = "nodejs";

function failRedirect(origin: string) {
  const response = NextResponse.redirect(
    new URL("/caderno?auth_error=google_failed", origin),
  );
  response.cookies.set(GOOGLE_STATE_COOKIE, "", {
    ...googleStateCookieOptions(),
    maxAge: 0,
  });
  return response;
}

export async function GET(request: Request) {
  const origin = getRequestOrigin(request);
  const url = new URL(request.url);
  const cookieStore = await cookies();
  const expectedState = cookieStore.get(GOOGLE_STATE_COOKIE)?.value;
  const receivedState = url.searchParams.get("state");
  const code = url.searchParams.get("code");
  const oauthError = url.searchParams.get("error");

  if (!googleAuthConfigured() || !hasDatabase()) {
    return failRedirect(origin);
  }
  if (oauthError || !code || !statesMatch(expectedState, receivedState)) {
    return failRedirect(origin);
  }

  try {
    await ensureGoogleAuthColumns();
    const accessToken = await exchangeGoogleCode({
      code,
      redirectUri: googleRedirectUri(origin),
    });
    const profile = await fetchGoogleProfile(accessToken);
    const existing = await findUserByGoogleSub(profile.sub);
    if (!existing) {
      const settings = await getSiteSettings();
      if (!settings.allowRegistrations) {
        const closed = NextResponse.redirect(
          new URL("/caderno?auth_error=registrations_closed", origin),
        );
        closed.cookies.set(GOOGLE_STATE_COOKIE, "", {
          ...googleStateCookieOptions(),
          maxAge: 0,
        });
        return closed;
      }
    }
    const user = existing ?? (await findOrCreateGoogleUser(profile));
    const token = await createSession(user.id);

    const response = NextResponse.redirect(new URL("/caderno?welcome=google", origin));
    response.cookies.set(GOOGLE_STATE_COOKIE, "", {
      ...googleStateCookieOptions(),
      maxAge: 0,
    });
    response.cookies.set(SESSION_COOKIE, token, sessionCookieOptions());
    return response;
  } catch {
    return failRedirect(origin);
  }
}
