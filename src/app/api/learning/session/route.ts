import { NextRequest, NextResponse } from "next/server";
import { withoutAdminCookie } from "@/lib/auth";
import {
  learningAuthClient,
  learningAccountSession,
  learningIdentity,
} from "@/lib/learning/auth";
import {
  learningLoginEmail,
  learningUserIdentity,
  passwordChangeInput,
} from "@/lib/learning/account";
import {
  assertLearningOrigin,
  learningBody,
  learningErrorResponse,
} from "@/lib/learning/http";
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
    assertLearningOrigin(req);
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
      typeof body?.password !== "string" ||
      !body.password ||
      body.password.length > 128
    )
      throw new LearningError("Username atau password tidak sesuai.", 401);
    const email = learningLoginEmail(body.identifier ?? body.email);
    const auth = await learningAuthClient();
    const { data, error } = await auth.auth.signInWithPassword({
      email,
      password: body.password,
    });
    if (error || !data.user || !learningUserIdentity(data.user)) {
      if (data.session) await auth.auth.signOut({ scope: "local" });
      throw new LearningError(
        "Username atau password tidak sesuai, atau akses belum diaktifkan.",
        401,
      );
    }
    return withoutAdminCookie(
      NextResponse.json(
        {
          user: learningUserIdentity(data.user),
        },
        { headers: { "Cache-Control": "private, no-store" } },
      ),
    );
  } catch (error) {
    return learningErrorResponse(error);
  }
}

export async function PATCH(req: NextRequest) {
  try {
    assertLearningOrigin(req);
    const session = await learningAccountSession(req);
    if (!session || !session.user.email)
      throw new LearningError("Silakan masuk kembali.", 401);
    const limit = await consumeRateLimit(
      req,
      `learning-password:${session.user.id}`,
      5,
      AUTH_RATE_LIMIT.windowMs,
    );
    if (!limit.allowed)
      return NextResponse.json(
        { error: "Terlalu banyak percobaan. Coba lagi nanti." },
        {
          status: 429,
          headers: {
            "Cache-Control": "private, no-store",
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
    const { currentPassword, newPassword } = passwordChangeInput(
      await learningBody(req),
    );
    // Reauthenticate the server-verified account. The request cannot choose another user.
    const verified = await session.auth.auth.signInWithPassword({
      email: session.user.email,
      password: currentPassword,
    });
    if (verified.error || verified.data.user?.id !== session.user.id)
      throw new LearningError("Password saat ini tidak sesuai.", 401);
    const result = await session.auth.auth.updateUser({
      password: newPassword,
    });
    if (result.error)
      throw new LearningError(
        result.error.code === "weak_password"
          ? "Gunakan password baru yang lebih kuat."
          : "Password belum berhasil diganti. Coba lagi.",
        result.error.code === "weak_password" ? 400 : 503,
      );
    return NextResponse.json(
      { success: true },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch (error) {
    return learningErrorResponse(error);
  }
}

export async function DELETE(req: NextRequest) {
  try {
    assertLearningOrigin(req);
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
