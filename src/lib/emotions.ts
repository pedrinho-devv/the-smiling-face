import type { EmotionId } from "@/lib/types";

export type Emotion = {
  id: EmotionId;
  label: string;
  color: string;
  ink: string;
  folder: string;
  folderDeep: string;
  description: string;
  mascot: string;
  mascotAlt: string;
};

export const LOGO_MASCOT = "/mascots/logo.webp";
export const LOGO_MASCOT_ALT = "Mascote de the smiling face, um mochi amarelo piscando";

export const EMOTIONS: Record<EmotionId, Emotion> = {
  leve: {
    id: "leve",
    label: "Leve",
    color: "#FFD400",
    ink: "#1A1400",
    folder: "#FFD400",
    folderDeep: "#E6BE00",
    description: "Amarelo Solar",
    mascot: "/mascots/leve.webp",
    mascotAlt: "Mascote da emoção Leve, um mochi amarelo sorrindo",
  },
  ironico: {
    id: "ironico",
    label: "Irônico",
    color: "#FF9500",
    ink: "#1A0E00",
    folder: "#FF9500",
    folderDeep: "#E07F00",
    description: "Laranja Vibrante",
    mascot: "/mascots/ironico.webp",
    mascotAlt: "Mascote da emoção Irônico, um mochi laranja de sorriso torto",
  },
  intenso: {
    id: "intenso",
    label: "Intenso",
    color: "#FF5B5B",
    ink: "#2A0707",
    folder: "#FF5B5B",
    folderDeep: "#E44848",
    description: "Coral",
    mascot: "/mascots/intenso.webp",
    mascotAlt: "Mascote da emoção Intenso, um mochi coral de boca aberta",
  },
  saudade: {
    id: "saudade",
    label: "Saudade",
    color: "#2E7CF6",
    ink: "#FFFFFF",
    folder: "#2E7CF6",
    folderDeep: "#1F64D4",
    description: "Azul Cobalto",
    mascot: "/mascots/saudade.webp",
    mascotAlt: "Mascote da emoção Saudade, um mochi azul de olhos fechados",
  },
  sonhador: {
    id: "sonhador",
    label: "Sonhador",
    color: "#C8B6FF",
    ink: "#1C1433",
    folder: "#C8B6FF",
    folderDeep: "#B09AEE",
    description: "Lilás",
    mascot: "/mascots/sonhador.webp",
    mascotAlt: "Mascote da emoção Sonhador, um mochi lilás de olhos fechados",
  },
  "em-paz": {
    id: "em-paz",
    label: "Em paz",
    color: "#3DD598",
    ink: "#06261A",
    folder: "#3DD598",
    folderDeep: "#2BB882",
    description: "Verde Menta",
    mascot: "/mascots/em-paz.webp",
    mascotAlt: "Mascote da emoção Em paz, um mochi verde sereno",
  },
  natal: {
    id: "natal",
    label: "Natal",
    color: "#E63946",
    ink: "#FFFFFF",
    folder: "#E63946",
    folderDeep: "#C52834",
    description: "Vermelho Natalino",
    mascot: "/mascots/natal.webp",
    mascotAlt: "Mascote da emoção Natal, um mochi vermelho de gorro e piscadinha",
  },
  romantico: {
    id: "romantico",
    label: "Romântico",
    color: "#FF6BA9",
    ink: "#2A0618",
    folder: "#FF6BA9",
    folderDeep: "#E2508D",
    description: "Rosa Blush",
    mascot: "/mascots/romantico.webp",
    mascotAlt: "Mascote da emoção Romântico, um mochi rosa de olhos de coração",
  },
};

export const EMOTION_LIST = Object.values(EMOTIONS);

export function isEmotionId(value: string): value is EmotionId {
  return value in EMOTIONS;
}

export function mascotSrc(emotion: EmotionId | "default" = "default") {
  return emotion === "default" ? LOGO_MASCOT : EMOTIONS[emotion].mascot;
}

export function mascotAlt(emotion: EmotionId | "default" = "default") {
  return emotion === "default" ? LOGO_MASCOT_ALT : EMOTIONS[emotion].mascotAlt;
}

export function emotionFromColor(color: string): EmotionId | "default" {
  const match = EMOTION_LIST.find(
    (emotion) => emotion.color.toLowerCase() === color.toLowerCase(),
  );
  return match?.id ?? "default";
}

export const AVATAR_COLORS = [
  "#FFD400",
  "#FF9500",
  "#FF5B5B",
  "#2E7CF6",
  "#C8B6FF",
  "#3DD598",
  "#E63946",
  "#FF6BA9",
] as const;
