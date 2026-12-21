"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowDownToLine,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  Clock3,
  FileText,
  Headphones,
  Play,
  Search,
  Upload,
  X,
} from "lucide-react";
import {
  CATEGORIES,
  type PublicLesson,
  type PublicMedia,
} from "@/lib/learning/types";
import { parseProgress, useLearningProgress } from "@/lib/learning/progress";
import {
  CatalogSkeleton,
  LearningEmpty,
  LearningFooter,
  LearningHeader,
  useCatalog,
} from "./shared";
import LearningAccess, { type LearningUser } from "./LearningAccess";
import LearningAccount from "./LearningAccount";

function MediaPlayer({ media }: { media: PublicMedia }) {
  const [failed, setFailed] = useState(false);
  const video = media.mimeType.startsWith("video/");
  const audio = media.mimeType.startsWith("audio/");
  return (
    <section className="learn-player">
      <div className="learn-player-label">
        {video ? (
          <Play size={17} aria-hidden="true" />
        ) : audio ? (
          <Headphones size={17} aria-hidden="true" />
        ) : (
          <FileText size={17} aria-hidden="true" />
        )}
        <h3>{media.filename}</h3>
      </div>
      {video && (
        <video
          controls
          playsInline
          preload="metadata"
          onError={() => setFailed(true)}
          aria-label={media.filename}
        >
          <source src={media.url} type={media.mimeType} />
          <track kind="captions" />
          Browser ini belum mendukung video.
        </video>
      )}
      {audio && (
        <audio
          controls
          preload="none"
          onError={() => setFailed(true)}
          aria-label={media.filename}
        >
          <source src={media.url} type={media.mimeType} />
          Browser ini belum mendukung audio.
        </audio>
      )}
      {failed && (
        <p role="alert" className="learn-notice">
          Media belum bisa diputar. Coba buka file langsung; periksa koneksi dan
          format media.
        </p>
      )}
      <a
        href={media.url}
        target="_blank"
        rel="noreferrer"
        className="learn-text-link"
      >
        <ArrowDownToLine size={16} aria-hidden="true" />
        {audio || video ? "Buka file langsung" : "Unduh modul PDF"}
      </a>
    </section>
  );
}

function LessonBody({
  lesson,
  complete,
  onComplete,
  next,
  open,
}: {
  lesson: PublicLesson;
  complete: boolean;
  onComplete: () => void;
  next?: PublicLesson;
  open: (id: string) => void;
}) {
  return (
    <article className="learn-lesson" aria-labelledby="lesson-title">
      <div className="learn-eyebrow">
        {lesson.level} <span aria-hidden="true">/</span> {lesson.category}
      </div>
      <h1 id="lesson-title">{lesson.title}</h1>
      {lesson.summary && (
        <p className="learn-lesson-summary">{lesson.summary}</p>
      )}
      <div className="learn-lesson-meta">
        <Clock3 size={15} aria-hidden="true" /> {lesson.durationMinutes} menit{" "}
        {complete && (
          <span>
            <CheckCircle2 size={15} aria-hidden="true" /> Selesai dipelajari
          </span>
        )}
      </div>
      {lesson.content && (
        <div className="learn-prose">
          {lesson.content
            .split(/\n\s*\n/)
            .map((paragraph, index) =>
              paragraph.startsWith("# ") ? (
                <h2 key={index}>{paragraph.slice(2)}</h2>
              ) : (
                <p key={index}>{paragraph}</p>
              ),
            )}
        </div>
      )}
      {lesson.media.map((media) => (
        <MediaPlayer media={media} key={media.id} />
      ))}
      <div className="learn-lesson-actions">
        <button
          className={
            complete ? "learn-button learn-button-secondary" : "learn-button"
          }
          onClick={onComplete}
        >
          <Check size={17} aria-hidden="true" />
          {complete ? "Batalkan tanda selesai" : "Tandai sudah dipelajari"}
        </button>
        {next && (
          <button className="learn-text-link" onClick={() => open(next.id)}>
            Pelajaran selanjutnya <ArrowRight size={17} aria-hidden="true" />
          </button>
        )}
      </div>
    </article>
  );
}

