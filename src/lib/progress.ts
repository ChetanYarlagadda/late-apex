"use client";

import { useSyncExternalStore } from "react";

/**
 * Progress lives in localStorage (this is a single-driver app for now).
 * It is exposed through useSyncExternalStore so every component that shows
 * progress re-renders when any other component updates it — without a
 * context provider or a state library.
 */

export type Progress = {
  completed: Record<string, string>; // lessonId -> ISO timestamp
  quiz: Record<string, { score: number; total: number }>;
};

const KEY = "late-apex.progress.v1";
const EMPTY: Progress = { completed: {}, quiz: {} };

let cache: Progress | null = null;
const listeners = new Set<() => void>();

function read(): Progress {
  if (cache) return cache;
  try {
    const raw = localStorage.getItem(KEY);
    cache = raw ? { ...EMPTY, ...(JSON.parse(raw) as Progress) } : EMPTY;
  } catch {
    cache = EMPTY;
  }
  return cache;
}

function write(next: Progress) {
  cache = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    /* private mode etc. — keep in-memory state */
  }
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY) {
      cache = null;
      listener();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

export function useProgress(): Progress {
  // Server snapshot is EMPTY so SSR and the first client render agree.
  return useSyncExternalStore(subscribe, read, () => EMPTY);
}

export const progressActions = {
  markComplete(lessonId: string) {
    const p = read();
    if (p.completed[lessonId]) return;
    write({ ...p, completed: { ...p.completed, [lessonId]: new Date().toISOString() } });
  },
  unmark(lessonId: string) {
    const p = read();
    const completed = { ...p.completed };
    delete completed[lessonId];
    write({ ...p, completed });
  },
  recordQuiz(lessonId: string, score: number, total: number) {
    const p = read();
    write({ ...p, quiz: { ...p.quiz, [lessonId]: { score, total } } });
  },
  reset() {
    write(EMPTY);
  },
};
