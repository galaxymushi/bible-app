import { useCallback, useEffect, useState } from "react";

export type HighlightColor = "yellow" | "sage";

export type Prayer = {
  id: string;
  text: string;
  prompt: string;
  at: number;
  answered: boolean;
};

export type Highlight = { color: HighlightColor; at: number };

export type Bookmark = {
  book: string;
  bookName: string;
  chapter: number;
  verse: number;
  text: string;
  at: number;
};

/** "studio" = Gemini speaks; "device" = the phone's own speech engine. */
export type VoiceEngine = "studio" | "device";
export type VoiceTone = "warm" | "deep" | "calm" | "bright";

export type BibleLang = "en" | "sw";

export type Settings = {
  fontSize: number;
  speed: number;
  voiceURI: string | null;
  voiceEngine: VoiceEngine;
  voiceTone: VoiceTone;
  autoAdvance: boolean;
  haptics: boolean;
  reminder: boolean;
  seenWelcome: boolean;
  language: BibleLang;
  focusMode: boolean;
};

export type Store = {
  settings: Settings;
  prayers: Prayer[];
  highlights: Record<string, Highlight>;
  bookmarks: Bookmark[];
  progress: { book: string; bookName: string; chapter: number; verse: number } | null;
  streak: { count: number; last: string };
  focusCompleted: string;
};

const KEY = "bible.store.v2";

export const defaultStore: Store = {
  settings: {
    fontSize: 19,
    speed: 1,
    voiceURI: null,
    voiceEngine: "studio",
    voiceTone: "warm",
    autoAdvance: true,
    haptics: true,
    reminder: false,
    seenWelcome: false,
    language: "en",
    focusMode: false,
  },
  prayers: [],
  highlights: {},
  bookmarks: [],
  progress: null,
  streak: { count: 0, last: "" },
  focusCompleted: "",
};

export const verseKey = (book: string, chapter: number, verse: number) =>
  `${book}:${chapter}:${verse}`;

export const dayKey = (date = new Date()) => {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
};

const daysBetween = (a: string, b: string) => {
  const toDate = (s: string) => {
    const [y, m, d] = s.split("-").map(Number);
    return Date.UTC(y, m - 1, d);
  };
  return Math.round((toDate(b) - toDate(a)) / 86_400_000);
};

function load(): Store {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return defaultStore;
    const parsed = JSON.parse(raw) as Partial<Store>;
    return {
      ...defaultStore,
      ...parsed,
      settings: { ...defaultStore.settings, ...(parsed.settings ?? {}) },
      streak: { ...defaultStore.streak, ...(parsed.streak ?? {}) },
      prayers: parsed.prayers ?? [],
      bookmarks: parsed.bookmarks ?? [],
      highlights: parsed.highlights ?? {},
      focusCompleted: parsed.focusCompleted ?? "",
    };
  } catch {
    return defaultStore;
  }
}

/** Bumps the streak once per day, the first time the app is opened that day. */
export function touchStreak(store: Store): Store {
  const today = dayKey();
  if (store.streak.last === today) return store;
  const gap = store.streak.last ? daysBetween(store.streak.last, today) : 99;
  const count = gap === 1 ? store.streak.count + 1 : 1;
  return { ...store, streak: { count, last: today } };
}

export function useStore() {
  const [store, setStore] = useState<Store>(load);

  useEffect(() => {
    setStore((s) => touchStreak(s));
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(store));
    } catch {
      /* storage full or blocked — the app still works for this session */
    }
  }, [store]);

  const update = useCallback(
    (fn: (s: Store) => Store) => setStore((s) => fn(s)),
    [],
  );

  return { store, setStore, update };
}

export const uid = () =>
  `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
