"use client";

import { useState } from "react";
import { SmilingFace } from "@/components/smiling-face";
import { Input } from "@/components/ui/input";
import { adminLogin } from "@/lib/admin-api";
import { refreshRemote } from "@/lib/client-store";

export function AdminLogin({ onSuccess }: { onSuccess: () => void }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setPending(true);
    setError(null);
    const result = await adminLogin({ email, password });
    setPending(false);
    if (!result.ok) {
      setError(result.error ?? "E-mail ou senha inválidos.");
      return;
    }
    await refreshRemote();
    onSuccess();
  }

  return (
    <div className="flex min-h-[70dvh] items-center justify-center">
      <section className="w-full max-w-md rounded-[28px] border-2 border-black bg-white p-5 shadow-[6px_6px_0_#111]">
        <div className="mb-5 flex items-center gap-3">
          <SmilingFace emotion="leve" className="h-14 w-14" glow />
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-neutral-500">
              the smiling face
            </p>
            <h1 className="text-3xl font-extrabold tracking-tight">Painel Adm</h1>
          </div>
        </div>

        <form className="space-y-3" onSubmit={(event) => void handleSubmit(event)}>
          <label className="block text-xs font-bold uppercase tracking-wide">
            E-mail
            <Input
              className="mt-1"
              type="email"
              name="email"
              autoComplete="username"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="seu e-mail"
              required
            />
          </label>
          <label className="block text-xs font-bold uppercase tracking-wide">
            Senha
            <Input
              className="mt-1"
              type="password"
              name="password"
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="Senha"
              required
            />
          </label>
          {error ? <p className="text-sm font-semibold text-[#FF5B5B]">{error}</p> : null}
          <button
            type="submit"
            disabled={pending}
            className="inline-flex h-12 w-full items-center justify-center rounded-full bg-black text-sm font-bold text-white disabled:opacity-60"
          >
            {pending ? "Entrando..." : "Entrar no painel"}
          </button>
        </form>
      </section>
    </div>
  );
}
