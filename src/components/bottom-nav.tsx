"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Folder, House, MessageCircle, Search } from "lucide-react";
import { motion } from "motion/react";
import { cn } from "@/lib/utils";

const ITEMS = [
  { href: "/", label: "Hoje", icon: House },
  { href: "/pastas", label: "Pastas", icon: Folder },
  { href: "/mural", label: "Mural", icon: MessageCircle },
  { href: "/buscar", label: "Buscar", icon: Search },
] as const;

export function BottomNav() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Navegação principal"
      className="pointer-events-none fixed inset-x-0 bottom-4 z-40 flex justify-center px-4"
    >
      <div className="pointer-events-auto flex items-center gap-1 rounded-full border-2 border-black bg-white px-2 py-2 shadow-[4px_4px_0_#111]">
        {ITEMS.map((item) => {
          const active =
            item.href === "/"
              ? pathname === "/"
              : pathname.startsWith(item.href);
          const Icon = item.icon;

          return (
            <Link
              key={item.href}
              href={item.href}
              aria-label={item.label}
              aria-current={active ? "page" : undefined}
              className="relative flex h-12 w-12 items-center justify-center rounded-full"
            >
              {active ? (
                <motion.span
                  layoutId="nav-active"
                  className="absolute inset-0 rounded-full bg-black"
                  transition={{ type: "spring", stiffness: 380, damping: 28 }}
                />
              ) : null}
              <Icon
                className={cn(
                  "relative z-10 h-5 w-5",
                  active ? "text-white" : "text-black",
                )}
                strokeWidth={2.4}
              />
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
