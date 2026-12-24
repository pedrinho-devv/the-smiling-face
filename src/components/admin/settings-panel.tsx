"use client";

import { useEffect, useState } from "react";
import { fetchAdminSettings, patchAdminSettings } from "@/lib/admin-api";
import type { SiteSettings } from "@/lib/types";
import { DEFAULT_PUBLIC_SETTINGS } from "@/lib/api";

export function SettingsPanel() {
  const [settings, setSettings] = useState<SiteSettings>(DEFAULT_PUBLIC_SETTINGS);
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  useEffect(() => {
    void fetchAdminSettings().then((result) => {
      if (result.settings) setSettings(result.settings);
    });
  }, []);

  async function save() {
    setPending(true);
    setError(null);
    setStatus(null);
    const result = await patchAdminSettings(settings);
    setPending(false);
    if (!result.ok || !result.settings) {
      setError(result.error ?? "Não consegui salvar as regras.");
      return;
    }
    setSettings(result.settings);
    setStatus("Regras salvas.");
  }

  return (
    <div className="space-y-4 rounded-[28px] border-2 border-black bg-white p-4 shadow-[6px_6px_0_#111]">
      <Toggle
        label="Permitir cadastros"
        checked={settings.allowRegistrations}
        onChange={(allowRegistrations) => setSettings((current) => ({ ...current, allowRegistrations }))}
      />
      <Toggle
        label="Permitir versos anônimos"
        checked={settings.allowAnonymous}
        onChange={(allowAnonymous) => setSettings((current) => ({ ...current, allowAnonymous }))}
      />
      <Toggle
        label="Modo manutenção"
        checked={settings.maintenanceMode}
        onChange={(maintenanceMode) => setSettings((current) => ({ ...current, maintenanceMode }))}
      />

      <label className="block text-xs font-bold uppercase tracking-wide">
        Pergunta do dia
        <textarea
          value={settings.customDailyPrompt}
          onChange={(event) =>
            setSettings((current) => ({
              ...current,
              customDailyPrompt: event.target.value.slice(0, 240),
            }))
          }
          placeholder="Deixe vazio para usar a pergunta automática"
          className="mt-1 min-h-[80px] w-full rounded-[18px] border-2 border-black bg-[#FAF7F2] p-3 text-sm outline-none"
        />
      </label>

      <label className="block text-xs font-bold uppercase tracking-wide">
        Aviso no topo
        <textarea
          value={settings.announcementBanner}
          onChange={(event) =>
            setSettings((current) => ({
              ...current,
              announcementBanner: event.target.value.slice(0, 240),
            }))
          }
          placeholder="Texto do banner, se quiser"
          className="mt-1 min-h-[80px] w-full rounded-[18px] border-2 border-black bg-[#FAF7F2] p-3 text-sm outline-none"
        />
      </label>

      <label className="block text-xs font-bold uppercase tracking-wide">
        Mensagem de manutenção
        <textarea
          value={settings.maintenanceMessage}
          onChange={(event) =>
            setSettings((current) => ({
              ...current,
              maintenanceMessage: event.target.value.slice(0, 280),
            }))
          }
          className="mt-1 min-h-[80px] w-full rounded-[18px] border-2 border-black bg-[#FAF7F2] p-3 text-sm outline-none"
        />
      </label>

      {error ? <p className="text-sm font-semibold text-[#FF5B5B]">{error}</p> : null}
      {status ? <p className="text-sm font-semibold text-neutral-700">{status}</p> : null}

      <button
        type="button"
        onClick={() => void save()}
        disabled={pending}
        className="inline-flex h-12 w-full items-center justify-center rounded-full bg-black text-sm font-bold text-white disabled:opacity-60"
      >
        {pending ? "Salvando..." : "Salvar regras"}
      </button>
    </div>
  );
}

function Toggle({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <button
      type="button"
      onClick={() => onChange(!checked)}
      className="flex h-12 w-full items-center justify-between rounded-full border-2 border-black bg-[#FAF7F2] px-4 text-sm font-extrabold"
    >
      <span>{label}</span>
      <span className={checked ? "text-black" : "text-neutral-400"}>
        {checked ? "Ligado" : "Desligado"}
      </span>
    </button>
  );
}
