import type { EmotionId } from "@/lib/types";

export type Emotion = {
  id: EmotionId;
  label: string;
  color: string;
  ink: string;
  folder: string;
  folderDeep: string;
  description: string;
};

export const EMOTIONS: Record<EmotionId, Emotion> = {
  leve: {
    id: "leve",
    label: "Leve",
    color: "#FFD400",
    ink: "#1A1400",
    folder: "#FFD400",
    folderDeep: "#E6BE00",
    description: "Amarelo Solar",
  },
  ironico: {
    id: "ironico",
    label: "Irônico",
    color: "#FF9500",
    ink: "#1A0E00",
    folder: "#FF9500",
    folderDeep: "#E07F00",
    description: "Laranja Vibrante",
  },
  intenso: {
    id: "intenso",
    label: "Intenso",
    color: "#FF5B5B",
    ink: "#2A0707",
    folder: "#FF5B5B",
    folderDeep: "#E44848",
    description: "Coral",
  },
  saudade: {
    id: "saudade",
    label: "Saudade",
    color: "#2E7CF6",
    ink: "#FFFFFF",
    folder: "#2E7CF6",
    folderDeep: "#1F64D4",
    description: "Azul Cobalto",
  },
  sonhador: {
    id: "sonhador",
    label: "Sonhador",
    color: "#C8B6FF",
    ink: "#1C1433",
    folder: "#C8B6FF",
    folderDeep: "#B09AEE",
    description: "Lilás",
  },
  "em-paz": {
    id: "em-paz",
    label: "Em paz",
    color: "#3DD598",
    ink: "#06261A",
    folder: "#3DD598",
    folderDeep: "#2BB882",
    description: "Verde Menta",
  },
};

export const EMOTION_LIST = Object.values(EMOTIONS);

export function isEmotionId(value: string): value is EmotionId {
  return value in EMOTIONS;
}

export const AVATAR_COLORS = [
  "#FFD400",
  "#FF9500",
  "#FF5B5B",
  "#2E7CF6",
  "#C8B6FF",
  "#3DD598",
] as const;
