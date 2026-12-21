"use client";

import { useSyncExternalStore } from "react";

type Progress = { completed: string[]; lastLesson: string | null };
const EMPTY: Progress = { completed: [], lastLesson: null };

export function parseProgress(value: string | null): Progress {
  if (!value) return EMPTY;
  try {
    const data = JSON.parse(value);
    if (
      !data ||
      !Array.isArray(data.completed) ||
      data.completed.length > 10000 ||
      !data.completed.every(
        (id: unknown) =>
          typeof id === "string" && /^[a-zA-Z0-9_-]{1,80}$/.test(id),
      )
    )
      return EMPTY;
    return {
      completed: [...new Set(data.completed)] as string[],
      lastLesson: typeof data.lastLesson === "string" ? data.lastLesson : null,
    };
  } catch {
    return EMPTY;
  }
}

function subscribe(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener("learning-progress", callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener("learning-progress", callback);
  };
}

export function useLearningProgress(userId: string) {
  const key = `wortelemes-learning-progress-v1:${userId}`;
  const raw = useSyncExternalStore(
    subscribe,
    () => {
      try {
        return window.localStorage.getItem(key);
      } catch {
        return null;
      }
    },
    () => null,
  );
  const progress = parseProgress(raw);
  function save(next: Progress) {
    try {
      localStorage.setItem(key, JSON.stringify(next));
      window.dispatchEvent(new Event("learning-progress"));
    } catch {
      throw new Error(
        "Progres tidak dapat disimpan. Izinkan penyimpanan browser di perangkat ini.",
      );
    }
  }
  return { progress, save };
}
