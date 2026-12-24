"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Mic, Square } from "lucide-react";
import { createPtBrRecognizer, getSpeechSupport } from "@/lib/speech";
import { cn } from "@/lib/utils";

export function VoiceCapture({
  onTranscript,
}: {
  onTranscript: (text: string, isFinal: boolean) => void;
}) {
  const supported = useSyncExternalStore(
    () => () => {},
    () => getSpeechSupport() === "supported",
    () => true,
  );
  const [recording, setRecording] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const recognitionRef = useRef<ReturnType<typeof createPtBrRecognizer>>(null);

  useEffect(() => {
    return () => {
      recognitionRef.current?.abort();
    };
  }, []);

  function start() {
    const recognition = createPtBrRecognizer();
    if (!recognition) {
      return;
    }

    recognitionRef.current = recognition;
    setError(null);

    recognition.onresult = (event) => {
      let interim = "";
      let finalText = "";
      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        const result = event.results[i];
        if (result.isFinal) finalText += result[0].transcript;
        else interim += result[0].transcript;
      }
      if (finalText) onTranscript(finalText, true);
      else if (interim) onTranscript(interim, false);
    };

    recognition.onerror = (event) => {
      setError(
        event.error === "not-allowed"
          ? "Precisamos da permissão do microfone para captar sua voz."
          : "Não consegui ouvir agora. Tente de novo em um instante.",
      );
      setRecording(false);
    };

    recognition.onend = () => {
      setRecording(false);
    };

    recognition.start();
    setRecording(true);
  }

  function stop() {
    recognitionRef.current?.stop();
    setRecording(false);
  }

  if (!supported) {
    return (
      <p className="rounded-2xl border-2 border-dashed border-black/20 bg-white/70 px-3 py-2 text-xs leading-relaxed text-neutral-600">
        Seu navegador ainda não oferece o Captador de Voz. No Chrome ou Edge,
        você pode ditar o poema em português. Por agora, escreva com calma no
        editor.
      </p>
    );
  }

  return (
    <div className="flex items-center gap-3">
      <button
        type="button"
        onClick={recording ? stop : start}
        className={cn(
          "flex h-12 w-12 items-center justify-center rounded-full border-2 border-black",
          recording ? "bg-[#FF5B5B] text-white" : "bg-white text-black",
        )}
        aria-pressed={recording}
        aria-label={recording ? "Parar captação de voz" : "Captar voz"}
      >
        {recording ? <Square className="h-4 w-4" /> : <Mic className="h-5 w-5" />}
      </button>
      <div className="flex-1">
        <p className="text-xs font-bold uppercase tracking-wide">
          Captador de Voz
        </p>
        {recording ? (
          <div className="mt-1 flex h-6 items-end gap-1" aria-hidden="true">
            {Array.from({ length: 12 }).map((_, index) => (
              <span
                key={index}
                className="wave-bar w-1.5 rounded-full bg-current"
                style={{ animationDelay: `${index * 0.08}s` }}
              />
            ))}
          </div>
        ) : (
          <p className="text-xs opacity-80">
            Fale em português e o verso aparece no editor.
          </p>
        )}
        {error ? <p className="mt-1 text-xs text-[#FF5B5B]">{error}</p> : null}
      </div>
    </div>
  );
}
