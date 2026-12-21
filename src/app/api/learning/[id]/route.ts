import { NextRequest, NextResponse } from "next/server";
import { deleteLesson } from "@/lib/learning/store";
import {
  learningErrorResponse,
  requireLearningAdmin,
} from "@/lib/learning/http";
import { isLearningId, LearningError } from "@/lib/learning/validation";

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const rejected = await requireLearningAdmin(req);
    if (rejected) return rejected;
    const { id } = await context.params;
    if (!isLearningId(id)) throw new LearningError("ID tidak valid.");
    await deleteLesson(id);
    return NextResponse.json({ success: true });
  } catch (error) {
    return learningErrorResponse(error);
  }
}
