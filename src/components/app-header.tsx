import { FaceBadge } from "@/components/smiling-face";
import { cn } from "@/lib/utils";

export function AppHeader({
  kicker,
  title,
}: {
  kicker?: string;
  title: string;
}) {
  const handleKicker = Boolean(kicker?.startsWith("@"));
  return (
    <header className="mb-5 flex items-start justify-between gap-3">
      <div>
        <p
          className={cn(
            "text-[11px] font-bold text-neutral-500",
            handleKicker ? "tracking-wide" : "uppercase tracking-[0.22em]",
          )}
        >
          {kicker ?? "the smiling face"}
        </p>
        <h1 className="text-[40px] font-extrabold leading-none tracking-tight text-black">
          {title}
        </h1>
      </div>
      <FaceBadge />
    </header>
  );
}
