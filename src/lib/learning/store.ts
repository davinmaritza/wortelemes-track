import { promises as fs } from "node:fs";
import path from "node:path";
import { createClient } from "@supabase/supabase-js";
import type { LearningStore, Lesson, LearningMedia } from "./types";
import { assertStorageAvailable, LearningError } from "./validation";

// Never fall back to a browser key for privileged learning writes.
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
const database =
  url && key
    ? createClient(url, key, {
        auth: { persistSession: false, autoRefreshToken: false },
      })
    : null;
export const localLearningStore =
  process.env.NODE_ENV !== "production" && !database;
const storePath = path.join(
  process.cwd(),
  ".local",
  "learning",
  "catalog.json",
);
const state = globalThis as typeof globalThis & {
  learningQueue?: Promise<unknown>;
};

function requireDatabase() {
  if (!database)
    throw new LearningError(
      "Penyimpanan belajar belum dikonfigurasi. Hubungi pengelola.",
      503,
    );
  return database;
}

function storeError(error: { message: string; code?: string }): never {
  console.error("Learning store:", error.code, error.message);
  if (error.message.includes("quota_exceeded"))
    throw new LearningError("Penyimpanan 1 GB penuh.", 413);
  if (error.message.includes("media_in_use"))
    throw new LearningError(
      "Media masih dipakai modul. Lepaskan dari modul terlebih dahulu.",
      409,
    );
  if (error.message.includes("invalid_media"))
    throw new LearningError(
      "Media belum selesai diunggah atau sudah dihapus.",
      409,
    );
  throw new LearningError(
    "Data belajar belum dapat diakses. Periksa koneksi dan migrasi database.",
    503,
  );
}

export async function readLearningStore(): Promise<LearningStore> {
  if (localLearningStore) {
    try {
      return JSON.parse(await fs.readFile(storePath, "utf8")) as LearningStore;
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === "ENOENT")
        return { modules: [], media: [] };
      throw error;
    }
  }
  const db = requireDatabase();
  const [modules, media] = await Promise.all([
    db.from("learning_modules").select("data").order("sort_order"),
    db.from("learning_media").select("data"),
  ]);
  if (modules.error) storeError(modules.error);
  if (media.error) storeError(media.error);
  return {
    modules: modules.data!.map((r) => r.data as Lesson),
    media: media.data!.map((r) => r.data as LearningMedia),
  };
}

async function localMutation<T>(
  action: (store: LearningStore) => T,
): Promise<T> {
  const work = (state.learningQueue || Promise.resolve()).then(async () => {
    const store = await readLearningStore();
    const result = action(store);
    await fs.mkdir(path.dirname(storePath), { recursive: true });
    const temp = `${storePath}.${process.pid}.tmp`;
    await fs.writeFile(temp, JSON.stringify(store, null, 2), "utf8");
    await fs.rename(temp, storePath);
    return result;
  });
  state.learningQueue = work.catch(() => undefined);
  return work;
}

export async function saveLesson(module: Lesson) {
  if (localLearningStore)
    return localMutation((store) => {
      if (
        !module.mediaIds.every((id) =>
          store.media.some((m) => m.id === id && m.status === "ready"),
        )
      )
        throw new LearningError("Media belum siap.", 409);
      store.modules = [
        ...store.modules.filter((m) => m.id !== module.id),
        module,
      ].sort((a, b) => a.order - b.order);
    });
  const { error } = await requireDatabase().rpc("save_learning_module", {
    p_module: module,
  });
  if (error) storeError(error);
}

export async function deleteLesson(id: string) {
  if (localLearningStore)
    return localMutation((store) => {
      store.modules = store.modules.filter((m) => m.id !== id);
    });
  const { error } = await requireDatabase()
    .from("learning_modules")
    .delete()
    .eq("id", id);
  if (error) storeError(error);
}

export async function reserveMedia(media: LearningMedia) {
  if (localLearningStore)
    return localMutation((store) => {
      assertStorageAvailable(store.media, media.size);
      store.media.push(media);
    });
  const { error } = await requireDatabase().rpc("reserve_learning_media", {
    p_media: media,
  });
  if (error) storeError(error);
}

export async function completeMedia(id: string) {
  if (localLearningStore)
    return localMutation((store) => {
      const media = store.media.find((m) => m.id === id);
      if (!media) throw new LearningError("File tidak ditemukan.", 404);
      if (media.status === "deleting")
        throw new LearningError("File sedang dihapus.", 409);
      media.status = "ready";
    });
  const { error } = await requireDatabase().rpc("complete_learning_media", {
    p_id: id,
  });
  if (error) storeError(error);
}

export async function removeMedia(id: string) {
  if (localLearningStore)
    return localMutation((store) => {
      if (store.modules.some((m) => m.mediaIds.includes(id)))
        throw new LearningError(
          "Media masih dipakai modul. Lepaskan terlebih dahulu.",
          409,
        );
      store.media = store.media.filter((m) => m.id !== id);
    });
  const { error } = await requireDatabase().rpc("remove_learning_media", {
    p_id: id,
  });
  if (error) storeError(error);
}

export async function beginMediaDelete(id: string) {
  if (localLearningStore)
    return localMutation((store) => {
      if (store.modules.some((m) => m.mediaIds.includes(id)))
        throw new LearningError(
          "Media masih dipakai modul. Lepaskan terlebih dahulu.",
          409,
        );
      const media = store.media.find((m) => m.id === id);
      if (!media) throw new LearningError("File tidak ditemukan.", 404);
      media.status = "deleting";
    });
  const { error } = await requireDatabase().rpc("begin_learning_media_delete", {
    p_id: id,
  });
  if (error) storeError(error);
}
