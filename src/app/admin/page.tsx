"use client";

import { useCallback, useEffect, useState } from "react";
import { AdminDashboard } from "@/components/admin/admin-dashboard";
import { AdminLogin } from "@/components/admin/admin-login";
import { fetchMe } from "@/lib/api";
import { refreshRemote } from "@/lib/client-store";
import type { PublicUser } from "@/lib/types";

export default function AdminPage() {
  const [user, setUser] = useState<PublicUser | null>(null);
  const [ready, setReady] = useState(false);

  const applyMe = useCallback((next: PublicUser | null) => {
    setUser(next);
    setReady(true);
  }, []);

  useEffect(() => {
    let cancelled = false;
    void fetchMe().then((me) => {
      if (!cancelled) applyMe(me.user);
    });
    return () => {
      cancelled = true;
    };
  }, [applyMe]);

  if (!ready) {
    return (
      <p className="py-20 text-center text-sm font-semibold text-neutral-600">
        Abrindo o painel...
      </p>
    );
  }

  if (!user?.isAdmin) {
    return (
      <AdminLogin
        onSuccess={() => {
          void fetchMe().then((me) => applyMe(me.user));
        }}
      />
    );
  }

  return (
    <AdminDashboard
      currentUserId={user.id}
      onLogout={() => {
        void refreshRemote().then(() => fetchMe().then((me) => applyMe(me.user)));
      }}
    />
  );
}
