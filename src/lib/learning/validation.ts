import { CATEGORIES, LEVELS, type Lesson } from "./types.ts";

export const STORAGE_QUOTA = 1024 * 1024 * 1024;
export const MAX_MEDIA_SIZE = 512 * 1024 * 1024;
export const MEDIA_TYPES: Record<string, readonly string[]> = {
  "audio/mpeg": ["mp3"],
  "audio/mp4": ["m4a"],
  "audio/x-m4a": ["m4a"],
  "audio/wav": ["wav"],
  "audio/x-wav": ["wav"],
  "audio/ogg": ["ogg"],
  "video/mp4": ["mp4"],
  "video/webm": ["webm"],
  "application/pdf": ["pdf"],
};

export class LearningError extends Error {
  status: number;
  constructor(message: string, status = 400) {
    super(message);
    this.status = status;
  }
}

export function isLearningId(value: unknown): value is string {
  return typeof value === "string" && /^[a-zA-Z0-9_-]{1,80}$/.test(value);
}

function text(
  value: unknown,
  name: string,
  max: number,
  required = false,
): string {
  if (
    typeof value !== "string" ||
    value.length > max ||
    (required && !value.trim())
  ) {
    throw new LearningError(
      `${name} ${required ? "wajib diisi dan " : ""}maksimal ${max.toLocaleString("id-ID")} karakter.`,
    );
  }
  return value.trim();
}

export function validateLesson(body: unknown): Omit<Lesson, "updatedAt"> {
  if (!body || typeof body !== "object" || Array.isArray(body))
    throw new LearningError("Data modul tidak valid.");
  const data = body as Record<string, unknown>;
  if (!isLearningId(data.id)) throw new LearningError("ID modul tidak valid.");
  if (!CATEGORIES.includes(data.category as Lesson["category"]))
    throw new LearningError("Kategori tidak valid.");
  if (!LEVELS.includes(data.level as Lesson["level"]))
    throw new LearningError("Level tidak valid.");
  if (
    !Number.isInteger(data.order) ||
    Number(data.order) < 0 ||
    Number(data.order) > 10000
  )
    throw new LearningError("Urutan harus 0–10.000.");
  if (
    !Number.isInteger(data.durationMinutes) ||
    Number(data.durationMinutes) < 1 ||
    Number(data.durationMinutes) > 600
  )
    throw new LearningError("Durasi harus 1–600 menit.");
  if (typeof data.published !== "boolean")
    throw new LearningError("Status penerbitan tidak valid.");
  if (
    !Array.isArray(data.mediaIds) ||
    data.mediaIds.length > 100 ||
    !data.mediaIds.every(isLearningId)
  )
    throw new LearningError("Daftar media tidak valid.");
  const content = text(data.content, "Isi pelajaran", 100000);
  if (data.published && !content && !data.mediaIds.length)
    throw new LearningError(
      "Tambahkan isi pelajaran atau media sebelum menerbitkan.",
    );
  return {
    id: data.id,
    title: text(data.title, "Judul", 180, true),
    summary: text(data.summary, "Ringkasan", 500),
    category: data.category as Lesson["category"],
    level: data.level as Lesson["level"],
    content,
    order: Number(data.order),
    durationMinutes: Number(data.durationMinutes),
    published: data.published,
    mediaIds: [...new Set(data.mediaIds as string[])],
  };
}

export function validateUpload(body: unknown): {
  filename: string;
  mimeType: string;
  size: number;
} {
  if (!body || typeof body !== "object")
    throw new LearningError("Data file tidak valid.");
  const data = body as Record<string, unknown>;
  const filename = text(data.filename, "Nama file", 200, true);
  const mimeType =
    typeof data.mimeType === "string" ? data.mimeType.toLowerCase() : "";
  const ext = filename.split(".").pop()?.toLowerCase() || "";
  if (!MEDIA_TYPES[mimeType]?.includes(ext))
    throw new LearningError(
      "Gunakan MP3, M4A, WAV, OGG, MP4, WebM, atau PDF dengan tipe file yang sesuai.",
    );
  if (
    !Number.isSafeInteger(data.size) ||
    Number(data.size) <= 0 ||
    Number(data.size) > MAX_MEDIA_SIZE
  )
    throw new LearningError(
      "Ukuran file harus lebih dari 0 dan maksimal 512 MB.",
      413,
    );
  return { filename, mimeType, size: Number(data.size) };
}

export function storageUsage(media: { size: number; status: string }[]) {
  return {
    used: media
      .filter((m) => m.status === "ready")
      .reduce((n, m) => n + m.size, 0),
    reserved: media
      .filter((m) => m.status !== "ready")
      .reduce((n, m) => n + m.size, 0),
    quota: STORAGE_QUOTA,
  };
}

export function parseMediaRange(
  header: string,
  size: number,
): { start: number; end: number } {
  const match = /^bytes=(\d*)-(\d*)$/.exec(header);
  if (!match || (!match[1] && !match[2]))
    throw new LearningError("Rentang file tidak valid.", 416);
  const start = match[1]
    ? Number(match[1])
    : Math.max(0, size - Number(match[2]));
  const end =
    match[1] && match[2] ? Math.min(Number(match[2]), size - 1) : size - 1;
  if (
    !Number.isSafeInteger(start) ||
    !Number.isSafeInteger(end) ||
    start < 0 ||
    start >= size ||
    start > end
  )
    throw new LearningError("Rentang file tidak valid.", 416);
  return { start, end };
}

export function assertStorageAvailable(
  media: { size: number; status: string }[],
  size: number,
) {
  const { used, reserved } = storageUsage(media);
  if (used + reserved + size > STORAGE_QUOTA)
    throw new LearningError(
      "Penyimpanan 1 GB penuh. Hapus media yang tidak dipakai sebelum mengunggah.",
      413,
    );
}
