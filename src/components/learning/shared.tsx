"use client";

import {
  BookOpen,
  ArrowUpRight,
  ArrowLeft,
  UserRound,
  ChevronDown,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useState, useCallback } from "react";
import type { CatalogResponse } from "@/lib/learning/types";

export function LearningHeader({
  admin = false,
  userLabel,
  onLogout,
  canManage = true,
  onAccount,
}: {
  admin?: boolean;
  userLabel?: string;
  onLogout?: () => Promise<void>;
  canManage?: boolean;
  onAccount?: () => void;
}) {
  return (
    <header className="learn-header">
      <Link
        href="/belajar"
        className="learn-brand"
        aria-label="Wortelemes Belajar, beranda"
      >
        <span className="learn-brand-symbol" lang="ja">
          あ
        </span>
        <span>
          wortelemes<span className="learn-brand-sub">ruang belajar</span>
        </span>
      </Link>
      <nav aria-label="Navigasi utama">
        {onLogout ? (
          <details className="learn-user-menu">
            <summary>
              <UserRound size={17} aria-hidden="true" />
              <span>Akun</span>
              <ChevronDown size={14} aria-hidden="true" />
            </summary>
            <div className="learn-user-menu-items">
              <span>{userLabel}</span>
              {onAccount && (
                <button
                  className="learn-text-link"
                  onClick={(event) => {
                    onAccount();
                    event.currentTarget
                      .closest("details")
                      ?.removeAttribute("open");
                  }}
                >
                  Akun saya
                </button>
              )}
              {canManage && (
                <Link className="learn-text-link" href="/belajar/admin">
                  Kelola materi <ArrowUpRight size={15} aria-hidden="true" />
                </Link>
              )}
              <button
                className="learn-text-link"
                onClick={(event) => {
                  event.currentTarget
                    .closest("details")
                    ?.removeAttribute("open");
                  void onLogout();
                }}
              >
                Keluar
              </button>
            </div>
          </details>
        ) : admin ? (
          <Link href="/belajar" className="learn-text-link">
            <ArrowLeft size={16} aria-hidden="true" /> Halaman belajar
          </Link>
        ) : canManage ? (
          <Link href="/belajar/admin" className="learn-text-link">
            Kelola materi <ArrowUpRight size={16} aria-hidden="true" />
          </Link>
        ) : null}
      </nav>
    </header>
  );
}

export function LearningFooter() {
  return (
    <footer className="learn-footer">
      <span>
        Wortelemes <span aria-hidden="true">/</span> Belajar Jepang
      </span>
      <span>Satu pelajaran, selangkah lebih dekat.</span>
    </footer>
  );
}

export function useCatalog(admin = false) {
  const [data, setData] = useState<CatalogResponse | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const fetchCatalog = useCallback(
    async (signal?: AbortSignal) => {
      const response = await fetch(`/api/learning${admin ? "?admin=1" : ""}`, {
        cache: "no-store",
        signal,
      });
      const result = await response.json();
      if (!response.ok) {
        if (response.status === 401 && !admin)
          window.dispatchEvent(new Event("learning-session-expired"));
        throw new Error(result.error || "Materi belum dapat dimuat.");
      }
      return result as CatalogResponse;
    },
    [admin],
  );
  const refresh = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setData(await fetchCatalog());
    } catch (error) {
      setError(
        error instanceof Error ? error.message : "Materi belum dapat dimuat.",
      );
    } finally {
      setLoading(false);
    }
  }, [fetchCatalog]);
  useEffect(() => {
    const controller = new AbortController();
    fetchCatalog(controller.signal)
      .then((result) => {
        if (!controller.signal.aborted) setData(result);
      })
      .catch((error) => {
        if (!controller.signal.aborted)
          setError(
            error instanceof Error
              ? error.message
              : "Materi belum dapat dimuat.",
          );
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [fetchCatalog]);
  return { data, error, loading, refresh };
}

export function CatalogSkeleton() {
  return (
    <div className="learn-skeleton" role="status" aria-label="Memuat materi">
      <div />
      <div />
      <div />
    </div>
  );
}

export function LearningEmpty({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="learn-empty">
      <span className="learn-empty-icon">
        <BookOpen size={25} strokeWidth={1.5} aria-hidden="true" />
      </span>
      <h3>{title}</h3>
      <div>{children}</div>
    </div>
  );
}

export function formatBytes(bytes: number) {
  if (bytes >= 1024 ** 3)
    return `${(bytes / 1024 ** 3).toLocaleString("id-ID", { maximumFractionDigits: 2 })} GB`;
  return `${(bytes / 1024 ** 2).toLocaleString("id-ID", { maximumFractionDigits: 1 })} MB`;
}

export async function learningRequest(url: string, options: RequestInit) {
  const response = await fetch(url, options);
  const body = await response.json().catch(() => ({}));
  if (!response.ok)
    throw new Error(body.error || "Permintaan belum berhasil. Coba lagi.");
  return body;
}
