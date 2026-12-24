import { FaceBadge } from "@/components/smiling-face";

export function AppHeader({
  kicker,
  title,
}: {
  kicker?: string;
  title: string;
}) {
  return (
    <header className="mb-5 flex items-start justify-between gap-3">
      <div>
        <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-neutral-500">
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
