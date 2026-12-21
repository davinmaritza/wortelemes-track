"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Plus, UserRound } from "lucide-react";
import { learningRequest, LearningEmpty } from "./shared";

type Member = {
  id: string;
  email: string;
  name: string;
  active: boolean;
  isAdmin?: boolean;
  username?: string;
};

export default function LearningUsers() {
  const [users, setUsers] = useState<Member[]>([]);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [resetId, setResetId] = useState<string | null>(null);
  async function load() {
    setError("");
    try {
      const data = await learningRequest("/api/learning/users", {
        cache: "no-store",
      });
      setUsers(data.users);
    } catch (error) {
      setError((error as Error).message);
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => {
    let active = true;
    learningRequest("/api/learning/users", { cache: "no-store" })
      .then((data) => {
        if (active) setUsers(data.users);
      })
      .catch((error) => {
        if (active) setError(error.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  async function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setNotice("");
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    try {
      await learningRequest("/api/learning/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.get("name"),
          email: form.get("email"),
          password: form.get("password"),
        }),
      });
      formElement.reset();
      setNotice(
        "Akun dibuat. Sampaikan email dan password kepada anggota keluarga secara pribadi.",
      );
      await load();
    } catch (error) {
      setError((error as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function update(
    id: string,
    changes: { active?: boolean; password?: string },
  ) {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await learningRequest("/api/learning/users", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, ...changes }),
      });
      setResetId(null);
      setNotice(
        changes.password
          ? "Password diperbarui. Sampaikan password baru secara pribadi."
          : "Akses akun diperbarui.",
      );
      await load();
    } catch (error) {
      setError((error as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="learn-members">
      <div className="learn-section-heading">
        <div>
          <p className="learn-eyebrow">Akses privat</p>
          <h2>Akun keluarga</h2>
        </div>
        <UserRound size={25} strokeWidth={1.5} aria-hidden="true" />
      </div>
      <p className="learn-muted">
        Setiap orang punya email dan password sendiri. Akun dibuat oleh
        pengelola; tidak ada pendaftaran publik.
      </p>
      {error && (
        <div className="learn-notice" role="alert">
          {error}
          <button onClick={load} className="learn-text-link">
            Coba lagi
          </button>
        </div>
      )}
      {notice && (
        <p className="learn-notice" role="status">
          {notice}
        </p>
      )}
      <form className="learn-form learn-member-form" onSubmit={create}>
        <h3>Tambahkan anggota</h3>
        <label>
          Nama
          <input name="name" autoComplete="off" required maxLength={80} />
        </label>
        <label>
          Email
          <input
            name="email"
            type="email"
            autoComplete="off"
            autoCapitalize="none"
            required
            maxLength={254}
          />
        </label>
        <label>
          Password awal
          <input
            name="password"
            type="password"
            autoComplete="new-password"
            required
            minLength={12}
            maxLength={128}
          />
          <small>
            Minimal 12 karakter. Gunakan password berbeda untuk setiap akun.
          </small>
        </label>
        <button className="learn-button" disabled={busy} type="submit">
          <Plus size={16} aria-hidden="true" />
          {busy ? "Memproses…" : "Buat akun"}
        </button>
      </form>
      {loading ? (
        <p role="status">Memuat akun keluarga…</p>
      ) : !users.length ? (
        <LearningEmpty title="Belum ada akun keluarga">
          <p>Buat akun pertama melalui formulir di atas.</p>
        </LearningEmpty>
      ) : (
        <ul className="learn-member-list">
          {users.map((user) => (
            <li key={user.id}>
              <div>
                <strong>{user.name}</strong>
                <span>{user.username || user.email}</span>
                <small>
                  {user.isAdmin
                    ? "Pengelola"
                    : user.active
                      ? "Akses aktif"
                      : "Akses dinonaktifkan"}
                </small>
              </div>
              {!user.isAdmin && (
                <div className="learn-member-actions">
                  <button
                    className="learn-text-link"
                    disabled={busy}
                    onClick={() => update(user.id, { active: !user.active })}
                  >
                    {user.active ? "Nonaktifkan" : "Aktifkan"}
                  </button>
                  <button
                    className="learn-text-link"
                    disabled={busy}
                    onClick={() =>
                      setResetId(resetId === user.id ? null : user.id)
                    }
                  >
                    Ganti password
                  </button>
                </div>
              )}
              {resetId === user.id && (
                <form
                  className="learn-form learn-password-form"
                  onSubmit={(event) => {
                    event.preventDefault();
                    const password = String(
                      new FormData(event.currentTarget).get("password"),
                    );
                    void update(user.id, { password });
                  }}
                >
                  <label>
                    Password baru untuk {user.name}
                    <input
                      type="password"
                      name="password"
                      autoComplete="new-password"
                      minLength={12}
                      maxLength={128}
                      required
                    />
                  </label>
                  <button
                    className="learn-button learn-button-secondary"
                    type="submit"
                    disabled={busy}
                  >
                    Simpan password
                  </button>
                  <button
                    className="learn-text-link"
                    type="button"
                    onClick={() => setResetId(null)}
                  >
                    Batal
                  </button>
                </form>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
