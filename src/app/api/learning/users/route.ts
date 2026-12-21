import { NextRequest, NextResponse } from "next/server";
import { isLearningAdmin, learningAuthAdmin } from "@/lib/learning/auth";
import {
  learningBody,
  learningErrorResponse,
  requireLearningAdmin,
} from "@/lib/learning/http";
import { LearningError } from "@/lib/learning/validation";

export async function GET(req: NextRequest) {
  try {
    if (!(await isLearningAdmin(req)))
      throw new LearningError("Silakan masuk sebagai pengelola.", 401);
    const auth = learningAuthAdmin();
    const users = [];
    for (let page = 1; ; page++) {
      const { data, error } = await auth.auth.admin.listUsers({
        page,
        perPage: 100,
      });
      if (error)
        throw new LearningError("Daftar akun belum dapat dimuat.", 503);
      users.push(
        ...data.users
          .filter((u) => u.app_metadata?.learning_managed === true)
          .map((u) => ({
            id: u.id,
            email: u.email,
            name: String(u.user_metadata?.display_name || ""),
            active: u.app_metadata?.learning_access === true,
            isAdmin: u.app_metadata?.learning_admin === true,
            username:
              typeof u.app_metadata?.learning_username === "string"
                ? u.app_metadata.learning_username
                : undefined,
          })),
      );
      if (data.users.length < 100) break;
    }
    return NextResponse.json(
      { users },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch (error) {
    return learningErrorResponse(error);
  }
}

export async function POST(req: NextRequest) {
  try {
    const rejected = await requireLearningAdmin(req);
    if (rejected) return rejected;
    const body = (await learningBody(req)) as Record<string, unknown>;
    if (
      typeof body?.name !== "string" ||
      !body.name.trim() ||
      body.name.length > 80
    )
      throw new LearningError("Nama wajib diisi, maksimal 80 karakter.");
    if (
      typeof body.email !== "string" ||
      body.email.length > 254 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(body.email)
    )
      throw new LearningError("Email tidak valid.");
    if (
      typeof body.password !== "string" ||
      body.password.length < 12 ||
      body.password.length > 128
    )
      throw new LearningError("Password harus 12–128 karakter.");
    const { data, error } = await learningAuthAdmin().auth.admin.createUser({
      email: body.email.trim(),
      password: body.password,
      email_confirm: true,
      app_metadata: { learning_managed: true, learning_access: true },
      user_metadata: { display_name: body.name.trim() },
    });
    if (error)
      throw new LearningError(
        "Akun belum dapat dibuat. Periksa email, password, atau akun yang sudah terdaftar.",
        409,
      );
    return NextResponse.json({ id: data.user.id }, { status: 201 });
  } catch (error) {
    return learningErrorResponse(error);
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const rejected = await requireLearningAdmin(req);
    if (rejected) return rejected;
    const body = (await learningBody(req)) as Record<string, unknown>;
    if (typeof body?.id !== "string" || !/^[a-f0-9-]{36}$/.test(body.id))
      throw new LearningError("Akun tidak valid.");
    const auth = learningAuthAdmin();
    const { data, error } = await auth.auth.admin.getUserById(body.id);
    if (error || data.user?.app_metadata?.learning_managed !== true)
      throw new LearningError("Akun tidak ditemukan.", 404);
    if (data.user.app_metadata.learning_admin === true) {
      if (body.active === false)
        throw new LearningError(
          "Akun pengelola tidak dapat dinonaktifkan dari menu ini.",
        );
      if (body.password !== undefined)
        throw new LearningError(
          "Ganti password pengelola melalui menu Akun saya.",
        );
    }
    const update: {
      app_metadata?: Record<string, unknown>;
      password?: string;
    } = {};
    if (typeof body.active === "boolean")
      update.app_metadata = {
        ...data.user.app_metadata,
        learning_access: body.active,
      };
    if (body.password !== undefined) {
      if (
        typeof body.password !== "string" ||
        body.password.length < 12 ||
        body.password.length > 128
      )
        throw new LearningError("Password harus 12–128 karakter.");
      update.password = body.password;
    }
    if (!update.app_metadata && !update.password)
      throw new LearningError("Tidak ada perubahan akun.");
    const result = await auth.auth.admin.updateUserById(body.id, update);
    if (result.error)
      throw new LearningError("Akun belum berhasil diperbarui.", 503);
    return NextResponse.json({ success: true });
  } catch (error) {
    return learningErrorResponse(error);
  }
}
