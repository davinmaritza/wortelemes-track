"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  FileText,
  FolderOpen,
  Headphones,
  LockKeyhole,
  LogOut,
  Pencil,
  Play,
  Plus,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import {
  CATEGORIES,
  LEVELS,
  type Lesson,
  type PublicMedia,
} from "@/lib/learning/types";
import {
  CatalogSkeleton,
  formatBytes,
  LearningEmpty,
  LearningFooter,
  LearningHeader,
  learningRequest,
  useCatalog,
} from "./shared";
import LearningUsers from "./LearningUsers";
import LearningAccount from "./LearningAccount";
import type { LearningUser } from "@/lib/learning/account";

type Editor = Omit<Lesson, "updatedAt">;

function blankLesson(order: number): Editor {
  return {
    id: crypto.randomUUID(),
    title: "",
    summary: "",
    category: "Dasar",
    level: "Pemula",
    content: "",
    order,
    durationMinutes: 10,
    published: false,
    mediaIds: [],
  };
}

function MediaIcon({ type }: { type: string }) {
  return type.startsWith("video") ? (
    <Play size={20} aria-hidden="true" />
  ) : type.startsWith("audio") ? (
    <Headphones size={20} aria-hidden="true" />
  ) : (
    <FileText size={20} aria-hidden="true" />
  );
}

