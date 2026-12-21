"use client";

import { useState, type FormEvent } from "react";
import { ArrowLeft, KeyRound, Check } from "lucide-react";
import type { LearningUser } from "@/lib/learning/account";
import { learningRequest } from "./shared";

export default function LearningAccount({
  user,
  onClose,
}: {
  user: LearningUser;
  onClose: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function changePassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setNotice("");
    const element = event.currentTarget;
    const form = new FormData(element);
    const newPassword = String(form.get("newPassword") || "");
    if (newPassword !== form.get("confirmPassword")) {
      setError("Konfirmasi password baru belum sama.");
      (
        element.elements.namedItem("confirmPassword") as HTMLInputElement
      ).focus();
      return;
    }
    setBusy(true);
    try {
      await learningRequest("/api/learning/session", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          currentPassword: form.get("currentPassword"),
          newPassword,
        }),
      });
      element.reset();
      setNotice(
        "Password berhasil diganti. Gunakan password baru untuk login berikutnya.",
      );
    } catch (error) {
      setError((error as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="learn-account-panel" aria-labelledby="account-title">
      <button className="learn-back" onClick={onClose} disabled={busy}>
        <ArrowLeft size={17} aria-hidden="true" /> Kembali
      </button>
      <p className="learn-eyebrow">
        <KeyRound size={14} aria-hidden="true" /> Pengaturan akun
      </p>
      <h1 id="account-title">Akun saya</h1>
      <p className="learn-muted">
        {user.name}
        {user.username ? ` · ${user.username}` : ""}
      </p>
      <form className="learn-form" onSubmit={changePassword}>
        <h2>Ganti password</h2>
        <label>
          Password saat ini
          <input
            name="currentPassword"
            type="password"
            autoComplete="current-password"
            maxLength={128}
            required
            disabled={busy}
          />
        </label>
        <div className="learn-password-field">
          <label>
            Password baru
            <input
              name="newPassword"
              type="password"
              autoComplete="new-password"
              minLength={12}
              maxLength={128}
              required
              disabled={busy}
              aria-describedby="learning-password-help"
            />
          </label>
          <small id="learning-password-help">
            Gunakan 12–128 karakter dan password yang berbeda dari akun lain.
          </small>
        </div>
        <label>
          Ulangi password baru
          <input
            name="confirmPassword"
            type="password"
            autoComplete="new-password"
            minLength={12}
            maxLength={128}
            required
            disabled={busy}
          />
        </label>
        {error && (
          <p className="learn-notice" role="alert">
            {error}
          </p>
        )}
        {notice && (
          <p className="learn-notice" role="status">
            {notice}
          </p>
        )}
        <button className="learn-button" type="submit" disabled={busy}>
          <Check size={17} aria-hidden="true" />
          {busy ? "Mengganti password…" : "Simpan password baru"}
        </button>
      </form>
    </section>
  );
}
