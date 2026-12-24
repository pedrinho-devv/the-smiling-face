const DATA_URL_RE =
  /^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/]+={0,2})$/;
const MAX_DATA_URL_BYTES = 200 * 1024;
const MAX_HTTPS_URL_LENGTH = 500;

export type AvatarUrlResult =
  | { ok: true; url: string | null }
  | { ok: false; error: string };

export function isHttpsAvatarUrl(value: string) {
  if (value.length > MAX_HTTPS_URL_LENGTH) return false;
  try {
    const parsed = new URL(value);
    return parsed.protocol === "https:";
  } catch {
    return false;
  }
}

export function parseAvatarUrl(value: unknown): AvatarUrlResult {
  if (value === null || value === undefined) {
    return { ok: true, url: null };
  }
  if (typeof value !== "string") {
    return { ok: false, error: "Essa foto não vale. Envie um JPEG, PNG ou WebP." };
  }

  const trimmed = value.trim();
  if (!trimmed) {
    return { ok: true, url: null };
  }

  if (trimmed.startsWith("https://")) {
    if (!isHttpsAvatarUrl(trimmed)) {
      return {
        ok: false,
        error: "O link da foto precisa ser https e ter até 500 letras.",
      };
    }
    return { ok: true, url: trimmed };
  }

  const compact = trimmed.replace(/\s+/g, "");
  const match = DATA_URL_RE.exec(compact);
  if (!match) {
    return {
      ok: false,
      error: "Use uma foto JPEG, PNG ou WebP, ou um link https.",
    };
  }

  let bytes: Buffer;
  try {
    bytes = Buffer.from(match[2], "base64");
  } catch {
    return { ok: false, error: "Não consegui ler essa foto." };
  }

  if (bytes.length === 0) {
    return { ok: false, error: "Essa foto chegou vazia. Tente outra." };
  }
  if (bytes.length > MAX_DATA_URL_BYTES) {
    return {
      ok: false,
      error: "A foto precisa ter no máximo 200 KB depois de compactar.",
    };
  }

  return { ok: true, url: `data:image/${match[1]};base64,${match[2]}` };
}

export function googlePictureUrl(value: string | null | undefined) {
  const trimmed = value?.trim() ?? "";
  if (!trimmed || !isHttpsAvatarUrl(trimmed)) return null;
  return trimmed;
}
