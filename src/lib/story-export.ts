import { EMOTIONS, LOGO_MASCOT, mascotSrc } from "@/lib/emotions";
import type { EmotionId, Poem, StoryTemplateId } from "@/lib/types";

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

const mascotCache = new Map<string, HTMLImageElement>();

function loadImage(src: string) {
  const cached = mascotCache.get(src);
  if (cached) return Promise.resolve(cached);

  return new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new window.Image();
    image.decoding = "async";
    image.onload = () => {
      mascotCache.set(src, image);
      resolve(image);
    };
    image.onerror = () => {
      reject(new Error(`Não foi possível carregar o mascote ${src}.`));
    };
    image.src = src;
  });
}

export async function preloadStoryMascots() {
  await Promise.all([
    loadImage(LOGO_MASCOT),
    ...Object.values(EMOTIONS).map((emotion) => loadImage(emotion.mascot)),
  ]);
}

function drawMascot(
  ctx: CanvasRenderingContext2D,
  image: HTMLImageElement,
  x: number,
  y: number,
  size: number,
) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, size * 0.54, 0, Math.PI * 2);
  ctx.fillStyle = "rgba(255, 253, 248, 0.94)";
  ctx.fill();
  ctx.strokeStyle = "rgba(17, 17, 17, 0.14)";
  ctx.lineWidth = Math.max(3, size * 0.035);
  ctx.stroke();
  ctx.shadowColor = "rgba(17, 17, 17, 0.16)";
  ctx.shadowBlur = size * 0.16;
  ctx.shadowOffsetY = size * 0.05;
  ctx.drawImage(image, x - size / 2, y - size / 2, size, size);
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

export async function drawStoryCard(
  canvas: HTMLCanvasElement,
  { poem, template, handle }: DrawOptions,
) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const emotion = EMOTIONS[poem.emotion];
  const [logo, emotionMascot] = await Promise.all([
    loadImage(LOGO_MASCOT),
    loadImage(mascotSrc(poem.emotion as EmotionId)),
  ]);

  canvas.width = STORY_WIDTH;
  canvas.height = STORY_HEIGHT;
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

    drawMascot(ctx, logo, 148, 148, 84);
    ctx.fillStyle = "#111111";
    ctx.font = "700 42px 'Plus Jakarta Sans', sans-serif";
    ctx.fillText("the smiling face", 204, 160);
    drawMascot(ctx, emotionMascot, 930, 148, 128);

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
    drawMascot(ctx, emotionMascot, 930, 1688, 140);
  }

  if (template === "postal") {
    ctx.fillStyle = "#F3E6D0";
    ctx.fillRect(0, 0, STORY_WIDTH, STORY_HEIGHT);
    ctx.strokeStyle = "#111111";
    ctx.lineWidth = 10;
    ctx.strokeRect(48, 48, STORY_WIDTH - 96, STORY_HEIGHT - 96);

    ctx.fillStyle = emotion.color;
    drawRoundedRect(ctx, 760, 108, 220, 248, 22);
    ctx.fill();
    ctx.strokeStyle = "#111111";
    ctx.lineWidth = 6;
    ctx.stroke();
    drawMascot(ctx, emotionMascot, 870, 232, 148);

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
