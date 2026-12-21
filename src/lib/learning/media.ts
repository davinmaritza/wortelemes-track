import path from "node:path";
import { promises as fs } from "node:fs";
import {
  DeleteObjectCommand,
  GetObjectCommand,
  HeadObjectCommand,
  PutObjectCommand,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { r2Client } from "@/lib/r2";
import { localLearningStore } from "./store";
import type { LearningMedia, PublicMedia } from "./types";
import { LearningError } from "./validation";

// Never fall back to the collections bucket: it may expose objects publicly.
const Bucket = process.env.R2_LEARNING_BUCKET_NAME || "";
export const mediaStorageMode = localLearningStore
  ? "local"
  : r2Client && Bucket
    ? "r2"
    : "unconfigured";

export function publicMedia(media: LearningMedia): PublicMedia {
  return { ...media, url: `/api/learning/media/${media.id}` };
}

export function localMediaPath(id: string) {
  return path.join(process.cwd(), ".local", "learning", "media", id);
}

export async function uploadDestination(media: LearningMedia) {
  if (localLearningStore) return `/api/learning/uploads/${media.id}`;
  if (!r2Client || !Bucket)
    throw new LearningError(
      "Penyimpanan media belum dikonfigurasi. Hubungi pengelola.",
      503,
    );
  return getSignedUrl(
    r2Client,
    new PutObjectCommand({
      Bucket,
      Key: media.key,
      ContentType: media.mimeType,
      ContentLength: media.size,
    }),
    { expiresIn: 300 },
  );
}

export async function verifyUploadedMedia(media: LearningMedia) {
  if (localLearningStore) {
    const info = await fs.stat(localMediaPath(media.id)).catch(() => null);
    if (!info || info.size !== media.size)
      throw new LearningError(
        "File belum lengkap. Unggah ulang atau hapus unggahan ini.",
        409,
      );
    return;
  }
  if (!r2Client || !Bucket)
    throw new LearningError("Penyimpanan media belum dikonfigurasi.", 503);
  const object = await r2Client.send(
    new HeadObjectCommand({ Bucket, Key: media.key }),
  );
  if (
    object.ContentLength !== media.size ||
    object.ContentType !== media.mimeType
  ) {
    throw new LearningError(
      "Ukuran atau jenis file berbeda. Hapus file dan unggah ulang.",
      409,
    );
  }
}

export async function deleteStoredMedia(media: LearningMedia) {
  if (localLearningStore) {
    await fs.rm(localMediaPath(media.id), { force: true });
    return;
  }
  if (!r2Client || !Bucket)
    throw new LearningError("Penyimpanan media belum dikonfigurasi.", 503);
  await r2Client.send(new DeleteObjectCommand({ Bucket, Key: media.key }));
}

export async function mediaDownloadUrl(media: LearningMedia) {
  if (!r2Client || !Bucket)
    throw new LearningError("Penyimpanan media belum dikonfigurasi.", 503);
  return getSignedUrl(
    r2Client,
    new GetObjectCommand({
      Bucket,
      Key: media.key,
      ResponseContentType: media.mimeType,
      ResponseContentDisposition: `${media.mimeType === "application/pdf" ? "attachment" : "inline"}; filename*=UTF-8''${encodeURIComponent(media.filename)}`,
    }),
    { expiresIn: 3600 },
  );
}
