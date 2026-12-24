"use client";

import { useEffect, useState } from "react";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  deleteAdminUser,
  fetchAdminUsers,
  patchAdminUser,
} from "@/lib/admin-api";
import type { AdminUser } from "@/lib/types";

export function UsersPanel({ currentUserId }: { currentUserId: string }) {
  const [q, setQ] = useState("");
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [total, setTotal] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState<AdminUser | null>(null);
  const [pendingDelete, setPendingDelete] = useState<AdminUser | null>(null);

  async function load() {
    const result = await fetchAdminUsers({ q, limit: 50 });
    if (!result.ok) {
      setError(result.error ?? "Não consegui carregar os usuários.");
      return;
    }
    setError(null);
    setUsers(result.users ?? []);
    setTotal(result.total ?? 0);
  }

  useEffect(() => {
    let cancelled = false;
    void fetchAdminUsers({ limit: 50 }).then((result) => {
      if (cancelled) return;
      if (!result.ok) {
        setError(result.error ?? "Não consegui carregar os usuários.");
        return;
      }
      setError(null);
      setUsers(result.users ?? []);
      setTotal(result.total ?? 0);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="space-y-4">
      <div className="grid gap-2 md:grid-cols-[1fr_auto]">
        <Input
          value={q}
          onChange={(event) => setQ(event.target.value)}
          placeholder="Buscar @, nome ou e-mail"
          aria-label="Buscar usuários"
        />
        <button
          type="button"
          onClick={() => void load()}
          className="h-12 rounded-full bg-black px-4 text-sm font-bold text-white"
        >
          Buscar
        </button>
      </div>
      <p className="text-xs font-bold text-neutral-500">{total} usuários</p>
      {error ? <p className="text-sm font-semibold text-[#FF5B5B]">{error}</p> : null}

      <div className="space-y-3">
        {users.map((user) => (
          <article
            key={user.id}
            className="rounded-[22px] border-2 border-black bg-white p-4"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-lg font-extrabold">{user.displayName}</p>
                <p className="text-xs font-semibold text-neutral-500">
                  @{user.handle}
                  {user.email ? ` · ${user.email}` : ""}
                  {user.isAdmin ? " · admin" : ""}
                  {user.hasGoogle ? " · Google" : ""}
                </p>
              </div>
              <span
                className="h-8 w-8 rounded-full border-2 border-black"
                style={{ background: user.avatarColor }}
              />
            </div>
            <p className="mt-2 text-sm text-neutral-600">{user.bio || "Sem bio."}</p>
            <p className="mt-2 text-[11px] font-bold text-neutral-500">
              {user.publicVerseCount} no varal · {user.privateVerseCount} privados ·{" "}
              {user.activeSessionsCount} sessões
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setEditing(user)}
                className="h-9 rounded-full border-2 border-black bg-[#FFD400] px-3 text-xs font-bold"
              >
                Editar
              </button>
              <button
                type="button"
                onClick={() =>
                  void patchAdminUser(user.id, { revokeSessions: true }).then(() => load())
                }
                className="h-9 rounded-full border-2 border-black bg-white px-3 text-xs font-bold"
              >
                Encerrar sessões
              </button>
              {user.id === currentUserId ? null : (
                <button
                  type="button"
                  onClick={() => setPendingDelete(user)}
                  className="h-9 rounded-full border-2 border-black bg-white px-3 text-xs font-bold"
                >
                  Apagar
                </button>
              )}
            </div>
          </article>
        ))}
      </div>

      {editing ? (
        <UserEditor
          key={editing.id}
          user={editing}
          currentUserId={currentUserId}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            void load();
          }}
        />
      ) : null}

      <Dialog open={Boolean(pendingDelete)} onOpenChange={() => setPendingDelete(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Apagar esta conta?</DialogTitle>
            <DialogDescription>
              Isso remove o caderno, as sessões e os versos dessa pessoa.
            </DialogDescription>
          </DialogHeader>
          <button
            type="button"
            onClick={() => {
              if (!pendingDelete) return;
              void deleteAdminUser(pendingDelete.id).then((result) => {
                if (!result.ok) {
                  setError(result.error ?? "Não consegui apagar.");
                  return;
                }
                setPendingDelete(null);
                void load();
              });
            }}
            className="h-11 rounded-full bg-[#FF5B5B] text-sm font-bold text-white"
          >
            Apagar conta
          </button>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function UserEditor({
  user,
  currentUserId,
  onClose,
  onSaved,
}: {
  user: AdminUser;
  currentUserId: string;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [displayName, setDisplayName] = useState(user.displayName);
  const [handle, setHandle] = useState(user.handle);
  const [bio, setBio] = useState(user.bio);
  const [isAdmin, setIsAdmin] = useState(user.isAdmin);
  const [error, setError] = useState<string | null>(null);

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Editar usuário</DialogTitle>
          <DialogDescription>Nome, @, bio e acesso de administrador.</DialogDescription>
        </DialogHeader>
        <Input value={displayName} onChange={(event) => setDisplayName(event.target.value)} aria-label="Nome" />
        <Input value={handle} onChange={(event) => setHandle(event.target.value)} aria-label="Handle" />
        <textarea
          value={bio}
          onChange={(event) => setBio(event.target.value.slice(0, 160))}
          className="min-h-[80px] w-full rounded-[18px] border-2 border-black bg-white p-3 text-sm outline-none"
        />
        <label className="flex items-center gap-2 text-sm font-bold">
          <input
            type="checkbox"
            checked={isAdmin}
            disabled={user.id === currentUserId}
            onChange={(event) => setIsAdmin(event.target.checked)}
          />
          Administrador
        </label>
        {error ? <p className="text-sm font-semibold text-[#FF5B5B]">{error}</p> : null}
        <button
          type="button"
          onClick={() => {
            void patchAdminUser(user.id, {
              displayName,
              handle,
              bio,
              isAdmin,
            }).then((result) => {
              if (!result.ok) {
                setError(result.error ?? "Não consegui salvar.");
                return;
              }
              onSaved();
            });
          }}
          className="h-11 rounded-full bg-black text-sm font-bold text-white"
        >
          Salvar usuário
        </button>
      </DialogContent>
    </Dialog>
  );
}
