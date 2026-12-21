import { NextRequest, NextResponse } from "next/server";
import { learningAuthClient, learningIdentity } from "@/lib/learning/auth";
import { learningBody, learningErrorResponse } from "@/lib/learning/http";
import { consumeRateLimit, AUTH_RATE_LIMIT } from "@/lib/rate-limit";
import { LearningError } from "@/lib/learning/validation";

export async function GET(req: NextRequest) {
  try {
    return NextResponse.json(
      { user: await learningIdentity(req) },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch (error) {
    return learningErrorResponse(error);
  }
}

export async function POST(req: NextRequest) {
  try {
    const origin = req.headers.get("origin");
    if (origin && origin !== req.nextUrl.origin)
      throw new LearningError("Asal permintaan tidak diizinkan.", 403);
    const limit = await consumeRateLimit(
      req,
      "learning-login",
      AUTH_RATE_LIMIT.max,
      AUTH_RATE_LIMIT.windowMs,
    );
    if (!limit.allowed)
      return NextResponse.json(
        { error: "Terlalu banyak percobaan. Coba lagi nanti." },
        {
          status: 429,
          headers: {
            "Retry-After": String(
              Math.max(
                1,
                Math.ceil(
                  (new Date(limit.resetAt).getTime() - Date.now()) / 1000,
                ),
              ),
            ),
          },
        },
      );
    const body = (await learningBody(req)) as Record<string, unknown>;
    if (
      typeof body?.email !== "string" ||
      body.email.length > 254 ||
      typeof body.password !== "string" ||
      !body.password ||
      body.password.length > 128
    )
      throw new LearningError("Email atau password tidak sesuai.", 401);
    const auth = await learningAuthClient();
    const { data, error } = await auth.auth.signInWithPassword({
      email: body.email.trim(),
      password: body.password,
    });
    if (
      error ||
      !data.user ||
      data.user.app_metadata?.learning_access !== true
    ) {
      if (data.session) await auth.auth.signOut({ scope: "local" });
      throw new LearningError(
        "Email atau password tidak sesuai, atau akses belum diaktifkan.",
        401,
      );
    }
    return NextResponse.json(
      {
        user: {
          id: data.user.id,
          name: String(
            data.user.user_metadata?.display_name || "Anggota keluarga",
          ),
          admin: false,
        },
      },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch (error) {
    return learningErrorResponse(error);
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const origin = req.headers.get("origin");
    if (origin && origin !== req.nextUrl.origin)
      throw new LearningError("Asal permintaan tidak diizinkan.", 403);
    const auth = await learningAuthClient();
    await auth.auth.signOut({ scope: "local" });
    return NextResponse.json(
      { success: true },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch (error) {
    return learningErrorResponse(error);
  }
}
