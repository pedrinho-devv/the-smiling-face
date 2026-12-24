import { NextResponse } from "next/server";
import { parseAvatarUrl } from "@/lib/avatar";
import {
  findUserByHandle,
  getSessionUser,
  getVerseCounts,
  isValidAvatarColor,
  isValidHandle,
  normalizeHandle,
  toPublicUser,
} from "@/lib/auth";
import { ensureUserSchema, getSql, hasDatabase } from "@/lib/db";
import {
  asOptionalString,
  asTrimmedString,
  jsonError,
  readJsonObject,
  rejectCrossOrigin,
} from "@/lib/http";

export const runtime = "nodejs";

export async function GET() {
  if (!hasDatabase()) {
    return NextResponse.json({ user: null, fallback: true });
  }
  const user = await getSessionUser();
  return NextResponse.json({ user });
}

export async function PATCH(request: Request) {
  const csrf = rejectCrossOrigin(request);
  if (csrf) return csrf;

  if (!hasDatabase()) {
    return jsonError("As contas precisam do banco.", 503, { fallback: true });
  }

  const current = await getSessionUser();
  if (!current) {
    return jsonError("Entre no seu caderno para editar o perfil.", 401);
  }

  const parsed = await readJsonObject(request);
  if (!parsed.ok) return jsonError(parsed.error, 400);
  const body = parsed.body;

  const displayName =
    body.displayName === undefined
      ? current.displayName
      : asTrimmedString(body.displayName, 50);
  const handleRaw =
    body.handle === undefined ? current.handle : asTrimmedString(body.handle, 40);
  const bio = body.bio === undefined ? current.bio : asOptionalString(body.bio, 160);
  const avatarColor =
    body.avatarColor === undefined
      ? current.avatarColor
      : asTrimmedString(body.avatarColor, 16);

  if (!displayName || !handleRaw || bio === null || !avatarColor) {
    return jsonError("Não consegui ler esse pedido.", 400);
  }

  const handle = normalizeHandle(handleRaw);

  if (displayName.length < 1 || displayName.length > 50) {
    return jsonError("Escolha um nome de até 50 letras.", 400);
  }
  if (!isValidHandle(handle)) {
    return jsonError(
      "O @usuário precisa ter 2 a 30 letras minúsculas, números, ponto, hífen ou _.",
      400,
    );
  }
  if (bio.length > 160) {
    return jsonError("A bio pode ter até 160 letras.", 400);
  }
  if (!isValidAvatarColor(avatarColor)) {
    return jsonError("Essa cor de caderno não vale.", 400);
  }

  let avatarUrl = current.avatarUrl;
  if ("avatarUrl" in body) {
    const parsedAvatar = parseAvatarUrl(body.avatarUrl ?? null);
    if (!parsedAvatar.ok) {
      return jsonError(parsedAvatar.error, 400);
    }
    avatarUrl = parsedAvatar.url;
  }

  const sql = getSql();
  if (!sql) {
    return jsonError("Banco indisponível.", 503, { fallback: true });
  }
  await ensureUserSchema();

  if (handle !== current.handle) {
    const taken = await findUserByHandle(handle);
    if (taken && taken.id !== current.id) {
      return jsonError("Esse @usuário já tem um caderno. Escolha outro.", 409);
    }
  }

  try {
    const [userRows] = await sql.transaction([
      sql`
        UPDATE users
        SET
          display_name = ${displayName},
          handle = ${handle},
          bio = ${bio},
          avatar_color = ${avatarColor},
          avatar_url = ${avatarUrl}
        WHERE id = ${current.id}
        RETURNING id, handle, display_name, bio, avatar_color, avatar_url, created_at, is_admin
      `,
      sql`
        UPDATE verses
        SET author_handle = ${handle}
        WHERE user_id = ${current.id}
          AND is_anonymous = false
      `,
    ]);
    const row = userRows[0] as {
      id: string;
      handle: string;
      display_name: string;
      bio: string;
      avatar_color: string;
      avatar_url: string | null;
      created_at: string | Date;
      is_admin: boolean;
    };

    const counts = await getVerseCounts(current.id);
    return NextResponse.json({ user: toPublicUser(row, counts) });
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    if (/unique|duplicate|users_handle_key/i.test(message)) {
      return jsonError("Esse @usuário já tem um caderno. Escolha outro.", 409);
    }
    return jsonError("Não consegui guardar o perfil agora.", 500);
  }
}