function AdminPagination({
  total,
  page,
  perPage,
  onPageChange,
  onPerPageChange,
  unit,
}: {
  total: number;
  page: number;
  perPage: number;
  onPageChange: (next: number) => void;
  onPerPageChange: (next: number) => void;
  unit: string;
}) {
  const totalPages = Math.max(1, Math.ceil(total / perPage));
  const current = Math.min(page, totalPages);
  const start = (current - 1) * perPage;
  const end = Math.min(start + perPage, total);

  return (
    <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-black/10 pt-3 text-xs text-neutral-600">
      <span>
        Menampilkan {total === 0 ? 0 : start + 1}-{end} dari {total} {unit}
      </span>
      <div className="flex flex-wrap items-center gap-3">
        <label className="flex items-center gap-1.5">
          <span>Per halaman:</span>
          <select
            value={perPage}
            onChange={(e) => {
              onPerPageChange(Number(e.target.value));
              onPageChange(1);
            }}
            className="rounded-lg border border-black/15 bg-white px-2 py-1 text-xs font-medium text-neutral-900"
          >
            <option value={10}>10</option>
            <option value={20}>20</option>
            <option value={50}>50</option>
            <option value={100}>100</option>
          </select>
        </label>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            className="learn-icon-button"
            disabled={current <= 1}
            onClick={() => onPageChange(current - 1)}
            aria-label="Halaman sebelumnya"
          >
            <ArrowLeft size={16} aria-hidden="true" />
          </button>
          <span className="min-w-[3rem] text-center font-medium tabular-nums">
            {current} / {totalPages}
          </span>
          <button
            type="button"
            className="learn-icon-button"
            disabled={current >= totalPages}
            onClick={() => onPageChange(current + 1)}
            aria-label="Halaman berikutnya"
          >
            <ArrowRight size={16} aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}

function AdminContent({
  logout,
  user,
  initialTab = "modules",
  initialAccountOpen = false,
}: {
  logout: () => Promise<void>;
  user: LearningUser;
  initialTab?: "modules" | "media" | "users";
  initialAccountOpen?: boolean;
}) {
  const { data, error, loading, refresh } = useCatalog(true);
  const [tab] = useState<"modules" | "media" | "users">(initialTab);
  const [modulePage, setModulePage] = useState(1);
  const [modulePerPage, setModulePerPage] = useState(10);
  const [mediaPage, setMediaPage] = useState(1);
  const [mediaPerPage, setMediaPerPage] = useState(20);
  const [editor, setEditor] = useState<Editor | null>(null);
  const [dirty, setDirty] = useState(false);
  const [discard, setDiscard] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [canCancelUpload, setCanCancelUpload] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [notice, setNotice] = useState("");
  const [failure, setFailure] = useState("");
  const [confirmDelete, setConfirmDelete] = useState<{
    type: "module" | "media";
    id: string;
    title: string;
  } | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [mediaQuery, setMediaQuery] = useState("");
  const [accountOpen, setAccountOpen] = useState(initialAccountOpen);
  const uploadInput = useRef<HTMLInputElement>(null);
  const uploadAbort = useRef<XMLHttpRequest | null>(null);
  const media = data?.media || [];
  const selectableMedia = media.filter(
    (item) =>
      item.status === "ready" &&
      item.filename
        .toLocaleLowerCase()
        .includes(mediaQuery.toLocaleLowerCase()),
  );

  useEffect(() => {
    const beforeUnload = (event: BeforeUnloadEvent) => {
      if (dirty || uploading) event.preventDefault();
    };
    window.addEventListener("beforeunload", beforeUnload);
    return () => window.removeEventListener("beforeunload", beforeUnload);
  }, [dirty, uploading]);

  function change<K extends keyof Editor>(key: K, value: Editor[K]) {
    setEditor((current) => (current ? { ...current, [key]: value } : current));
    setDirty(true);
  }

  function closeEditor() {
    if (dirty) {
      setDiscard(true);
      return;
    }
    setEditor(null);
    setFailure("");
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editor) return;
    setSaving(true);
    setFailure("");
    setNotice("");
    try {
      await learningRequest("/api/learning", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(editor),
      });
      setEditor(null);
      setDirty(false);
      setNotice(
        editor.published
          ? "Modul diterbitkan untuk anggota keluarga."
          : "Draf modul tersimpan.",
      );
      await refresh();
    } catch (error) {
      setFailure((error as Error).message);
    } finally {
      setSaving(false);
    }
  }

  function putFile(url: string, file: File) {
    return new Promise<void>((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      uploadAbort.current = xhr;
      setCanCancelUpload(true);
      xhr.open("PUT", url);
      xhr.setRequestHeader("Content-Type", file.type);
      xhr.upload.onprogress = (event) => {
        if (event.lengthComputable)
          setUploadProgress(Math.round((event.loaded / event.total) * 100));
      };
      xhr.onload = () =>
        xhr.status >= 200 && xhr.status < 300
          ? resolve()
          : reject(
              new Error(
                "Unggahan belum berhasil. Periksa koneksi dan izin penyimpanan.",
              ),
            );
      xhr.onerror = () =>
        reject(new Error("Koneksi unggahan terputus. Coba lagi."));
      xhr.onabort = () => reject(new Error("Unggahan dibatalkan."));
      xhr.send(file);
    });
  }

  async function upload(file: File | undefined) {
    if (!file) return;
    setUploading(true);
    setUploadProgress(0);
    setFailure("");
    setNotice("");
    let reservation: string | undefined;
    try {
      const start = await learningRequest("/api/learning/uploads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          filename: file.name,
          mimeType:
            file.type ||
            (
              {
                mp3: "audio/mpeg",
                mp4: "video/mp4",
                m4a: "audio/mp4",
                wav: "audio/wav",
                pdf: "application/pdf",
                webm: "video/webm",
                ogg: "audio/ogg",
              } as Record<string, string>
            )[file.name.split(".").pop()?.toLowerCase() || ""],
          size: file.size,
        }),
      });
      reservation = start.id;
      // Some iOS file providers omit the MIME type. Send the same validated type in the PUT.
      const typed = file.type
        ? file
        : new File([file], file.name, {
            type: (
              {
                mp3: "audio/mpeg",
                mp4: "video/mp4",
                m4a: "audio/mp4",
                wav: "audio/wav",
                pdf: "application/pdf",
                webm: "video/webm",
                ogg: "audio/ogg",
              } as Record<string, string>
            )[file.name.split(".").pop()?.toLowerCase() || ""],
          });
      await putFile(start.uploadUrl, typed);
      await learningRequest(`/api/learning/uploads/${reservation}`, {
        method: "POST",
      });
      if (editor) {
        setEditor((current) =>
          current
            ? { ...current, mediaIds: [...current.mediaIds, start.id] }
            : current,
        );
        setDirty(true);
      }
      setNotice("File tersimpan. Pilih media ini di modul yang sesuai.");
    } catch (error) {
      setFailure((error as Error).message);
      if (reservation) {
        try {
          await learningRequest(`/api/learning/uploads/${reservation}`, {
            method: "DELETE",
          });
        } catch {
          setFailure(
            `${(error as Error).message} Unggahan belum lengkap masih tercatat; hapus dari pustaka media untuk melepaskan ruangnya.`,
          );
        }
      }
    } finally {
      setUploading(false);
      setCanCancelUpload(false);
      uploadAbort.current = null;
      if (uploadInput.current) uploadInput.current.value = "";
      await refresh();
    }
  }

  async function remove() {
    if (!confirmDelete) return;
    setDeleting(true);
    setFailure("");
    setNotice("");
    try {
      await learningRequest(
        confirmDelete.type === "module"
          ? `/api/learning/${confirmDelete.id}`
          : `/api/learning/uploads/${confirmDelete.id}`,
        { method: "DELETE" },
      );
      setNotice(
        confirmDelete.type === "module"
          ? "Modul dihapus. File media tetap ada di pustaka."
          : "Media dihapus dari penyimpanan.",
      );
      setConfirmDelete(null);
      await refresh();
    } catch (error) {
      setFailure((error as Error).message);
    } finally {
      setDeleting(false);
    }
  }

  const storage = data?.storage;
  const uploadButton = (
    <>
      <input
        ref={uploadInput}
        type="file"
        accept=".mp3,.m4a,.wav,.ogg,.mp4,.webm,.pdf"
        hidden
        aria-label="Pilih media belajar"
        onChange={(event) => upload(event.target.files?.[0])}
      />
      <button
        className="learn-button learn-button-secondary"
        type="button"
        disabled={uploading || storage?.mode === "unconfigured"}
        onClick={() => uploadInput.current?.click()}
      >
        <Upload size={17} aria-hidden="true" />
        Unggah media
      </button>
    </>
  );

  if (accountOpen)
    return (
      <LearningAccount user={user} onClose={() => setAccountOpen(false)} />
    );

  return (
    <>
      {data?.source === "local" && (
        <div className="learn-notice">
          Mode pengembangan: modul dan media tersimpan di komputer ini. Untuk
          penggunaan online, hubungkan database dan penyimpanan produksi.
        </div>
      )}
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
      {(failure || error) && (
        <div className="learn-notice" role="alert">
          {failure || error}
          {error && (
            <button onClick={() => refresh()} className="learn-text-link">
              Coba lagi
            </button>
          )}
        </div>
      )}
      {uploading && (
        <div className="learn-upload-progress" role="status">
          <span>Mengunggah {uploadProgress}%</span>
          <progress
            value={uploadProgress}
            max={100}
            aria-label="Progres unggahan"
          />
          <button
            className="learn-text-link"
            onClick={() => uploadAbort.current?.abort()}
            disabled={!canCancelUpload}
          >
            Batalkan
          </button>
        </div>
      )}
      {confirmDelete && (
        <div className="learn-confirm" role="alert">
          <strong>
            Hapus {confirmDelete.type === "module" ? "modul" : "media"} “
            {confirmDelete.title}”?
          </strong>
          <p>
            {confirmDelete.type === "module"
              ? "Modul akan hilang dari ruang belajar. Media dapat digunakan kembali."
              : "File akan dihapus permanen. Pastikan salinan aslinya masih ada."}
          </p>
          <div>
            <button
              className="learn-button"
              disabled={deleting}
              onClick={remove}
            >
              {deleting ? "Menghapus…" : "Ya, hapus"}
            </button>
            <button
              className="learn-text-link"
              onClick={() => setConfirmDelete(null)}
              disabled={deleting}
            >
              Batal
            </button>
          </div>
        </div>
      )}
      {editor ? (
        <section className="learn-editor">
          <button
            className="learn-back"
            onClick={closeEditor}
            disabled={saving || uploading}
          >
            <ArrowLeft size={17} aria-hidden="true" /> Kembali ke daftar modul
          </button>
          <div className="learn-section-heading">
            <div>
              <p className="learn-eyebrow">Susun satu langkah baru</p>
              <h1>
                {data?.modules.some((m) => m.id === editor.id)
                  ? "Edit pelajaran"
                  : "Pelajaran baru"}
              </h1>
            </div>
            <span className="learn-count">
              {editor.published ? "Akan diterbitkan" : "Draf"}
            </span>
          </div>
          {discard && (
            <div className="learn-confirm" role="alert">
              <strong>Perubahan belum disimpan.</strong>
              <div>
                <button
                  className="learn-button learn-button-secondary"
                  onClick={() => {
                    setEditor(null);
                    setDirty(false);
                    setDiscard(false);
                  }}
                >
                  Buang perubahan
                </button>
                <button
                  className="learn-text-link"
                  onClick={() => setDiscard(false)}
                >
                  Lanjut mengedit
                </button>
              </div>
            </div>
          )}
          <form className="learn-form" onSubmit={save}>
            <label>
              Judul pelajaran
              <input
                value={editor.title}
                onChange={(e) => change("title", e.target.value)}
                maxLength={180}
                required
              />
            </label>
            <label>
              Ringkasan singkat
              <textarea
                value={editor.summary}
                onChange={(e) => change("summary", e.target.value)}
                maxLength={500}
                rows={2}
              />
            </label>
            <div className="learn-form-grid">
              <label>
                Kategori
                <select
                  value={editor.category}
                  onChange={(e) =>
                    change("category", e.target.value as Editor["category"])
                  }
                >
                  {CATEGORIES.map((category) => (
                    <option key={category}>{category}</option>
                  ))}
                </select>
              </label>
              <label>
                Level
                <select
                  value={editor.level}
                  onChange={(e) =>
                    change("level", e.target.value as Editor["level"])
                  }
                >
                  {LEVELS.map((level) => (
                    <option key={level}>{level}</option>
                  ))}
                </select>
              </label>
              <label>
                Urutan
                <input
                  type="number"
                  min={0}
                  max={10000}
                  required
                  value={editor.order}
                  onChange={(e) => change("order", Number(e.target.value))}
                />
              </label>
              <label>
                Estimasi menit
                <input
                  type="number"
                  min={1}
                  max={600}
                  required
                  value={editor.durationMinutes}
                  onChange={(e) =>
                    change("durationMinutes", Number(e.target.value))
                  }
                />
              </label>
            </div>
            <label>
              Isi pelajaran
              <textarea
                className="learn-content-input"
                value={editor.content}
                onChange={(e) => change("content", e.target.value)}
                maxLength={100000}
                rows={12}
              />
              <small>
                Gunakan baris kosong untuk paragraf baru. Awali paragraf dengan
                # untuk judul bagian. Teks Jepang didukung; HTML ditampilkan
                sebagai teks.
              </small>
            </label>
            <fieldset className="learn-media-picker">
              <legend>Audio, video & modul bacaan</legend>
              <p className="learn-muted">
                Centang file yang ingin ditampilkan dalam pelajaran ini.
              </p>
              <details className="learn-selected-media">
                <summary>
                  {editor.mediaIds.length} file dipilih untuk pelajaran ini
                </summary>
                <ul>
                  {media
                    .filter((item) => editor.mediaIds.includes(item.id))
                    .map((item) => (
                      <li key={item.id}>{item.filename}</li>
                    ))}
                </ul>
              </details>
              {media.some((m) => m.status === "ready") && (
                <label className="learn-media-search">
                  Cari file media
                  <input
                    type="search"
                    value={mediaQuery}
                    onChange={(event) => setMediaQuery(event.target.value)}
                    placeholder="Contoh: audio-01 atau buku-teks"
                  />
                </label>
              )}
              <div
                className="learn-media-options"
                role="group"
                aria-label="File media yang tersedia"
              >
                {selectableMedia.map((item) => (
                  <label key={item.id} className="learn-check-row">
                    <input
                      type="checkbox"
                      checked={editor.mediaIds.includes(item.id)}
                      onChange={(e) =>
                        change(
                          "mediaIds",
                          e.target.checked
                            ? [...editor.mediaIds, item.id]
                            : editor.mediaIds.filter((id) => id !== item.id),
                        )
                      }
                    />
                    <MediaIcon type={item.mimeType} />
                    <span>
                      {item.filename}
                      <small>{formatBytes(item.size)}</small>
                    </span>
                  </label>
                ))}
                {!selectableMedia.length && (
                  <p className="learn-muted">
                    {mediaQuery
                      ? "Tidak ada file yang cocok. Coba nama file lain."
                      : "Belum ada media. Kamu juga bisa menerbitkan pelajaran berupa teks saja."}
                  </p>
                )}
              </div>
              {uploadButton}
              <small className="learn-upload-hint">
                MP3, M4A, WAV, OGG, MP4, WebM, PDF. Maksimal 512 MB per file.
              </small>
            </fieldset>
            <label className="learn-check-row learn-publish">
              <input
                type="checkbox"
                checked={editor.published}
                onChange={(e) => change("published", e.target.checked)}
              />
              <span>
                Terbitkan untuk keluarga
                <small>
                  Jika dimatikan, materi hanya terlihat oleh pengelola.
                </small>
              </span>
            </label>
            <div className="learn-editor-actions">
              <button
                className="learn-button"
                type="submit"
                disabled={saving || uploading}
              >
                <Check size={17} aria-hidden="true" />
                {saving
                  ? "Menyimpan…"
                  : editor.published
                    ? "Simpan & terbitkan"
                    : "Simpan draf"}
              </button>
              <button
                className="learn-text-link"
                type="button"
                onClick={closeEditor}
                disabled={saving || uploading}
              >
                Batal
              </button>
            </div>
          </form>
        </section>
      ) : (
        <>
          <section className="learn-admin-heading">
            <p className="learn-eyebrow">Di balik ruang belajar</p>
            <div>
              <h1>
                Materi untuk
                <br className="learn-mobile-break" /> langkah berikutnya.
              </h1>
              <div className="learn-admin-session-actions">
                {user.canChangePassword && (
                  <Link
                    href="/belajar/admin/akun-saya"
                    className="learn-text-link"
                  >
                    Akun saya
                  </Link>
                )}
                <button className="learn-text-link" onClick={logout}>
                  <LogOut size={16} aria-hidden="true" /> Keluar admin
                </button>
              </div>
            </div>
            <p>
              Tambahkan pelajaran, simpan sebagai draf, lalu terbitkan saat
              sudah siap.
            </p>
          </section>
          {storage && (
            <section className="learn-storage" aria-label="Penyimpanan materi">
              <div>
                <FolderOpen size={21} aria-hidden="true" />
                <div>
                  <strong>
                    {formatBytes(storage.used)} <span>/ 1 GB terpakai</span>
                  </strong>
                  <p>
                    {storage.reserved > 0
                      ? `${formatBytes(storage.reserved)} dipesan untuk unggahan belum selesai atau penghapusan.`
                      : "Untuk audio, video, dan modul bacaan."}
                  </p>
                </div>
              </div>
              <progress
                value={storage.used + storage.reserved}
                max={storage.quota}
                aria-label="Penyimpanan terpakai dan dipesan"
              />
              {storage.mode === "unconfigured" && (
                <p className="learn-notice">
                  Penyimpanan media belum dihubungkan. Modul teks tetap bisa
                  dikelola.
                </p>
              )}
            </section>
          )}
          <div className="learn-admin-toolbar">
            <nav
              className="learn-tabs"
              aria-label="Pengelolaan belajar"
            >
              <Link
                href="/belajar/admin/modul"
                aria-current={tab === "modules" ? "page" : undefined}
              >
                Modul
              </Link>
              <Link
                href="/belajar/admin/media"
                aria-current={tab === "media" ? "page" : undefined}
              >
                Media
              </Link>
              <Link
                href="/belajar/admin/akun-keluarga"
                aria-current={tab === "users" ? "page" : undefined}
              >
                Akun keluarga
              </Link>
            </nav>
            {tab === "modules" ? (
              <button
                className="learn-button"
                disabled={loading || !!error}
                onClick={() => {
                  setEditor(
                    blankLesson(
                      (data?.modules.reduce(
                        (n, m) => Math.max(n, m.order),
                        0,
                      ) || 0) + 1,
                    ),
                  );
                  setDirty(false);
                  setFailure("");
                }}
              >
                <Plus size={17} aria-hidden="true" />
                Tambah modul
              </button>
            ) : tab === "media" ? (
              uploadButton
            ) : null}
          </div>
          {tab === "users" ? (
            <LearningUsers />
          ) : loading ? (
            <CatalogSkeleton />
          ) : tab === "modules" ? (
            !data?.modules.length ? (
              <LearningEmpty title="Mulai dengan satu pelajaran.">
                <p>
                  Tambahkan judul, isi materi, dan media pendukung. Draf tidak
                  akan terlihat oleh anggota keluarga.
                </p>
              </LearningEmpty>
            ) : (
              <>
                <AdminPagination
                  total={data.modules.length}
                  page={modulePage}
                  perPage={modulePerPage}
                  onPageChange={setModulePage}
                  onPerPageChange={setModulePerPage}
                  unit="modul"
                />
                <ol className="learn-admin-modules">
                  {(() => {
                    const total = data.modules.length;
                    const maxPage = Math.max(1, Math.ceil(total / modulePerPage));
                    const safePage = Math.min(modulePage, maxPage);
                    const start = (safePage - 1) * modulePerPage;
                    return data.modules.slice(start, start + modulePerPage);
                  })().map((module) => (
                  <li key={module.id}>
                    <span className="learn-module-number">
                      {String(module.order).padStart(2, "0")}
                    </span>
                    <div className="learn-admin-module-copy">
                      <span className="learn-module-tags">
                        {module.category} · {module.level}{" "}
                        <span
                          className={
                            module.published
                              ? "learn-status published"
                              : "learn-status"
                          }
                        >
                          {module.published ? "Terbit" : "Draf"}
                        </span>
                      </span>
                      <h2>{module.title}</h2>
                      <p>
                        {module.media.length} file · {module.durationMinutes}{" "}
                        menit
                      </p>
                    </div>
                    <div className="learn-row-actions">
                      <button
                        className="learn-icon-button"
                        onClick={() => {
                          setEditor(module);
                          setDirty(false);
                          setFailure("");
                        }}
                        aria-label={`Edit ${module.title}`}
                      >
                        <Pencil size={18} aria-hidden="true" />
                      </button>
                      <button
                        className="learn-icon-button"
                        onClick={() =>
                          setConfirmDelete({
                            type: "module",
                            id: module.id,
                            title: module.title,
                          })
                        }
                        aria-label={`Hapus ${module.title}`}
                      >
                        <Trash2 size={18} aria-hidden="true" />
                      </button>
                    </div>
                  </li>
                  ))}
                </ol>
                <AdminPagination
                  total={data.modules.length}
                  page={modulePage}
                  perPage={modulePerPage}
                  onPageChange={setModulePage}
                  onPerPageChange={setModulePerPage}
                  unit="modul"
                />
              </>
            )
          ) : !media.length ? (
            <LearningEmpty title="Simpan bahan belajarmu di sini.">
              <p>
                Unggah audio, video, atau PDF. Setelah itu, pilih file di dalam
                modul yang sesuai.
              </p>
            </LearningEmpty>
          ) : (
            <>
              <AdminPagination
                total={media.length}
                page={mediaPage}
                perPage={mediaPerPage}
                onPageChange={setMediaPage}
                onPerPageChange={setMediaPerPage}
                unit="media"
              />
              <ul className="learn-media-list">
                {(() => {
                  const total = media.length;
                  const maxPage = Math.max(1, Math.ceil(total / mediaPerPage));
                  const safePage = Math.min(mediaPage, maxPage);
                  const start = (safePage - 1) * mediaPerPage;
                  return media.slice(start, start + mediaPerPage);
                })().map((item: PublicMedia) => (
                <li key={item.id}>
                  <span className="learn-media-icon">
                    <MediaIcon type={item.mimeType} />
                  </span>
                  <div>
                    <strong>{item.filename}</strong>
                    <span>
                      {formatBytes(item.size)} ·{" "}
                      {item.status === "ready"
                        ? `${data?.modules.filter((m) => m.mediaIds.includes(item.id)).length || 0} modul`
                        : item.status === "deleting"
                          ? "Penghapusan belum selesai, coba hapus lagi"
                          : "Unggahan belum selesai"}
                    </span>
                  </div>
                  {item.status === "ready" && (
                    <a
                      className="learn-icon-button"
                      href={item.url}
                      target="_blank"
                      rel="noreferrer"
                      aria-label={`Buka ${item.filename}`}
                    >
                      <ArrowRight size={18} aria-hidden="true" />
                    </a>
                  )}
                  <button
                    className="learn-icon-button"
                    disabled={uploading}
                    onClick={() =>
                      setConfirmDelete({
                        type: "media",
                        id: item.id,
                        title: item.filename,
                      })
                    }
                    aria-label={`Hapus ${item.filename}`}
                  >
                    <Trash2 size={18} aria-hidden="true" />
                  </button>
                </li>
                ))}
              </ul>
              <AdminPagination
                total={media.length}
                page={mediaPage}
                perPage={mediaPerPage}
                onPageChange={setMediaPage}
                onPerPageChange={setMediaPerPage}
                unit="media"
              />
            </>
          )}
        </>
      )}
    </>
  );
}

