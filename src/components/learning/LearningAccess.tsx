"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { ArrowRight, LockKeyhole } from "lucide-react";
import { LearningFooter, LearningHeader, learningRequest } from "./shared";

export type LearningUser = { id: string; name: string; admin: boolean };

export default function LearningAccess({
  children,
}: {
  children: (
    user: LearningUser,
    logout: () => Promise<void>,
  ) => React.ReactNode;
}) {
  const [user, setUser] = useState<LearningUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const check = useCallback(async () => {
    try {
      const result = await learningRequest("/api/learning/session", {
        cache: "no-store",
      });
      setUser(result.user);
    } catch (error) {
      setUser(null);
      setError((error as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    learningRequest("/api/learning/session", { cache: "no-store" })
      .then((result) => {
        if (active) setUser(result.user);
      })
      .catch((error) => {
        if (active) setError(error.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    const visibility = () => {
      if (document.visibilityState === "visible") void check();
    };
    window.addEventListener("learning-session-expired", check);
    document.addEventListener("visibilitychange", visibility);
    return () => {
      active = false;
      window.removeEventListener("learning-session-expired", check);
      document.removeEventListener("visibilitychange", visibility);
    };
  }, [check]);

  async function login(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    const form = new FormData(event.currentTarget);
    try {
      const result = await learningRequest("/api/learning/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: form.get("email"),
          password: form.get("password"),
        }),
      });
      setUser(result.user);
    } catch (error) {
      setError((error as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function logout() {
    setBusy(true);
    try {
      await learningRequest("/api/learning/session", { method: "DELETE" });
      if (user?.admin) await learningRequest("/api/auth", { method: "DELETE" });
      setUser(null);
      setError("");
    } catch (error) {
      setError((error as Error).message);
    } finally {
      setBusy(false);
    }
  }

  if (user)
    return (
      <>
        {error && (
          <div className="learn-session-error" role="alert">
            {error}
          </div>
        )}
        {children(user, logout)}
      </>
    );
  return (
    <div className="learn-app" lang="id">
      <div className="learn-container">
        <LearningHeader />
        <main className="learn-login-main">
          {loading ? (
            <p role="status">Memeriksa akses belajar…</p>
          ) : (
            <section
              className="learn-login-panel"
              aria-labelledby="family-login-title"
            >
              <span className="learn-login-kana" lang="ja" aria-hidden="true">
                あ
              </span>
              <p className="learn-eyebrow">
                <LockKeyhole size={13} aria-hidden="true" /> Ruang belajar
                keluarga
              </p>
              <h1 id="family-login-title">
                Sedikit belajar.
                <br />
                Setiap hari.
              </h1>
              <p className="learn-login-intro">
                Masuk dengan akunmu untuk melanjutkan belajar bahasa Jepang.
              </p>
              <form onSubmit={login} className="learn-form">
                <label>
                  Email
                  <input
                    name="email"
                    type="email"
                    autoComplete="username"
                    autoCapitalize="none"
                    maxLength={254}
                    required
                    placeholder="nama@email.com"
                  />
                </label>
                <label>
                  Password
                  <input
                    name="password"
                    type="password"
                    autoComplete="current-password"
                    maxLength={128}
                    required
                    placeholder="Password akunmu"
                  />
                </label>
                {error && (
                  <p className="learn-notice" role="alert">
                    {error}
                  </p>
                )}
                <button className="learn-button" disabled={busy} type="submit">
                  {busy ? "Sedang masuk…" : "Masuk & mulai belajar"}
                  <ArrowRight size={18} aria-hidden="true" />
                </button>
              </form>
              <p className="learn-login-help">
                Belum punya akun atau lupa password?
                <br />
                Hubungi pengelola keluarga untuk bantuan akses.
              </p>
            </section>
          )}
        </main>
        <LearningFooter />
      </div>
    </div>
  );
}
