import { NextResponse } from "next/server";

const MUTATING_METHODS = new Set(["POST", "PUT", "PATCH", "DELETE"]);

export function asTrimmedString(value: unknown, maxLength: number) {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (trimmed.length > maxLength) return null;
  return trimmed;
}

export function asOptionalString(value: unknown, maxLength: number) {
  if (value === undefined || value === null) return "";
  return asTrimmedString(value, maxLength);
}

export function asBoolean(value: unknown) {
  return typeof value === "boolean" ? value : null;
}

export async function readJsonObject(request: Request) {
  try {
    const body = (await request.json()) as unknown;
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return { ok: false as const, error: "Não consegui ler esse pedido." };
    }
    return { ok: true as const, body: body as Record<string, unknown> };
  } catch {
    return { ok: false as const, error: "Não consegui ler esse pedido." };
  }
}

export function jsonError(error: string, status: number, extra?: Record<string, unknown>) {
  return NextResponse.json({ error, ...extra }, { status });
}

function firstHeaderValue(value: string | null) {
  return value?.split(",")[0]?.trim() || null;
}

function hostnameOf(value: string | null) {
  if (!value) return null;
  try {
    return new URL(value).host.toLowerCase();
  } catch {
    return null;
  }
}

export function requestHost(request: Request) {
  const forwardedHost = firstHeaderValue(request.headers.get("x-forwarded-host"));
  const host = forwardedHost || request.headers.get("host");
  if (host) return host.toLowerCase();
  try {
    return new URL(request.url).host.toLowerCase();
  } catch {
    return null;
  }
}

export function isSameOriginMutation(request: Request) {
  if (!MUTATING_METHODS.has(request.method.toUpperCase())) return true;
  if (process.env.NODE_ENV !== "production") return true;

  const expectedHost = requestHost(request);
  if (!expectedHost) return false;

  const originHost = hostnameOf(request.headers.get("origin"));
  if (originHost) return originHost === expectedHost;

  const refererHost = hostnameOf(request.headers.get("referer"));
  if (refererHost) return refererHost === expectedHost;

  return false;
}

export function rejectCrossOrigin(request: Request) {
  if (isSameOriginMutation(request)) return null;
  return jsonError("Pedido bloqueado por segurança.", 403);
}

export function clientIp(request: Request) {
  const forwarded = firstHeaderValue(request.headers.get("x-forwarded-for"));
  if (forwarded) return forwarded;
  const realIp = request.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;
  return "unknown";
}

export function safeInternalPath(value: string | null | undefined, fallback = "/caderno") {
  if (!value) return fallback;
  const trimmed = value.trim();
  if (!trimmed.startsWith("/") || trimmed.startsWith("//") || trimmed.includes("\\")) {
    return fallback;
  }
  if (trimmed.includes("://") || trimmed.includes("@")) {
    return fallback;
  }
  try {
    const parsed = new URL(trimmed, "https://the-smiling-face.invalid");
    if (parsed.origin !== "https://the-smiling-face.invalid") return fallback;
    if (!parsed.pathname.startsWith("/") || parsed.pathname.startsWith("//")) {
      return fallback;
    }
    return `${parsed.pathname}${parsed.search}${parsed.hash}`;
  } catch {
    return fallback;
  }
}
