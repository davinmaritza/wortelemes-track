import { randomUUID } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import {
  learningBody,
  learningErrorResponse,
  requireLearningAdmin,
} from "@/lib/learning/http";
import { reserveMedia, removeMedia } from "@/lib/learning/store";
import { validateUpload } from "@/lib/learning/validation";
import { uploadDestination } from "@/lib/learning/media";
import type { LearningMedia } from "@/lib/learning/types";

export async function POST(req: NextRequest) {
  try {
    const rejected = await requireLearningAdmin(req);
    if (rejected) return rejected;
    const file = validateUpload(await learningBody(req));
    const id = randomUUID();
    const media: LearningMedia = {
      ...file,
      id,
      key: `learning/${id}`,
      status: "pending",
      createdAt: new Date().toISOString(),
    };
    await reserveMedia(media);
    try {
      return NextResponse.json({
        id,
        uploadUrl: await uploadDestination(media),
      });
    } catch (error) {
      await removeMedia(id);
      throw error;
    }
  } catch (error) {
    return learningErrorResponse(error);
  }
}