export default function LearningAdmin({
  initialTab = "modules",
  initialAccountOpen = false,
}: {
  initialTab?: "modules" | "media" | "users";
  initialAccountOpen?: boolean;
} = {}) {
  const [user, setUser] = useState<LearningUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [legacyError, setLegacyError] = useState("");
  useEffect(() => {
    let active = true;
    fetch("/api/learning/session", { cache: "no-store" })
      .then((r) => {
        if (!r.ok) throw new Error("Akses admin belum dapat diperiksa.");
        return r.json();
      })
      .then((data) => {
        if (active) setUser(data.user?.admin ? data.user : null);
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
  async function login(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    const form = new FormData(event.currentTarget);
    try {
      const data = await learningRequest("/api/learning/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          identifier: form.get("identifier"),
          password: form.get("password"),
        }),
      });
      if (!data.user?.admin)
        throw new Error("Akun ini tidak memiliki akses pengelola.");
      setUser(data.user);
    } catch (error) {
      setError((error as Error).message);
    } finally {
      setBusy(false);
    }
  }
  async function legacyLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setLegacyError("");
    const form = new FormData(event.currentTarget);
    try {
      await learningRequest("/api/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pin: form.get("pin") }),
      });
      const cleared = await fetch("/api/learning/session", { method: "DELETE" });
      if (!cleared.ok && cleared.status !== 503) throw new Error("Sesi sebelumnya belum dapat ditutup. Coba lagi.");
      setUser({
        id: "admin",
        name: "Pengelola",
        admin: true,
        canChangePassword: false,
      });
    } catch (error) {
      setLegacyError((error as Error).message);
    } finally {
      setBusy(false);
    }
  }
  async function logout() {
    try {
      if (user?.canChangePassword)
        await learningRequest("/api/learning/session", { method: "DELETE" });
      await learningRequest("/api/auth", { method: "DELETE" });
      setUser(null);
    } catch (error) {
      setError((error as Error).message);
    }
  }
  return (
    <div className="learn-app" lang="id">
      <div className="learn-container">
        <LearningHeader admin />
        <main id="learning-admin-content">
          {user?.admin ? (
            <AdminContent
              logout={logout}
              user={user}
              initialTab={initialTab}
              initialAccountOpen={initialAccountOpen}
            />
          ) : (
            <section className="learn-login-main">
              {loading ? (
                <p role="status">Memeriksa akses pengelola…</p>
              ) : (
                <div className="learn-login-panel">
                  <p className="learn-eyebrow">
                    <LockKeyhole size={14} aria-hidden="true" /> Khusus
                    pengelola
                  </p>
                  <h1>
                    Rawat ruang
                    <br />
                    belajarmu.
                  </h1>
                  <p className="learn-login-intro">
                    Masuk untuk mengelola materi dan akun keluarga.
                  </p>
                  <form className="learn-form" onSubmit={login}>
                    <label>
                      Username atau email
                      <input
                        type="text"
                        name="identifier"
                        autoComplete="username"
                        autoCapitalize="none"
                        defaultValue="admin"
                        required
                        maxLength={254}
                      />
                    </label>
                    <label>
                      Password
                      <input
                        name="password"
                        type="password"
                        autoComplete="current-password"
                        required
                        maxLength={128}
                      />
                    </label>
                    {error && (
                      <p className="learn-notice" role="alert">
                        {error}
                      </p>
                    )}
                    <button
                      className="learn-button"
                      disabled={busy}
                      type="submit"
                    >
                      {busy ? "Sedang masuk…" : "Masuk sebagai pengelola"}
                      <ArrowRight size={17} aria-hidden="true" />
                    </button>
                  </form>
                  <details className="learn-legacy-login">
                    <summary>Akses dengan PIN lama</summary>
                    <form className="learn-form" onSubmit={legacyLogin}>
                      <label>
                        PIN admin
                        <input
                          type="password"
                          name="pin"
                          autoComplete="current-password"
                          required
                          maxLength={32}
                        />
                      </label>
                      {legacyError && (
                        <p className="learn-notice" role="alert">
                          {legacyError}
                        </p>
                      )}
                      <button
                        className="learn-button learn-button-secondary"
                        type="submit"
                        disabled={busy}
                      >
                        Masuk dengan PIN
                      </button>
                    </form>
                  </details>
                </div>
              )}
            </section>
          )}
        </main>
        <LearningFooter />
      </div>
    </div>
  );
}
