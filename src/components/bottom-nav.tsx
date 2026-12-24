"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BookOpen, Folder, House, MessageCircle, Search } from "lucide-react";
import { motion } from "motion/react";
import { VOCAB } from "@/lib/vocabulary";
import { cn } from "@/lib/utils";

const ITEMS = [
  { href: "/", label: VOCAB.hoje, icon: House },
  { href: "/gavetas", label: VOCAB.gavetas, icon: Folder },
  { href: "/varal", label: VOCAB.varal, icon: MessageCircle },
  { href: "/buscar", label: VOCAB.buscar, icon: Search },
  { href: "/caderno", label: VOCAB.caderno, icon: BookOpen },
] as const;

export function BottomNav() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Navegação principal"
      className="pointer-events-none fixed inset-x-0 bottom-4 z-40 flex justify-center px-3"
    >
      <div className="pointer-events-auto flex items-center gap-0.5 rounded-full border-2 border-black bg-white px-1.5 py-1.5 shadow-[4px_4px_0_#111]">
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
              className="relative flex h-12 w-[58px] flex-col items-center justify-center rounded-full"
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
                  "relative z-10 h-4 w-4",
                  active ? "text-white" : "text-black",
                )}
                strokeWidth={2.4}
              />
              <span
                className={cn(
                  "relative z-10 mt-0.5 max-w-[54px] truncate text-[9px] font-extrabold leading-none",
                  active ? "text-white" : "text-black",
                )}
              >
                {item.label === VOCAB.caderno ? "Caderno" : item.label}
              </span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
