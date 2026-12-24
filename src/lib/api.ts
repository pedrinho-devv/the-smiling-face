import type { Poem, PublicUser, ReactionKind, SiteSettings, VerseScope } from "@/lib/types";

export const DEFAULT_PUBLIC_SETTINGS: SiteSettings = {
  customDailyPrompt: "",
  announcementBanner: "",
  allowRegistrations: true,
  allowAnonymous: true,
  maintenanceMode: false,
  maintenanceMessage: "O site está em manutenção. Volte daqui a pouco.",
};

async function parseJson<T>(response: Response): Promise<T> {
  return (await response.json()) as T;
}

export async function fetchMe() {
  const response = await fetch("/api/auth/me", { credentials: "include" });
  return parseJson<{ user: PublicUser | null; fallback?: boolean }>(response);
}

export async function fetchSiteSettings() {
  const response = await fetch("/api/settings", { credentials: "include" });
  const data = await parseJson<{ settings?: SiteSettings; fallback?: boolean }>(response);
  return data.settings ?? DEFAULT_PUBLIC_SETTINGS;
}

export async function fetchVerses(scope: VerseScope) {
  const response = await fetch(`/api/verses?scope=${scope}`, { credentials: "include" });
  const data = await parseJson<{ verses?: Poem[]; fallback?: boolean; error?: string }>(response);
  return { ok: response.ok, status: response.status, ...data };
}

export async function registerAccount(input: {
  handle: string;
  displayName: string;
  password: string;
  bio?: string;
  avatarColor?: string;
}) {
  const response = await fetch("/api/auth/register", {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  const data = await parseJson<{ user?: PublicUser; error?: string; fallback?: boolean }>(response);
  return { ok: response.ok, ...data };
}

export async function loginAccount(input: { handle: string; password: string }) {
  const response = await fetch("/api/auth/login", {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  const data = await parseJson<{ user?: PublicUser; error?: string; fallback?: boolean }>(response);
  return { ok: response.ok, ...data };
}

export async function logoutAccount() {
  await fetch("/api/auth/logout", { method: "POST", credentials: "include" });
}

export async function updateProfile(input: {
  displayName?: string;
  handle?: string;
  bio?: string;
  avatarColor?: string;
  avatarUrl?: string | null;
}) {
  const response = await fetch("/api/auth/me", {
    method: "PATCH",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  const data = await parseJson<{ user?: PublicUser; error?: string }>(response);
  return { ok: response.ok, ...data };
}

export async function createVerse(input: {
  content: string;
  emotion: string;
  isPublic: boolean;
  isAnonymous: boolean;
  promptText?: string;
}) {
  const response = await fetch("/api/verses", {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  const data = await parseJson<{ verse?: Poem; error?: string; fallback?: boolean }>(response);
  return { ok: response.ok, status: response.status, ...data };
}

export async function patchVerse(id: string, isPublic: boolean) {
  const response = await fetch(`/api/verses/${id}`, {
    method: "PATCH",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ isPublic }),
  });
  const data = await parseJson<{ verse?: Poem; error?: string }>(response);
  return { ok: response.ok, ...data };
}

export async function deleteVerse(id: string) {
  const response = await fetch(`/api/verses/${id}`, {
    method: "DELETE",
    credentials: "include",
  });
  const data = await parseJson<{ ok?: boolean; error?: string }>(response);
  return { ok: response.ok, ...data };
}

export async function reactToVerse(id: string, kind: ReactionKind) {
  const response = await fetch(`/api/verses/${id}/react`, {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ kind }),
  });
  const data = await parseJson<{
    verse?: Poem;
    active?: boolean;
    error?: string;
    fallback?: boolean;
  }>(response);
  return { ok: response.ok, ...data };
}

export async function fetchPublicCaderno(handle: string) {
  const response = await fetch(`/api/users/${encodeURIComponent(handle).replace(/\./g, "%2E")}`, {
    credentials: "include",
  });
  const data = await parseJson<{
    user?: {
      handle: string;
      displayName: string;
      bio: string;
      avatarColor: string;
      avatarUrl: string | null;
      createdAt: string;
    };
    verses?: Poem[];
    error?: string;
  }>(response);
  return { ok: response.ok, ...data };
}
