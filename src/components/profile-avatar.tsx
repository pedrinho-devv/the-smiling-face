import { SmilingFace } from "@/components/smiling-face";
import { isSafeAvatarSrc } from "@/lib/avatar-src";
import { emotionFromColor } from "@/lib/emotions";
import { cn } from "@/lib/utils";

export function ProfileAvatar({
  src,
  color = "#FFD400",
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
    size === "lg" ? "h-20 w-20" : size === "sm" ? "h-11 w-11" : "h-16 w-16";
  const faceSize =
    size === "lg" ? "h-16 w-16" : size === "sm" ? "h-9 w-9" : "h-12 w-12";
  const fallbackColor = color || "#FFD400";

  if (src && !anonymous && isSafeAvatarSrc(src)) {
    return (
      <div
        className={cn(
          "flex items-center justify-center overflow-hidden rounded-full border-2 border-black",
          dimension,
          className,
        )}
        style={{ background: fallbackColor }}
      >
        {/* Profile photos are user-provided data URLs or https links. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={src} alt="" className="h-full w-full object-cover" />
      </div>
    );
  }

  return (
    <div
      className={cn(
        "flex items-center justify-center overflow-hidden rounded-full",
        dimension,
        className,
      )}
      style={{ background: anonymous ? "#fffdf8" : `${fallbackColor}55` }}
    >
      <SmilingFace
        emotion={anonymous ? "default" : emotionFromColor(fallbackColor)}
        decorative
        glow={!anonymous}
        className={faceSize}
      />
    </div>
  );
}
