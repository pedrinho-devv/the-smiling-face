import {
  googlePictureUrl,
  isHttpsAvatarUrl,
  isSafeAvatarSrc,
} from "@/lib/avatar-src";

const DATA_URL_RE =
  /^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/]+={0,2})$/;
const MAX_DATA_URL_BYTES = 200 * 1024;

export type AvatarUrlResult =
  | { ok: true; url: string | null }
  | { ok: false; error: string };

export { googlePictureUrl, isHttpsAvatarUrl, isSafeAvatarSrc };

function bytesMatchDeclaredType(kind: string, bytes: Buffer) {
  if (kind === "jpeg") {
    return bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  }
  if (kind === "png") {
    return (
      bytes.length >= 8 &&
      bytes[0] === 0x89 &&
      bytes[1] === 0x50 &&
      bytes[2] === 0x4e &&
      bytes[3] === 0x47 &&
      bytes[4] === 0x0d &&
      bytes[5] === 0x0a &&
      bytes[6] === 0x1a &&
      bytes[7] === 0x0a
    );
  }
  if (kind === "webp") {
    return (
      bytes.length >= 12 &&
      bytes.subarray(0, 4).toString("ascii") === "RIFF" &&
      bytes.subarray(8, 12).toString("ascii") === "WEBP"
    );
  }
  return false;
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
        error: "O link da foto precisa ser https do Google e ter até 500 letras.",
      };
    }
    return { ok: true, url: trimmed };
  }

  const compact = trimmed.replace(/\s+/g, "");
  const match = DATA_URL_RE.exec(compact);
  if (!match) {
    return {
      ok: false,
      error: "Use uma foto JPEG, PNG ou WebP, ou um link https do Google.",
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
  if (!bytesMatchDeclaredType(match[1], bytes)) {
    return { ok: false, error: "Essa foto não parece um JPEG, PNG ou WebP de verdade." };
  }

  return { ok: true, url: `data:image/${match[1]};base64,${match[2]}` };
}

export function sanitizeAvatarUrl(value: string | null | undefined) {
  if (!value) return null;
  const parsed = parseAvatarUrl(value);
  return parsed.ok ? parsed.url : null;
}
