"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";
import { BottomNav } from "@/components/bottom-nav";
import { useApp } from "@/components/app-provider";
import { SmilingFace } from "@/components/smiling-face";

export function SiteChrome({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { settings, user } = useApp();
  const isAdminRoute = pathname.startsWith("/admin");
  const isAdmin = Boolean(user?.isAdmin);
  const showMaintenance =
    settings.maintenanceMode && !isAdminRoute && !isAdmin;

  return (
    <>
      {settings.announcementBanner && !isAdminRoute ? (
        <div className="border-b-2 border-black bg-[#FFD400] px-4 py-2 text-center text-sm font-bold text-black">
          {settings.announcementBanner}
        </div>
      ) : null}

      {settings.maintenanceMode && isAdmin && !isAdminRoute ? (
        <div className="border-b-2 border-black bg-[#111] px-4 py-2 text-center text-xs font-extrabold uppercase tracking-[0.16em] text-[#FFD400]">
          Modo manutenção ativo
        </div>
      ) : null}

      <div
        className={
          isAdminRoute
            ? "mx-auto min-h-dvh w-full max-w-5xl px-4 pb-10 pt-6"
            : "mx-auto min-h-dvh w-full max-w-[440px] px-4 pb-36 pt-6 md:max-w-[560px]"
        }
      >
        {showMaintenance ? (
          <MaintenanceScreen message={settings.maintenanceMessage} />
        ) : (
          children
        )}
      </div>

      {isAdminRoute || showMaintenance ? null : <BottomNav />}
    </>
  );
}

function MaintenanceScreen({ message }: { message: string }) {
  return (
    <div className="flex min-h-[70dvh] flex-col items-center justify-center text-center">
      <div className="rounded-[32px] border-2 border-black bg-white p-6 shadow-[6px_6px_0_#111]">
        <SmilingFace emotion="em-paz" className="mx-auto h-20 w-20" glow />
        <p className="mt-4 text-[11px] font-bold uppercase tracking-[0.22em] text-neutral-500">
          the smiling face
        </p>
        <h1 className="mt-2 text-3xl font-extrabold tracking-tight">
          Voltamos já
        </h1>
        <p className="mt-3 text-sm font-semibold text-neutral-600">{message}</p>
      </div>
    </div>
  );
}
