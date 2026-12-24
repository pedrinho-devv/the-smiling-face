export const EMOTION_IDS = [
  "leve",
  "ironico",
  "intenso",
  "saudade",
  "sonhador",
  "empaz",
] as const;

export type EmotionId = (typeof EMOTION_IDS)[number];

export const WHISPER_IDS = ["me-tocou", "senti-igual", "guardei"] as const;

export type WhisperId = (typeof WHISPER_IDS)[number];

export type Poem = {
  id: string;
  text: string;
  author: string;
  emotion: EmotionId;
  createdAt: string;
  prompt?: string;
  isMine?: boolean;
  whispers: Record<WhisperId, number>;
};

export type StoryTemplateId = "quadriculado" | "noturno" | "postal";

export type AppStore = {
  version: 1;
  poems: Poem[];
  savedIds: string[];
  myWhispers: Record<string, WhisperId[]>;
  muralUnlocked: boolean;
  handle: string;
};
