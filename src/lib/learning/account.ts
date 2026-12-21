import { LearningError } from "./validation.ts";

// This address is an internal Auth identifier, not a contact or recovery inbox.
export const LEARNING_ADMIN_EMAIL = "admin@accounts.wortelemes.com";

export type LearningUser = {
  id: string;
  name: string;
  admin: boolean;
  username?: string;
  canChangePassword: boolean;
};

export function learningLoginEmail(input: unknown): string {
  if (typeof input !== "string" || input.length > 254)
    throw new LearningError("Username atau password tidak sesuai.", 401);
  const identifier = input.trim().toLowerCase();
  if (identifier === "admin") return LEARNING_ADMIN_EMAIL;
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(identifier))
    throw new LearningError("Username atau password tidak sesuai.", 401);
  return identifier;
}

export function learningUserIdentity(user: {
  id: string;
  app_metadata?: Record<string, unknown>;
  user_metadata?: Record<string, unknown>;
}): LearningUser | null {
  if (user.app_metadata?.learning_access !== true) return null;
  return {
    id: user.id,
    name:
      typeof user.user_metadata?.display_name === "string"
        ? user.user_metadata.display_name
        : "Anggota keluarga",
    admin: user.app_metadata.learning_admin === true,
    username:
      typeof user.app_metadata.learning_username === "string"
        ? user.app_metadata.learning_username
        : undefined,
    canChangePassword: true,
  };
}

export function passwordChangeInput(body: unknown) {
  if (!body || typeof body !== "object")
    throw new LearningError("Data password tidak valid.");
  const data = body as Record<string, unknown>;
  if (
    typeof data.currentPassword !== "string" ||
    !data.currentPassword ||
    data.currentPassword.length > 128
  )
    throw new LearningError("Isi password saat ini.");
  if (
    typeof data.newPassword !== "string" ||
    data.newPassword.length < 12 ||
    data.newPassword.length > 128
  )
    throw new LearningError("Password baru harus 12–128 karakter.");
  if (data.currentPassword === data.newPassword)
    throw new LearningError(
      "Password baru harus berbeda dari password saat ini.",
    );
  return {
    currentPassword: data.currentPassword,
    newPassword: data.newPassword,
  };
}
