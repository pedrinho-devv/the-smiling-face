export const EMOTION_IDS = [
  "leve",
  "ironico",
  "intenso",
  "saudade",
  "sonhador",
  "em-paz",
  "natal",
  "romantico",
] as const;

export type EmotionId = (typeof EMOTION_IDS)[number];

export const WHISPER_IDS = ["me-tocou", "senti-igual", "guardei"] as const;

export type WhisperId = (typeof WHISPER_IDS)[number];

export const REACTION_KINDS = ["smile", "touched", "same", "saved"] as const;

export type ReactionKind = (typeof REACTION_KINDS)[number];

export type Poem = {
  id: string;
  text: string;
  author: string;
  authorHandle: string | null;
  authorDisplayName?: string | null;
  authorAvatarUrl?: string | null;
  authorAvatarColor?: string | null;
  emotion: EmotionId;
  createdAt: string;
  prompt?: string;
  isMine?: boolean;
  isPublic: boolean;
  isAnonymous: boolean;
  smilesCount: number;
  whispers: Record<WhisperId, number>;
  myReactions: ReactionKind[];
};

export type StoryTemplateId = "quadriculado" | "noturno" | "postal";

export type PublicUser = {
  id: string;
  handle: string;
  displayName: string;
  bio: string;
  avatarColor: string;
  avatarUrl: string | null;
  createdAt: string;
  publicVerseCount: number;
  privateVerseCount: number;
  isAdmin?: boolean;
};

export type SiteSettings = {
  customDailyPrompt: string;
  announcementBanner: string;
  allowRegistrations: boolean;
  allowAnonymous: boolean;
  maintenanceMode: boolean;
  maintenanceMessage: string;
};

export type AdminVerse = {
  id: string;
  content: string;
  emotion: string;
  isPublic: boolean;
  isAnonymous: boolean;
  promptText: string;
  authorHandle: string | null;
  authorName: string | null;
  userId: string | null;
  smilesCount: number;
  whisperTouched: number;
  whisperSame: number;
  whisperSaved: number;
  createdAt: string;
};

export type AdminUser = {
  id: string;
  handle: string;
  displayName: string;
  email: string | null;
  bio: string;
  avatarColor: string;
  isAdmin: boolean;
  hasGoogle: boolean;
  createdAt: string;
  publicVerseCount: number;
  privateVerseCount: number;
  activeSessionsCount: number;
};

export type AppStore = {
  version: 2;
  poems: Poem[];
  savedIds: string[];
  myWhispers: Record<string, WhisperId[]>;
  mySmiles: string[];
  muralUnlocked: boolean;
  handle: string;
  source: "local" | "remote";
};

export type VerseScope = "public" | "mine" | "all";
