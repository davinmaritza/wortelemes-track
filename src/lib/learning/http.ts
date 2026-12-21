import { NextRequest, NextResponse } from "next/server";
import { isLearningAdmin } from "./auth";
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
  if (!(await isLearningAdmin(req)))
    return NextResponse.json(
      { error: "Silakan masuk sebagai pengelola." },
      { status: 401 },
    );
  assertLearningOrigin(req);
  return rejectIfWriteRateLimited(req);
}

export function assertLearningOrigin(req: NextRequest) {
  const origin = req.headers.get("origin");
  if (!origin) return;
  try {
    // Next normalizes loopback URLs to localhost. The Host header preserves
    // the authority used by the browser, including 127.0.0.1 in development.
    const expected = new URL(req.nextUrl.origin);
    expected.host = req.headers.get("host") || expected.host;
    if (origin === new URL(origin).origin && origin === expected.origin) return;
  } catch {
    /* Invalid origins are rejected below. */
  }
  throw new LearningError("Asal permintaan tidak diizinkan.", 403);
}

export async function learningBody(req: NextRequest) {
  const body = await req.text();
  if (body.length > 200000) throw new LearningError("Data terlalu besar.", 413);
  return JSON.parse(body) as unknown;
}
