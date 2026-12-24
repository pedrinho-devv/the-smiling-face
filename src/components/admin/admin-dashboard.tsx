"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { OverviewPanel } from "@/components/admin/overview-panel";
import { SettingsPanel } from "@/components/admin/settings-panel";
import { UsersPanel } from "@/components/admin/users-panel";
import { VersesPanel } from "@/components/admin/verses-panel";
import { adminLogout, fetchAdminOverview, type AdminOverview } from "@/lib/admin-api";
import { cn } from "@/lib/utils";

const TABS = [
  ["visao", "Visão Geral"],
  ["versos", "Versos"],
  ["usuarios", "Usuários"],
  ["site", "Site & Regras"],
] as const;

type Tab = (typeof TABS)[number][0];

export function AdminDashboard({
  currentUserId,
  onLogout,
}: {
  currentUserId: string;
  onLogout: () => void;
}) {
  const [tab, setTab] = useState<Tab>("visao");
  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void fetchAdminOverview().then((result) => {
      if (!result.ok) {
        setError(result.error ?? "Não consegui carregar o painel.");
        return;
      }
      setOverview(result);
    });
  }, []);

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-neutral-500">
            the smiling face
          </p>
          <h1 className="text-[40px] font-extrabold leading-none tracking-tight">Painel Adm</h1>
        </div>
        <div className="flex gap-2">
          <Link
            href="/"
            className="inline-flex h-11 items-center rounded-full border-2 border-black bg-white px-4 text-sm font-bold"
          >
            Ver o site
          </Link>
          <button
            type="button"
            onClick={() => {
              void adminLogout().then(onLogout);
            }}
            className="inline-flex h-11 items-center rounded-full bg-black px-4 text-sm font-bold text-white"
          >
            Sair
          </button>
        </div>
      </header>

      <div className="grid grid-cols-2 gap-2 rounded-[24px] border-2 border-black bg-white p-1 md:grid-cols-4">
        {TABS.map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={cn(
              "h-11 rounded-full text-xs font-extrabold md:text-sm",
              tab === id ? "bg-black text-white" : "text-black",
            )}
          >
            {label}
          </button>
        ))}
      </div>

      {error ? <p className="text-sm font-semibold text-[#FF5B5B]">{error}</p> : null}

      {tab === "visao" ? (
        overview ? (
          <OverviewPanel
            data={overview}
            onOpenTab={(next) => setTab(next)}
          />
        ) : (
          <p className="text-sm font-semibold text-neutral-600">Carregando números...</p>
        )
      ) : null}
      {tab === "versos" ? <VersesPanel /> : null}
      {tab === "usuarios" ? <UsersPanel currentUserId={currentUserId} /> : null}
      {tab === "site" ? <SettingsPanel /> : null}
    </div>
  );
}
