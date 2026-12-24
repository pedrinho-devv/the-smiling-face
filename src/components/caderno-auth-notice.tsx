"use client";

import { useSearchParams } from "next/navigation";
import { cn } from "@/lib/utils";

const ERROR_COPY: Record<string, string> = {
  google_not_configured:
    "O login com Google ainda não está ligado neste caderno. Use @usuario e senha por enquanto.",
  google_failed:
    "Não consegui entrar com o Google agora. Tente de novo ou use @usuario e senha.",
  registrations_closed:
    "Os cadastros estão fechados no momento. Se você já tem conta, entre com Google ou @usuario.",
};

export function CadernoAuthNotice() {
  const searchParams = useSearchParams();
  const authError = searchParams.get("auth_error");
  const welcome = searchParams.get("welcome");

  const notice =
    welcome === "google"
      ? { tone: "welcome" as const, text: "Bem-vindo ao seu Caderno!" }
      : authError && ERROR_COPY[authError]
        ? { tone: "error" as const, text: ERROR_COPY[authError] }
        : null;

  if (!notice) return null;

  return (
    <p
      role="status"
      className={cn(
        "rounded-[22px] border-2 border-black px-4 py-3 text-sm font-bold shadow-[4px_4px_0_#111]",
        notice.tone === "welcome" ? "bg-[#FFD400] text-black" : "bg-white text-[#FF5B5B]",
      )}
    >
      {notice.text}
    </p>
  );
}
