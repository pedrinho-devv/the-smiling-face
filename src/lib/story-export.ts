import { EMOTIONS } from "@/lib/emotions";
import type { Poem, StoryTemplateId } from "@/lib/types";

export const STORY_WIDTH = 1080;
export const STORY_HEIGHT = 1920;

type DrawOptions = {
  poem: Poem;
  template: StoryTemplateId;
  handle: string;
};

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
) {
  const paragraphs = text.split("\n");
  const lines: string[] = [];

  for (const paragraph of paragraphs) {
    const words = paragraph.split(/\s+/).filter(Boolean);
    if (words.length === 0) {
      lines.push("");
      continue;
    }

    let current = words[0];
    for (const word of words.slice(1)) {
      const next = `${current} ${word}`;
      if (ctx.measureText(next).width <= maxWidth) {
        current = next;
      } else {
        lines.push(current);
        current = word;
      }
    }
    lines.push(current);
  }

  return lines;
}

function drawGrid(
  ctx: CanvasRenderingContext2D,
  color: string,
  line: string,
  size = 48,
) {
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, STORY_WIDTH, STORY_HEIGHT);
  ctx.strokeStyle = line;
  ctx.lineWidth = 2;
  for (let x = 0; x <= STORY_WIDTH; x += size) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, STORY_HEIGHT);
    ctx.stroke();
  }
  for (let y = 0; y <= STORY_HEIGHT; y += size) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(STORY_WIDTH, y);
    ctx.stroke();
  }
}

