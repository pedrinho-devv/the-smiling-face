"use client";

import { useEffect, useMemo, useState } from "react";
import { Download, Share2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { useApp } from "@/components/app-provider";
import {
  canvasToPngBlob,
  downloadBlob,
  drawStoryCard,
  shareStory,
} from "@/lib/story-export";
import type { Poem, StoryTemplateId } from "@/lib/types";
import { cn } from "@/lib/utils";

const TEMPLATES: { id: StoryTemplateId; label: string }[] = [
  { id: "quadriculado", label: "Quadriculado Colorido" },
  { id: "noturno", label: "Editorial Noturno" },
  { id: "postal", label: "Cartão Postal" },
];

export function StoryModal({
  poem,
  onClose,
}: {
  poem: Poem | null;
  onClose: () => void;
}) {
  const { handle, setHandle } = useApp();
  const [canvas, setCanvas] = useState<HTMLCanvasElement | null>(null);
  const [template, setTemplate] = useState<StoryTemplateId>("quadriculado");
  const [status, setStatus] = useState<string>("");

  const filename = useMemo(
    () => `smiling-face-${poem?.id ?? "verso"}.png`,
    [poem?.id],
  );

  useEffect(() => {
    if (!poem || !canvas) return;
    const render = async () => {
      try {
        await document.fonts.ready;
        await drawStoryCard(canvas, { poem, template, handle });
      } catch {
        setStatus("Não consegui desenhar o mascote no card.");
      }
    };
    void render();
  }, [poem, canvas, template, handle]);

  async function handleDownload() {
    if (!canvas) return;
    const blob = await canvasToPngBlob(canvas);
    downloadBlob(blob, filename);
    setStatus("PNG 1080×1920 baixado.");
  }

  async function handleShare() {
    if (!canvas || !poem) return;
    const blob = await canvasToPngBlob(canvas);
    try {
      const result = await shareStory({
        blob,
        filename,
        text: `${poem.text}\n\n— ${handle || poem.author}\nthe smiling face`,
      });
      setStatus(
        result === "copied"
          ? "Texto copiado. Cole no Stories."
          : "Pronto para compartilhar.",
      );
    } catch {
      setStatus("Compartilhamento cancelado.");
    }
  }

  return (
    <Dialog open={Boolean(poem)} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="flex max-h-[92vh] max-w-[400px] flex-col overflow-hidden">
        <DialogHeader>
          <DialogTitle>Gerar Card para Stories</DialogTitle>
          <DialogDescription>
            Prévia 9:16 e exportação real em PNG 1080×1920.
          </DialogDescription>
        </DialogHeader>

        <div className="story-preview mx-auto flex max-h-[42vh] items-center justify-center overflow-hidden rounded-[24px] border-2 border-black">
          <canvas
            ref={setCanvas}
            className="h-auto max-h-[42vh] w-auto max-w-full"
            width={1080}
            height={1920}
          />
        </div>

        <div className="flex flex-wrap gap-2">
          {TEMPLATES.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTemplate(item.id)}
              className={cn(
                "rounded-full border-2 border-black px-3 py-1 text-xs font-bold",
                template === item.id ? "bg-black text-white" : "bg-white text-black",
              )}
            >
              {item.label}
            </button>
          ))}
        </div>

        <label className="grid gap-1 text-xs font-bold uppercase tracking-wide">
          Assinatura
          <Input
            value={handle}
            onChange={(event) => setHandle(event.target.value)}
            placeholder="@seuhandle"
          />
        </label>

        <div className="grid grid-cols-2 gap-2">
          <Button type="button" onClick={() => void handleDownload()}>
            <Download className="h-4 w-4" />
            Baixar PNG
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={() => void handleShare()}
          >
            <Share2 className="h-4 w-4" />
            Compartilhar
          </Button>
        </div>
        {status ? <p className="text-xs text-neutral-600">{status}</p> : null}
      </DialogContent>
    </Dialog>
  );
}
