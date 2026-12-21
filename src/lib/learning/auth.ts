import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";
import type { NextRequest } from "next/server";
import { isAdminRequest } from "@/lib/auth";
import { LearningError } from "./validation";
import { learningUserIdentity } from "./account";

export async function learningAuthClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key)
    throw new LearningError(
      "Akun belajar belum dikonfigurasi. Hubungi pengelola.",
      503,
    );
  const store = await cookies();
  return createServerClient(url, key, {
    cookieOptions: {
      name: "wortelemes_learning",
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
    },
    cookies: {
      getAll() {
        return store.getAll();
      },
      setAll(values) {
        values.forEach(({ name, value, options }) =>
          store.set(name, value, options),
        );
      },
    },
  });
}

export function learningAuthAdmin() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key)
    throw new LearningError(
      "Pengelolaan akun membutuhkan konfigurasi Supabase di server.",
      503,
    );
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export async function learningAccountSession(req: NextRequest) {
  if (
    !req.cookies
      .getAll()
      .some((cookie) => cookie.name.startsWith("wortelemes_learning"))
  )
    return null;
  // Check against the Auth server, including current access flags; never trust client metadata.
  const auth = await learningAuthClient();
  const {
    data: { user },
    error,
  } = await auth.auth.getUser();
  if (error || !user || !learningUserIdentity(user)) return null;
  return { auth, user };
}

export async function learningIdentity(req: NextRequest) {
  if (isAdminRequest(req))
    return {
      id: "admin",
      name: "Pengelola",
      admin: true,
      canChangePassword: false,
    };
  const session = await learningAccountSession(req);
  return session ? learningUserIdentity(session.user) : null;
}

export async function isLearningAdmin(req: NextRequest) {
  return (await learningIdentity(req))?.admin === true;
}
