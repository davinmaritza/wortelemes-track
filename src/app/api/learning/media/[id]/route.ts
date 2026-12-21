import { createReadStream } from "node:fs";
import { Readable } from "node:stream";
import { NextRequest, NextResponse } from "next/server";
import { isAdminRequest } from "@/lib/auth";
import { learningIdentity } from "@/lib/learning/auth";
import { localLearningStore, readLearningStore } from "@/lib/learning/store";
import { localMediaPath, mediaDownloadUrl } from "@/lib/learning/media";
import { learningErrorResponse } from "@/lib/learning/http";
import {
  isLearningId,
  LearningError,
  parseMediaRange,
} from "@/lib/learning/validation";

async function serve(
  req: NextRequest,
  context: { params: Promise<{ id: string }> },
  head = false,
) {
  try {
    if (!(await learningIdentity(req)))
      throw new LearningError("Silakan masuk untuk membuka materi.", 401);
    const { id } = await context.params;
    if (!isLearningId(id))
      throw new LearningError("File tidak ditemukan.", 404);
    const store = await readLearningStore();
    const media = store.media.find((m) => m.id === id && m.status === "ready");
    if (
      !media ||
      (!isAdminRequest(req) &&
        !store.modules.some((m) => m.published && m.mediaIds.includes(id)))
    )
      throw new LearningError("File tidak ditemukan.", 404);
    if (!localLearningStore) {
      const response = NextResponse.redirect(await mediaDownloadUrl(media));
      response.headers.set("Cache-Control", "private, no-store");
      return response;
    }
    const headers = new Headers({
      "Content-Type": media.mimeType,
      "Accept-Ranges": "bytes",
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
      "Content-Disposition": `${media.mimeType === "application/pdf" ? "attachment" : "inline"}; filename*=UTF-8''${encodeURIComponent(media.filename)}`,
    });
    let range: { start: number; end: number } | undefined;
    if (req.headers.has("range")) {
      try {
        range = parseMediaRange(req.headers.get("range")!, media.size);
      } catch {
        headers.set("Content-Range", `bytes */${media.size}`);
        return new Response(null, { status: 416, headers });
      }
      headers.set(
        "Content-Range",
        `bytes ${range.start}-${range.end}/${media.size}`,
      );
    }
    headers.set(
      "Content-Length",
      String(range ? range.end - range.start + 1 : media.size),
    );
    const stream = head
      ? null
      : (Readable.toWeb(
          createReadStream(localMediaPath(id), range),
        ) as ReadableStream);
    return new Response(stream, { status: range ? 206 : 200, headers });
  } catch (error) {
    return learningErrorResponse(error);
  }
}

export const GET = (
  req: NextRequest,
  context: { params: Promise<{ id: string }> },
) => serve(req, context);
export const HEAD = (
  req: NextRequest,
  context: { params: Promise<{ id: string }> },
) => serve(req, context, true);
