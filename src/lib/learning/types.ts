export const CATEGORIES = [
  "Dasar",
  "Hiragana",
  "Katakana",
  "Kosakata",
  "Tata bahasa",
  "Percakapan",
  "Kanji",
  "Latihan",
] as const;
export const LEVELS = ["Pemula", "N5", "N4", "N3"] as const;

export type Lesson = {
  id: string;
  title: string;
  summary: string;
  category: (typeof CATEGORIES)[number];
  level: (typeof LEVELS)[number];
  content: string;
  order: number;
  durationMinutes: number;
  published: boolean;
  mediaIds: string[];
  updatedAt: string;
};

export type LearningMedia = {
  id: string;
  filename: string;
  mimeType: string;
  size: number;
  key: string;
  status: "pending" | "ready" | "deleting";
  createdAt: string;
};

export type PublicMedia = LearningMedia & { url: string };
export type PublicLesson = Lesson & { media: PublicMedia[] };
export type LearningStore = { modules: Lesson[]; media: LearningMedia[] };
export type CatalogResponse = {
  modules: PublicLesson[];
  media?: PublicMedia[];
  storage?: {
    used: number;
    reserved: number;
    quota: number;
    mode: "local" | "r2" | "unconfigured";
  };
  source: "local" | "supabase";
};
