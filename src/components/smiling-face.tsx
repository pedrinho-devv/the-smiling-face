import Image from "next/image";
import { EMOTIONS, mascotAlt, mascotSrc } from "@/lib/emotions";
import type { EmotionId } from "@/lib/types";
import { cn } from "@/lib/utils";

type FaceProps = {
  emotion?: EmotionId | "default";
  className?: string;
  decorative?: boolean;
  glow?: boolean;
  plate?: boolean;
  priority?: boolean;
};

export function SmilingFace({
  emotion = "default",
  className,
  decorative = false,
  glow = false,
  plate = false,
  priority = false,
}: FaceProps) {
  const color =
    emotion === "default" ? "#FFD400" : EMOTIONS[emotion].color;

  const image = (
    <Image
      src={mascotSrc(emotion)}
      alt={decorative ? "" : mascotAlt(emotion)}
      width={160}
      height={160}
      priority={priority}
      className={cn(
        "mascot-face object-contain",
        plate ? "h-[86%] w-[86%]" : "h-10 w-10",
        glow ? "mascot-glow" : "",
        plate ? "" : className,
      )}
      style={
        glow
          ? { filter: `drop-shadow(0 8px 14px ${color}66)` }
          : undefined
      }
    />
  );

  if (!plate) return image;

  return (
    <span
      className={cn(
        "inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#fffdf8]/90 shadow-[0_1px_0_rgba(17,17,17,0.08)]",
        className,
      )}
    >
      {image}
    </span>
  );
}

export function FaceBadge({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        "mascot-bob relative flex h-14 w-14 items-center justify-center",
        className,
      )}
    >
      <SmilingFace className="h-14 w-14" glow priority />
    </div>
  );
}
