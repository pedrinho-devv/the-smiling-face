import { SmilingFace } from "@/components/smiling-face";
import { cn } from "@/lib/utils";

export function ProfileAvatar({
  src,
  color = "#FFD400",
  name,
  size = "md",
  anonymous = false,
  className,
}: {
  src?: string | null;
  color?: string | null;
  name?: string | null;
  size?: "sm" | "md" | "lg";
  anonymous?: boolean;
  className?: string;
}) {
  const dimension =
    size === "lg" ? "h-20 w-20 text-2xl" : size === "sm" ? "h-11 w-11 text-sm" : "h-16 w-16 text-xl";
  const initial = (name ?? "").replace(/^@/, "").trim().charAt(0).toUpperCase();

  if (anonymous) {
    return (
      <div
        className={cn(
          "flex items-center justify-center overflow-hidden rounded-full border-2 border-black bg-white",
          dimension,
          className,
        )}
      >
        <SmilingFace className={size === "lg" ? "h-12 w-12" : size === "sm" ? "h-8 w-8" : "h-10 w-10"} />
      </div>
    );
  }

  return (
    <div
      className={cn(
        "flex items-center justify-center overflow-hidden rounded-full border-2 border-black font-extrabold text-black",
        dimension,
        className,
      )}
      style={{ background: color || "#FFD400" }}
    >
      {src ? (
        // Profile photos are user-provided data URLs or https links.
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt="" className="h-full w-full object-cover" />
      ) : (
        <span aria-hidden="true">{initial || "?"}</span>
      )}
    </div>
  );
}
