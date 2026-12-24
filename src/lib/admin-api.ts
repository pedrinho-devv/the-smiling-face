import type { AdminUser, AdminVerse, SiteSettings } from "@/lib/types";

async function parseJson<T>(response: Response): Promise<T> {
  return (await response.json()) as T;
}

export async function adminLogin(input: { email: string; password: string }) {
  const response = await fetch("/api/admin/login", {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  const data = await parseJson<{ ok?: boolean; user?: unknown; error?: string }>(response);
  return { ok: response.ok, status: response.status, ...data };
}

export async function adminLogout() {
  await fetch("/api/admin/logout", { method: "POST", credentials: "include" });
}

export type AdminOverview = {
  totalUsers: number;
  totalVerses: number;
  publicVerses: number;
  privateVerses: number;
  totalSmiles: number;
  totalWhispers: number;
  whisperBreakdown: { touched: number; same: number; saved: number };
  activeSessions: number;
  usersLast7d: number;
  versesLast7d: number;
  emotionBreakdown: { emotion: string; total: number }[];
  recentVerses: AdminVerse[];
  recentUsers: AdminUser[];
};

export async function fetchAdminOverview() {
  const response = await fetch("/api/admin/overview", { credentials: "include" });
  const data = await parseJson<AdminOverview & { error?: string }>(response);
  return { ok: response.ok, status: response.status, ...data };
}

export async function fetchAdminVerses(params: {
  q?: string;
  visibility?: string;
  emotion?: string;
  limit?: number;
  offset?: number;
}) {
  const search = new URLSearchParams();
  if (params.q) search.set("q", params.q);
  if (params.visibility) search.set("visibility", params.visibility);
  if (params.emotion) search.set("emotion", params.emotion);
  if (params.limit) search.set("limit", String(params.limit));
  if (params.offset) search.set("offset", String(params.offset));
  const response = await fetch(`/api/admin/verses?${search.toString()}`, {
    credentials: "include",
  });
  const data = await parseJson<{
    verses?: AdminVerse[];
    total?: number;
    error?: string;
  }>(response);
  return { ok: response.ok, status: response.status, ...data };
}

export async function patchAdminVerse(
  id: string,
  input: {
    content?: string;
    emotion?: string;
    isPublic?: boolean;
    isAnonymous?: boolean;
  },
) {
  const response = await fetch(`/api/admin/verses/${id}`, {
    method: "PATCH",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  const data = await parseJson<{ verse?: AdminVerse; error?: string }>(response);
  return { ok: response.ok, ...data };
}

export async function deleteAdminVerse(id: string) {
  const response = await fetch(`/api/admin/verses/${id}`, {
    method: "DELETE",
    credentials: "include",
  });
  const data = await parseJson<{ ok?: boolean; error?: string }>(response);
  return { ok: response.ok, ...data };
}

export async function fetchAdminUsers(params: { q?: string; limit?: number; offset?: number }) {
  const search = new URLSearchParams();
  if (params.q) search.set("q", params.q);
  if (params.limit) search.set("limit", String(params.limit));
  if (params.offset) search.set("offset", String(params.offset));
  const response = await fetch(`/api/admin/users?${search.toString()}`, {
    credentials: "include",
  });
  const data = await parseJson<{
    users?: AdminUser[];
    total?: number;
    error?: string;
  }>(response);
  return { ok: response.ok, status: response.status, ...data };
}

export async function patchAdminUser(
  id: string,
  input: {
    displayName?: string;
    handle?: string;
    bio?: string;
    isAdmin?: boolean;
    revokeSessions?: boolean;
  },
) {
  const response = await fetch(`/api/admin/users/${id}`, {
    method: "PATCH",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  const data = await parseJson<{ user?: AdminUser; error?: string }>(response);
  return { ok: response.ok, ...data };
}

export async function deleteAdminUser(id: string) {
  const response = await fetch(`/api/admin/users/${id}`, {
    method: "DELETE",
    credentials: "include",
  });
  const data = await parseJson<{ ok?: boolean; error?: string }>(response);
  return { ok: response.ok, ...data };
}

export async function fetchAdminSettings() {
  const response = await fetch("/api/admin/settings", { credentials: "include" });
  const data = await parseJson<{ settings?: SiteSettings; error?: string }>(response);
  return { ok: response.ok, status: response.status, ...data };
}

export async function patchAdminSettings(input: Partial<SiteSettings>) {
  const response = await fetch("/api/admin/settings", {
    method: "PATCH",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  const data = await parseJson<{ ok?: boolean; settings?: SiteSettings; error?: string }>(
    response,
  );
  return { ok: response.ok, ...data };
}