function LearningContent({
  user,
  logout,
}: {
  user: LearningUser;
  logout: () => Promise<void>;
}) {
  const { data, error, loading, refresh } = useCatalog();
  const { progress, save } = useLearningProgress(user.id);
  const router = useRouter();
  const params = useSearchParams();
  const selectedId = params.get("modul");
  const [tab, setTab] = useState<"modules" | "progress">("modules");
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("Semua");
  const [notice, setNotice] = useState("");
  const [accountOpen, setAccountOpen] = useState(false);
  const restoreInput = useRef<HTMLInputElement>(null);
  const modules = data?.modules || [];
  const selected = modules.find((m) => m.id === selectedId);
  const completed = modules.filter((m) => progress.completed.includes(m.id));
  const percent = modules.length
    ? Math.round((completed.length / modules.length) * 100)
    : 0;
  const last = modules.find((m) => m.id === progress.lastLesson);
  const resume =
    last ||
    modules.find((m) => !progress.completed.includes(m.id)) ||
    modules[0];
  const filtered = modules.filter(
    (m) =>
      (category === "Semua" || m.category === category) &&
      `${m.title} ${m.summary} ${m.level} ${m.content}`
        .toLocaleLowerCase()
        .includes(query.toLocaleLowerCase()) &&
      (tab !== "progress" || progress.completed.includes(m.id)),
  );
  const categories = CATEGORIES.filter((category) =>
    modules.some((m) => m.category === category),
  );

  function open(id: string) {
    try {
      save({ ...progress, lastLesson: id });
    } catch (error) {
      setNotice((error as Error).message);
    }
    router.push(`/belajar?modul=${encodeURIComponent(id)}`);
  }

  function toggleComplete() {
    if (!selected) return;
    try {
      save({
        lastLesson: selected.id,
        completed: progress.completed.includes(selected.id)
          ? progress.completed.filter((id) => id !== selected.id)
          : [...progress.completed, selected.id],
      });
      setNotice(
        progress.completed.includes(selected.id)
          ? "Tanda selesai dibatalkan."
          : "Progres tersimpan di perangkat ini.",
      );
    } catch (error) {
      setNotice((error as Error).message);
    }
  }

  function backup() {
    const url = URL.createObjectURL(
      new Blob([JSON.stringify({ version: 1, ...progress }, null, 2)], {
        type: "application/json",
      }),
    );
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "wortelemes-progres-belajar.json";
    anchor.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  async function restore(file: File | undefined) {
    if (!file) return;
    try {
      if (file.size > 100000) throw new Error("File cadangan maksimal 100 KB.");
      const raw = await file.text();
      const parsed = JSON.parse(raw);
      if (parsed.version !== 1 || !Array.isArray(parsed.completed))
        throw new Error("Gunakan file cadangan progres Wortelemes.");
      const restored = parseProgress(raw);
      if (restored.completed.length !== new Set(parsed.completed).size)
        throw new Error("Isi cadangan progres tidak valid.");
      save({
        completed: [...new Set([...progress.completed, ...restored.completed])],
        lastLesson: restored.lastLesson || progress.lastLesson,
      });
      setNotice("Cadangan digabungkan dengan progres perangkat ini.");
    } catch (error) {
      setNotice(
        error instanceof Error
          ? error.message
          : "Cadangan belum bisa dipulihkan.",
      );
    }
    if (restoreInput.current) restoreInput.current.value = "";
  }

  return (
    <div className="learn-app" lang="id">
      <a href="#learning-content" className="learn-skip">
        Langsung ke materi
      </a>
      <div className="learn-container">
        <LearningHeader
          userLabel={user.name}
          onLogout={logout}
          canManage={user.admin}
          onAccount={
            user.canChangePassword ? () => setAccountOpen(true) : undefined
          }
        />
        {notice && (
          <div className="learn-notice learn-notice-dismiss" role="status">
            <span>{notice}</span>
            <button
              onClick={() => setNotice("")}
              aria-label="Tutup pemberitahuan"
            >
              <X size={17} />
            </button>
          </div>
        )}
        <main id="learning-content">
          {accountOpen ? (
            <LearningAccount
              user={user}
              onClose={() => setAccountOpen(false)}
            />
          ) : selectedId ? (
            <>
              <Link href="/belajar" className="learn-back">
                <ArrowLeft size={17} aria-hidden="true" /> Semua pelajaran
              </Link>
              {loading ? (
                <CatalogSkeleton />
              ) : error ? (
                <div className="learn-notice" role="alert">
                  {error}{" "}
                  <button onClick={() => refresh()} className="learn-text-link">
                    Coba lagi
                  </button>
                </div>
              ) : !selected ? (
                <LearningEmpty title="Pelajaran tidak ditemukan">
                  <p>
                    Materi ini mungkin belum diterbitkan atau sudah dihapus.
                  </p>
                  <Link href="/belajar" className="learn-text-link">
                    Kembali ke daftar pelajaran <ArrowRight size={16} />
                  </Link>
                </LearningEmpty>
              ) : (
                <div className="learn-reader">
                  <aside
                    className="learn-syllabus"
                    aria-label="Daftar pelajaran"
                  >
                    <p className="learn-eyebrow">Dalam ruang belajar</p>
                    <ol>
                      {modules.map((module, index) => (
                        <li key={module.id}>
                          <button
                            onClick={() => open(module.id)}
                            aria-current={
                              module.id === selectedId ? "page" : undefined
                            }
                          >
                            <span>
                              {progress.completed.includes(module.id) ? (
                                <Check size={15} aria-hidden="true" />
                              ) : (
                                String(index + 1).padStart(2, "0")
                              )}
                            </span>
                            <span>{module.title}</span>
                          </button>
                        </li>
                      ))}
                    </ol>
                  </aside>
                  <LessonBody
                    key={selected.id}
                    lesson={selected}
                    complete={progress.completed.includes(selected.id)}
                    onComplete={toggleComplete}
                    next={modules[modules.indexOf(selected) + 1]}
                    open={open}
                  />
                </div>
              )}
            </>
          ) : (
            <>
              <section className="learn-hero" aria-labelledby="learning-title">
                <div className="learn-hero-copy">
                  <p className="learn-eyebrow">
                    <span className="learn-dot" /> Ruang belajar bahasa Jepang
                  </p>
                  <h1 id="learning-title">
                    Mulai dari <span lang="ja">あ</span>.<br />
                    Lanjut sedikit
                    <br className="learn-mobile-break" /> setiap hari.
                  </h1>
                  <p>
                    Belajar dengan ritmemu sendiri. Baca materinya, dengarkan
                    pelafalannya, lalu coba lagi bersama keluarga.
                  </p>
                  {resume ? (
                    <button
                      className="learn-button"
                      onClick={() => open(resume.id)}
                    >
                      {last ? "Lanjutkan belajar" : "Mulai belajar"}
                      <ArrowRight size={18} aria-hidden="true" />
                    </button>
                  ) : (
                    <a
                      href="#daftar-pelajaran"
                      className="learn-button learn-button-secondary"
                    >
                      Lihat ruang belajar{" "}
                      <ArrowRight size={18} aria-hidden="true" />
                    </a>
                  )}
                </div>
                <div className="learn-kana-art" aria-hidden="true">
                  <div className="learn-art-grid" />
                  <span className="learn-art-label">
                    いっぽ ずつ / selangkah demi selangkah
                  </span>
                  <span className="learn-art-kana" lang="ja">
                    あ
                  </span>
                  <span className="learn-art-caption">
                    <span>01 — awal yang kecil</span>
                    <span>はじめましょう</span>
                  </span>
                </div>
              </section>
              <section
                className="learn-progress-strip"
                aria-label="Progres belajar"
              >
                <div>
                  <span className="learn-progress-icon">
                    <BookOpen size={20} strokeWidth={1.5} aria-hidden="true" />
                  </span>
                  <div>
                    <strong>
                      {completed.length}{" "}
                      <span>dari {modules.length} pelajaran selesai</span>
                    </strong>
                    <p>Progres tersimpan di browser perangkat ini.</p>
                  </div>
                </div>
                <div className="learn-progress-track">
                  <progress
                    value={percent}
                    max={100}
                    aria-label={`${percent}% pelajaran selesai`}
                  />
                  <span>{percent}%</span>
                </div>
              </section>
              <section
                id="daftar-pelajaran"
                className="learn-catalog"
                aria-labelledby="catalog-title"
              >
                <div className="learn-section-heading">
                  <div>
                    <p className="learn-eyebrow">Perpustakaan kecilmu</p>
                    <h2 id="catalog-title">Satu langkah hari ini.</h2>
                  </div>
                  <span className="learn-count">
                    {modules.length.toString().padStart(2, "0")} pelajaran
                    tersedia
                  </span>
                </div>
                <div className="learn-catalog-toolbar">
                  <div
                    className="learn-tabs"
                    role="group"
                    aria-label="Tampilan pelajaran"
                  >
                    <button
                      aria-pressed={tab === "modules"}
                      onClick={() => setTab("modules")}
                    >
                      Semua materi
                    </button>
                    <button
                      aria-pressed={tab === "progress"}
                      onClick={() => setTab("progress")}
                    >
                      Sudah dipelajari <span>{completed.length}</span>
                    </button>
                  </div>
                  <label className="learn-search">
                    <Search size={18} aria-hidden="true" />
                    <span className="sr-only">Cari pelajaran</span>
                    <input
                      type="search"
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                      placeholder="Cari judul, kosakata, atau topik…"
                    />
                  </label>
                </div>
                {!!categories.length && (
                  <div
                    className="learn-filters"
                    role="group"
                    aria-label="Kategori materi"
                  >
                    {["Semua", ...categories].map((item) => (
                      <button
                        key={item}
                        aria-pressed={category === item}
                        onClick={() => setCategory(item)}
                      >
                        {item}
                      </button>
                    ))}
                  </div>
                )}
                {loading ? (
                  <CatalogSkeleton />
                ) : error ? (
                  <div className="learn-notice" role="alert">
                    {error}{" "}
                    <button
                      onClick={() => refresh()}
                      className="learn-text-link"
                    >
                      Coba lagi
                    </button>
                  </div>
                ) : !modules.length ? (
                  <LearningEmpty title="Ruangnya siap. Materi segera menyusul.">
                    <p>
                      Pelajaran yang diterbitkan pengelola akan muncul di sini,
                      lengkap dengan audio, video, atau modul bacaan.
                    </p>
                    <Link href="/belajar/admin" className="learn-text-link">
                      Tambahkan materi pertama{" "}
                      <ArrowRight size={16} aria-hidden="true" />
                    </Link>
                  </LearningEmpty>
                ) : !filtered.length ? (
                  <LearningEmpty
                    title={
                      tab === "progress" && !query
                        ? "Langkah pertamamu menunggu."
                        : "Belum ada materi yang cocok."
                    }
                  >
                    <p>
                      {tab === "progress" && !query
                        ? "Buka satu pelajaran, lalu tandai selesai setelah mempelajarinya."
                        : "Coba kata kunci lain atau tampilkan semua kategori."}
                    </p>
                    <button
                      className="learn-text-link"
                      onClick={() => {
                        setQuery("");
                        setCategory("Semua");
                        setTab("modules");
                      }}
                    >
                      Tampilkan semua materi{" "}
                      <ArrowRight size={16} aria-hidden="true" />
                    </button>
                  </LearningEmpty>
                ) : (
                  <ol className="learn-module-list">
                    {filtered.map((module) => (
                      <li key={module.id}>
                        <button
                          onClick={() => open(module.id)}
                          className="learn-module-row"
                        >
                          <span
                            className={`learn-module-number${progress.completed.includes(module.id) ? " is-complete" : ""}`}
                          >
                            {progress.completed.includes(module.id) ? (
                              <Check size={23} aria-hidden="true" />
                            ) : (
                              String(modules.indexOf(module) + 1).padStart(
                                2,
                                "0",
                              )
                            )}
                          </span>
                          <span className="learn-module-info">
                            <span className="learn-module-tags">
                              {module.category}{" "}
                              <span aria-hidden="true">·</span> {module.level}
                            </span>
                            <strong>{module.title}</strong>
                            <span className="learn-module-summary">
                              {module.summary ||
                                "Buka pelajaran untuk mulai belajar."}
                            </span>
                          </span>
                          <span className="learn-module-formats">
                            {module.media.some((m) =>
                              m.mimeType.startsWith("audio"),
                            ) && (
                              <Headphones
                                size={17}
                                aria-label="Audio tersedia"
                              />
                            )}
                            {module.media.some((m) =>
                              m.mimeType.startsWith("video"),
                            ) && <Play size={17} aria-label="Video tersedia" />}
                            <span>{module.durationMinutes} menit</span>
                          </span>
                          <ArrowRight
                            size={20}
                            className="learn-row-arrow"
                            aria-hidden="true"
                          />
                        </button>
                      </li>
                    ))}
                  </ol>
                )}
              </section>
              <section className="learn-backup">
                <div>
                  <h3>Belajar pindah perangkat?</h3>
                  <p>
                    Simpan cadangan progres, lalu pulihkan di perangkat lain.
                    Materi tetap bisa diakses selama terhubung internet.
                  </p>
                </div>
                <div className="learn-backup-actions">
                  <button className="learn-text-link" onClick={backup}>
                    <ArrowDownToLine size={16} aria-hidden="true" /> Simpan
                    progres
                  </button>
                  <button
                    className="learn-text-link"
                    onClick={() => restoreInput.current?.click()}
                  >
                    <Upload size={16} aria-hidden="true" /> Pulihkan
                  </button>
                  <input
                    ref={restoreInput}
                    type="file"
                    accept=".json,application/json"
                    hidden
                    aria-label="Pilih cadangan progres"
                    onChange={(event) => restore(event.target.files?.[0])}
                  />
                </div>
              </section>
              <details className="learn-install-help">
                <summary>Tambahkan ke layar utama HP</summary>
                <p>
                  iPhone/iPad: buka lewat Safari → Bagikan → Tambahkan ke Layar
                  Utama. Android: buka menu browser → Tambahkan ke layar utama.
                  Koneksi internet tetap diperlukan untuk membuka materi dan
                  media.
                </p>
              </details>
            </>
          )}
        </main>
        <LearningFooter />
      </div>
    </div>
  );
}

export default function LearningHub() {
  return (
    <LearningAccess>
      {(user, logout) => (
        <LearningContent key={user.id} user={user} logout={logout} />
      )}
    </LearningAccess>
  );
}
