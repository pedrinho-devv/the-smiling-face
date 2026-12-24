import type { EmotionId } from "@/lib/types";
import { cn } from "@/lib/utils";

type FaceProps = {
  emotion?: EmotionId | "default";
  className?: string;
  ink?: string;
};

export function SmilingFace({
  emotion = "default",
  className,
  ink = "#111111",
}: FaceProps) {
  return (
    <svg
      viewBox="0 0 80 80"
      className={cn("h-10 w-10", className)}
      aria-hidden="true"
    >
      <circle
        cx="40"
        cy="40"
        r="28"
        fill="none"
        stroke={ink}
        strokeWidth="3.4"
        strokeLinecap="round"
      />
      {emotion === "ironico" ? (
        <>
          <path
            d="M24 30c4-4 10-4 13 0"
            fill="none"
            stroke={ink}
            strokeWidth="3"
            strokeLinecap="round"
          />
          <circle cx="50" cy="33" r="2.4" fill={ink} />
          <path
            d="M28 50c6 2 16 1 22-4"
            fill="none"
            stroke={ink}
            strokeWidth="3.2"
            strokeLinecap="round"
          />
        </>
      ) : emotion === "intenso" ? (
        <>
          <circle cx="30" cy="33" r="3.2" fill={ink} />
          <circle cx="50" cy="33" r="3.2" fill={ink} />
          <ellipse cx="40" cy="50" rx="7" ry="8" fill={ink} />
        </>
      ) : emotion === "saudade" ? (
        <>
          <path
            d="M26 34c3 2 7 2 10 0"
            fill="none"
            stroke={ink}
            strokeWidth="3"
            strokeLinecap="round"
          />
          <path
            d="M44 34c3 2 7 2 10 0"
            fill="none"
            stroke={ink}
            strokeWidth="3"
            strokeLinecap="round"
          />
          <path
            d="M30 52c6-4 14-4 20 0"
            fill="none"
            stroke={ink}
            strokeWidth="3.2"
            strokeLinecap="round"
          />
        </>
      ) : emotion === "sonhador" ? (
        <>
          <path
            d="M26 34c3-3 8-3 11 0"
            fill="none"
            stroke={ink}
            strokeWidth="3"
            strokeLinecap="round"
          />
          <path
            d="M43 34c3-3 8-3 11 0"
            fill="none"
            stroke={ink}
            strokeWidth="3"
            strokeLinecap="round"
          />
          <path
            d="M30 50c5 6 15 6 20 0"
            fill="none"
            stroke={ink}
            strokeWidth="3.2"
            strokeLinecap="round"
          />
        </>
      ) : emotion === "em-paz" ? (
        <>
          <path
            d="M26 34c3 3 8 3 11 0"
            fill="none"
            stroke={ink}
            strokeWidth="3"
            strokeLinecap="round"
          />
          <path
            d="M43 34c3 3 8 3 11 0"
            fill="none"
            stroke={ink}
            strokeWidth="3"
            strokeLinecap="round"
          />
          <path
            d="M29 49c6 7 16 7 22 0"
            fill="none"
            stroke={ink}
            strokeWidth="3.2"
            strokeLinecap="round"
          />
        </>
      ) : (
        <>
          <circle cx="30" cy="33" r="2.6" fill={ink} />
          <circle cx="50" cy="33" r="2.6" fill={ink} />
          <path
            d="M28 48c6 8 18 8 24 0"
            fill="none"
            stroke={ink}
            strokeWidth="3.2"
            strokeLinecap="round"
          />
        </>
      )}
    </svg>
  );
}

export function FaceBadge({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        "flex h-11 w-11 items-center justify-center rounded-full border-2 border-black bg-white",
        className,
      )}
    >
      <SmilingFace className="h-8 w-8" />
    </div>
  );
}
