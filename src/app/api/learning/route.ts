import { NextRequest, NextResponse } from "next/server";
import { isAdminRequest } from "@/lib/auth";
import { learningIdentity } from "@/lib/learning/auth";
import {
  localLearningStore,
  readLearningStore,
  saveLesson,
} from "@/lib/learning/store";
import {
  learningBody,
  learningErrorResponse,
  requireLearningAdmin,
} from "@/lib/learning/http";
import { mediaStorageMode, publicMedia } from "@/lib/learning/media";
import { storageUsage, validateLesson } from "@/lib/learning/validation";
import type { CatalogResponse } from "@/lib/learning/types";

export async function GET(req: NextRequest) {
  try {
    const admin = req.nextUrl.searchParams.get("admin") === "1";
    if (!(await learningIdentity(req)))
      return NextResponse.json(
        { error: "Silakan masuk untuk membuka materi." },
        { status: 401, headers: { "Cache-Control": "private, no-store" } },
      );
    if (admin && !isAdminRequest(req))
      return NextResponse.json(
        { error: "Silakan masuk sebagai pengelola." },
        { status: 401 },
      );
    const store = await readLearningStore();
    const ready = store.media.filter((m) => m.status === "ready");
    const modules = store.modules
      .filter((m) => admin || m.published)
      .sort((a, b) => a.order - b.order || a.title.localeCompare(b.title));
    const body: CatalogResponse = {
      modules: modules.map((module) => ({
        ...module,
        media: ready
          .filter((m) => module.mediaIds.includes(m.id))
          .map(publicMedia),
      })),
      source: localLearningStore ? "local" : "supabase",
      ...(admin
        ? {
            media: store.media.map(publicMedia),
            storage: { ...storageUsage(store.media), mode: mediaStorageMode },
          }
        : {}),
    };
    return NextResponse.json(body, {
      headers: { "Cache-Control": "private, no-store" },
    });
  } catch (error) {
    return learningErrorResponse(error);
  }
}

export async function POST(req: NextRequest) {
  try {
    const rejected = await requireLearningAdmin(req);
    if (rejected) return rejected;
    const lesson = {
      ...validateLesson(await learningBody(req)),
      updatedAt: new Date().toISOString(),
    };
    await saveLesson(lesson);
    return NextResponse.json({ module: lesson }, { status: 200 });
  } catch (error) {
    return learningErrorResponse(error);
  }
}
