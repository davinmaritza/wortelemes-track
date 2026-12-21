import { NextRequest, NextResponse } from "next/server";
import { isAdminRequest } from "@/lib/auth";
import { rejectIfWriteRateLimited } from "@/lib/rate-limit";
import { LearningError } from "./validation";

export function learningErrorResponse(error: unknown) {
  if (error instanceof LearningError)
    return NextResponse.json(
      { error: error.message },
      {
        status: error.status,
        headers: { "Cache-Control": "private, no-store" },
      },
    );
  if (error instanceof SyntaxError)
    return NextResponse.json(
      { error: "Format data tidak valid." },
      { status: 400 },
    );
  console.error(
    "Learning request failed:",
    error instanceof Error ? error.message : "Unknown error",
  );
  return NextResponse.json(
    { error: "Permintaan belum berhasil. Coba lagi." },
    { status: 500 },
  );
}

export async function requireLearningAdmin(req: NextRequest) {
  if (!isAdminRequest(req))
    return NextResponse.json(
      { error: "Silakan masuk sebagai pengelola." },
      { status: 401 },
    );
  const origin = req.headers.get("origin");
  if (origin && origin !== req.nextUrl.origin)
    return NextResponse.json(
      { error: "Asal permintaan tidak diizinkan." },
      { status: 403 },
    );
  return rejectIfWriteRateLimited(req);
}

export async function learningBody(req: NextRequest) {
  const body = await req.text();
  if (body.length > 200000) throw new LearningError("Data terlalu besar.", 413);
  return JSON.parse(body) as unknown;
}
