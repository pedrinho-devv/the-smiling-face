const DATA_URL_RE =
  /^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/]+={0,2})$/;
const MAX_HTTPS_URL_LENGTH = 500;
const GOOGLE_AVATAR_HOST_RE = /^lh[3-6]\.googleusercontent\.com$/i;

export function isGoogleAvatarHost(hostname: string) {
  return GOOGLE_AVATAR_HOST_RE.test(hostname);
}

export function isHttpsAvatarUrl(value: string) {
  if (value.length > MAX_HTTPS_URL_LENGTH) return false;
  try {
    const parsed = new URL(value);
    if (parsed.protocol !== "https:") return false;
    if (parsed.username || parsed.password) return false;
    return isGoogleAvatarHost(parsed.hostname);
  } catch {
    return false;
  }
}

export function isSafeAvatarSrc(value: string | null | undefined) {
  if (!value) return false;
  const trimmed = value.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith("https://")) return isHttpsAvatarUrl(trimmed);
  const compact = trimmed.replace(/\s+/g, "");
  return DATA_URL_RE.test(compact);
}

export function googlePictureUrl(value: string | null | undefined) {
  const trimmed = value?.trim() ?? "";
  if (!trimmed || !isHttpsAvatarUrl(trimmed)) return null;
  return trimmed;
}