function drawSmilingFace(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  ink = "#111111",
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = ink;
  ctx.fillStyle = ink;
  ctx.lineWidth = size * 0.06;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.arc(0, 0, size / 2, 0, Math.PI * 2);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(-size * 0.16, -size * 0.08, size * 0.045, 0, Math.PI * 2);
  ctx.arc(size * 0.16, -size * 0.08, size * 0.045, 0, Math.PI * 2);
  ctx.fill();

  ctx.beginPath();
  ctx.arc(0, size * 0.04, size * 0.22, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();
  ctx.restore();
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawPoemBlock(
  ctx: CanvasRenderingContext2D,
  poem: Poem,
  x: number,
  y: number,
  maxWidth: number,
  color: string,
  font: string,
  lineHeight: number,
) {
  ctx.fillStyle = color;
  ctx.font = font;
  ctx.textAlign = "left";
  const lines = wrapText(ctx, poem.text, maxWidth);
  lines.forEach((line, index) => {
    ctx.fillText(line, x, y + index * lineHeight);
  });
  return lines.length * lineHeight;
}

export function drawStoryCard(
  canvas: HTMLCanvasElement,
  { poem, template, handle }: DrawOptions,
) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  canvas.width = STORY_WIDTH;
  canvas.height = STORY_HEIGHT;

  const emotion = EMOTIONS[poem.emotion];
  const signature = handle.trim()
    ? handle.startsWith("@")
      ? handle
      : `@${handle}`
    : poem.author;

  if (template === "quadriculado") {
    drawGrid(ctx, "#FAF7F2", "rgba(40, 32, 20, 0.08)");
    ctx.fillStyle = emotion.color;
    drawRoundedRect(ctx, 72, 220, 936, 1280, 72);
    ctx.fill();

    ctx.fillStyle = "#111111";
    ctx.font = "700 42px 'Plus Jakarta Sans', sans-serif";
    ctx.fillText("the smiling face", 120, 160);
    drawSmilingFace(ctx, 930, 140, 88);

    ctx.fillStyle = emotion.ink;
    ctx.font = "700 36px 'Plus Jakarta Sans', sans-serif";
    ctx.fillText(emotion.label.toUpperCase(), 140, 340);

    drawPoemBlock(
      ctx,
      poem,
      140,
      460,
      800,
      emotion.ink,
      "600 64px Fraunces, Georgia, serif",
      86,
    );

    ctx.font = "600 34px 'Plus Jakarta Sans', sans-serif";
    ctx.fillText(signature, 140, 1400);
    ctx.font = "500 28px 'Plus Jakarta Sans', sans-serif";
    ctx.fillText("um verso coletivo", 140, 1760);
  }

  if (template === "noturno") {
    ctx.fillStyle = "#111111";
    ctx.fillRect(0, 0, STORY_WIDTH, STORY_HEIGHT);
    ctx.fillStyle = emotion.color;
    ctx.fillRect(0, 0, 28, STORY_HEIGHT);

    ctx.fillStyle = "#F4EFE6";
    ctx.font = "700 40px 'Plus Jakarta Sans', sans-serif";
    ctx.fillText("HOJE", 96, 180);
    ctx.fillStyle = emotion.color;
    ctx.font = "700 32px 'Plus Jakarta Sans', sans-serif";
    ctx.fillText(emotion.label, 96, 240);

    drawPoemBlock(
      ctx,
      poem,
      96,
      420,
      880,
      "#F7F3EA",
      "600 68px Fraunces, Georgia, serif",
      92,
    );

    ctx.fillStyle = "#F4EFE6";
    ctx.font = "600 34px 'Plus Jakarta Sans', sans-serif";
    ctx.fillText(signature, 96, 1680);
    drawSmilingFace(ctx, 930, 1700, 96, "#F4EFE6");
  }

  if (template === "postal") {
    ctx.fillStyle = "#F3E6D0";
    ctx.fillRect(0, 0, STORY_WIDTH, STORY_HEIGHT);
    ctx.strokeStyle = "#111111";
    ctx.lineWidth = 10;
    ctx.strokeRect(48, 48, STORY_WIDTH - 96, STORY_HEIGHT - 96);

    ctx.fillStyle = emotion.color;
    drawRoundedRect(ctx, 780, 120, 180, 220, 18);
    ctx.fill();
    ctx.strokeStyle = "#111111";
    ctx.lineWidth = 6;
    ctx.stroke();
    drawSmilingFace(ctx, 870, 230, 110);

    ctx.fillStyle = "#111111";
    ctx.font = "700 34px 'Plus Jakarta Sans', sans-serif";
    ctx.fillText("CARTÃO POÉTICO", 120, 180);
    ctx.font = "500 28px 'Plus Jakarta Sans', sans-serif";
    ctx.fillText(emotion.label, 120, 230);

    const poemHeight = drawPoemBlock(
      ctx,
      poem,
      120,
      400,
      840,
      "#1A140C",
      "600 60px Fraunces, Georgia, serif",
      84,
    );

    ctx.strokeStyle = "rgba(17,17,17,0.18)";
    ctx.lineWidth = 2;
    for (let y = 400 + poemHeight + 36; y < 1500; y += 72) {
      ctx.beginPath();
      ctx.moveTo(120, y);
      ctx.lineTo(960, y);
      ctx.stroke();
    }

    ctx.font = "600 32px 'Plus Jakarta Sans', sans-serif";
    ctx.fillText(signature, 120, 1680);
    ctx.font = "500 26px 'Plus Jakarta Sans', sans-serif";
    ctx.fillText("the smiling face  ·  diário coletivo", 120, 1740);
  }
}

export async function canvasToPngBlob(canvas: HTMLCanvasElement) {
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (!blob) {
        reject(new Error("Não foi possível gerar o PNG."));
        return;
      }
      resolve(blob);
    }, "image/png");
  });
}

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

export async function shareStory(options: {
  blob: Blob;
  text: string;
  filename: string;
}) {
  const file = new File([options.blob], options.filename, { type: "image/png" });
  if (navigator.canShare?.({ files: [file] })) {
    await navigator.share({
      files: [file],
      text: options.text,
      title: "the smiling face",
    });
    return "shared" as const;
  }

  if (navigator.share) {
    await navigator.share({ text: options.text, title: "the smiling face" });
    return "shared-text" as const;
  }

  await navigator.clipboard.writeText(options.text);
  return "copied" as const;
}
