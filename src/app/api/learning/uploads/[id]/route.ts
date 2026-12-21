import { randomUUID } from "node:crypto";
import { promises as fs, createWriteStream } from "node:fs";
import path from "node:path";
import { Readable, Transform } from "node:stream";
import { pipeline } from "node:stream/promises";
import { NextRequest, NextResponse } from "next/server";
import {
  learningErrorResponse,
  requireLearningAdmin,
} from "@/lib/learning/http";
import {
  beginMediaDelete,
  completeMedia,
  localLearningStore,
  readLearningStore,
  removeMedia,
} from "@/lib/learning/store";
import {
  deleteStoredMedia,
  localMediaPath,
  verifyUploadedMedia,
} from "@/lib/learning/media";
import { isLearningId, LearningError } from "@/lib/learning/validation";

async function findMedia(context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  if (!isLearningId(id)) throw new LearningError("ID tidak valid.");
  const media = (await readLearningStore()).media.find((m) => m.id === id);
  if (!media) throw new LearningError("File tidak ditemukan.", 404);
  return media;
}

// Raw streaming uploads are development-only. Production uploads go directly to R2.
export async function PUT(
  req: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  let temporary: string | undefined;
  try {
    const rejected = await requireLearningAdmin(req);
    if (rejected) return rejected;
    if (!localLearningStore)
      throw new LearningError("Gunakan alamat unggahan langsung.", 405);
    const media = await findMedia(context);
    if (media.status !== "pending" || !req.body)
      throw new LearningError("Unggahan tidak dapat dilanjutkan.", 409);
    const destination = localMediaPath(media.id);
    await fs.mkdir(path.dirname(destination), { recursive: true });
    temporary = `${destination}.${randomUUID()}.tmp`;
    let received = 0;
    const guard = new Transform({
      transform(chunk: Buffer, _encoding, callback) {
        received += chunk.length;
        callback(
          received > media.size
            ? new LearningError("File melebihi ukuran yang dipesan.", 413)
            : null,
          chunk,
        );
      },
    });
    await pipeline(
      Readable.fromWeb(req.body as import("node:stream/web").ReadableStream),
      guard,
      createWriteStream(temporary),
    );
    if (received !== media.size)
      throw new LearningError("Unggahan belum lengkap.", 409);
    await fs.rename(temporary, destination);
    return NextResponse.json({ uploaded: true });
  } catch (error) {
    return learningErrorResponse(error);
  } finally {
    if (temporary)
      await fs.rm(temporary, { force: true }).catch(() => undefined);
  }
}

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const rejected = await requireLearningAdmin(req);
    if (rejected) return rejected;
    const media = await findMedia(context);
    if (media.status === "deleting")
      throw new LearningError("File sedang dihapus.", 409);
    await verifyUploadedMedia(media);
    await completeMedia(media.id);
    return NextResponse.json({ success: true });
  } catch (error) {
    return learningErrorResponse(error);
  }
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const rejected = await requireLearningAdmin(req);
    if (rejected) return rejected;
    const media = await findMedia(context);
    await beginMediaDelete(media.id);
    await deleteStoredMedia(media);
    await removeMedia(media.id);
    return NextResponse.json({ success: true });
  } catch (error) {
    return learningErrorResponse(error);
  }
}
