"use client";

import { EMOTIONS, isEmotionId } from "@/lib/emotions";
import type { AdminOverview } from "@/lib/admin-api";

export function OverviewPanel({
  data,
  onOpenTab,
}: {
  data: AdminOverview;
  onOpenTab: (tab: "versos" | "usuarios" | "site") => void;
}) {
  const cards = [
    ["Usuários", data.totalUsers],
    ["Versos", data.totalVerses],
    ["No Varal", data.publicVerses],
    ["Só pra mim", data.privateVerses],
    ["Sorrisos", data.totalSmiles],
    ["Bilhetes", data.totalWhispers],
    ["Sessões ativas", data.activeSessions],
    ["Novos em 7 dias", data.usersLast7d],
    ["Versos em 7 dias", data.versesLast7d],
  ] as const;

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
        {cards.map(([label, value]) => (
          <article
            key={label}
            className="rounded-[22px] border-2 border-black bg-white p-4 shadow-[4px_4px_0_#111]"
          >
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-neutral-500">
              {label}
            </p>
            <p className="mt-1 text-3xl font-extrabold">{value}</p>
          </article>
        ))}
      </div>

      <section className="rounded-[28px] border-2 border-black bg-white p-4">
        <h2 className="text-lg font-extrabold">Emoções</h2>
        <div className="mt-3 flex flex-wrap gap-2">
          {data.emotionBreakdown.length === 0 ? (
            <p className="text-sm text-neutral-600">Ainda não há versos.</p>
          ) : (
            data.emotionBreakdown.map((item) => {
              const meta = isEmotionId(item.emotion) ? EMOTIONS[item.emotion] : null;
              return (
                <span
                  key={item.emotion}
                  className="rounded-full border-2 border-black px-3 py-1 text-xs font-extrabold"
                  style={{
                    background: meta?.color ?? "#FAF7F2",
                    color: meta?.ink ?? "#111",
                  }}
                >
                  {meta?.label ?? item.emotion} · {item.total}
                </span>
              );
            })
          )}
        </div>
        <p className="mt-3 text-xs font-semibold text-neutral-500">
          Bilhetes: {data.whisperBreakdown.touched} me tocou · {data.whisperBreakdown.same} senti
          igual · {data.whisperBreakdown.saved} guardei
        </p>
      </section>

      <div className="grid gap-3 md:grid-cols-3">
        <button
          type="button"
          onClick={() => onOpenTab("versos")}
          className="h-12 rounded-full border-2 border-black bg-[#FFD400] text-sm font-extrabold"
        >
          Gerenciar versos
        </button>
        <button
          type="button"
          onClick={() => onOpenTab("usuarios")}
          className="h-12 rounded-full border-2 border-black bg-white text-sm font-extrabold"
        >
          Gerenciar usuários
        </button>
        <button
          type="button"
          onClick={() => onOpenTab("site")}
          className="h-12 rounded-full border-2 border-black bg-black text-sm font-extrabold text-white"
        >
          Site e regras
        </button>
      </div>

      <section className="grid gap-4 md:grid-cols-2">
        <div className="rounded-[28px] border-2 border-black bg-white p-4">
          <h2 className="text-lg font-extrabold">Versos recentes</h2>
          <div className="mt-3 space-y-3">
            {data.recentVerses.map((verse) => (
              <article key={verse.id} className="rounded-[18px] border-2 border-black/10 bg-[#FAF7F2] p-3">
                <p className="line-clamp-3 font-serif text-base">{verse.content}</p>
                <p className="mt-1 text-[11px] font-bold text-neutral-500">
                  {verse.isAnonymous ? "Anônimo" : verse.authorHandle ? `@${verse.authorHandle}` : "Sem autor"} ·{" "}
                  {verse.isPublic ? "Varal" : "Gaveta"}
                </p>
              </article>
            ))}
          </div>
        </div>
        <div className="rounded-[28px] border-2 border-black bg-white p-4">
          <h2 className="text-lg font-extrabold">Usuários recentes</h2>
          <div className="mt-3 space-y-3">
            {data.recentUsers.map((user) => (
              <article key={user.id} className="rounded-[18px] border-2 border-black/10 bg-[#FAF7F2] p-3">
                <p className="font-extrabold">{user.displayName}</p>
                <p className="text-xs font-semibold text-neutral-500">
                  @{user.handle}
                  {user.isAdmin ? " · admin" : ""}
                </p>
              </article>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
