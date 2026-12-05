"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { daysBetween, todayKey } from "./utils";

/** Leitner-style review: each box waits longer before the word is due again (days). */
const BOX_DAYS = [0, 1, 2, 4, 8, 16, 32];
export const MASTERED_BOX = 4;

export interface WordStat {
  box: number;
  due: number; // epoch ms
  right: number;
  wrong: number;
  last: number;
}

export interface Settings {
  showPinyin: boolean;
  toneColors: boolean;
  sound: boolean;
  rate: number;
  theme: "system" | "light" | "dark";
  dailyGoal: number;
}

export interface AppState {
  xp: number;
  dayXp: Record<string, number>;
  streak: { count: number; last: string };
  best: Record<string, number>;
  gamesPlayed: number;
  words: Record<string, WordStat>;
  notebook: string[];
  recent: string[];
  settings: Settings;
}

const DEFAULT_STATE: AppState = {
  xp: 0,
  dayXp: {},
  streak: { count: 0, last: "" },
  best: {},
  gamesPlayed: 0,
  words: {},
  notebook: [],
  recent: [],
  settings: { showPinyin: true, toneColors: true, sound: true, rate: 0.85, theme: "system", dailyGoal: 50 },
};

const KEY = "learnii-zh-v1";

function load(): AppState {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return DEFAULT_STATE;
    const parsed = JSON.parse(raw) as Partial<AppState>;
    return { ...DEFAULT_STATE, ...parsed, settings: { ...DEFAULT_STATE.settings, ...parsed.settings } };
  } catch {
    return DEFAULT_STATE;
  }
}

interface Store {
  ready: boolean;
  state: AppState;
  todayXp: number;
  /** Streak that is still alive today (0 if a day was missed). */
  streak: number;
  answer: (hanzi: string, correct: boolean) => void;
  finishGame: (gameId: string, xp: number, score: number) => void;
  toggleNotebook: (hanzi: string) => void;
  inNotebook: (hanzi: string) => boolean;
  addRecent: (hanzi: string) => void;
  clearRecent: () => void;
  updateSettings: (patch: Partial<Settings>) => void;
  resetAll: () => void;
  isDue: (hanzi: string) => boolean;
}

const Ctx = createContext<Store | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AppState>(DEFAULT_STATE);
  const [ready, setReady] = useState(false);
  const first = useRef(true);

  useEffect(() => {
    setState(load());
    setReady(true);
  }, []);

  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    if (!ready) return;
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
    } catch {
      /* storage full or blocked — progress just won't persist */
    }
  }, [state, ready]);

  // Theme
  useEffect(() => {
    if (!ready) return;
    const root = document.documentElement;
    const apply = () => {
      const dark =
        state.settings.theme === "dark" ||
        (state.settings.theme === "system" && window.matchMedia("(prefers-color-scheme: dark)").matches);
      root.classList.toggle("dark", dark);
    };
    apply();
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    mq.addEventListener("change", apply);
    return () => mq.removeEventListener("change", apply);
  }, [state.settings.theme, ready]);

  const answer = useCallback((hanzi: string, correct: boolean) => {
    setState((s) => {
      const now = Date.now();
      const prev = s.words[hanzi] ?? { box: 0, due: now, right: 0, wrong: 0, last: 0 };
      const box = correct ? Math.min(prev.box + 1, BOX_DAYS.length - 1) : Math.max(0, prev.box - 2);
      const due = now + BOX_DAYS[box] * 86400000;
      return {
        ...s,
        words: {
          ...s.words,
          [hanzi]: { box, due, right: prev.right + (correct ? 1 : 0), wrong: prev.wrong + (correct ? 0 : 1), last: now },
        },
      };
    });
  }, []);

  const finishGame = useCallback((gameId: string, xp: number, score: number) => {
    setState((s) => {
      const today = todayKey();
      let count = s.streak.count;
      if (s.streak.last !== today) {
        count = s.streak.last && daysBetween(s.streak.last, today) === 1 ? count + 1 : 1;
      }
      return {
        ...s,
        xp: s.xp + xp,
        dayXp: { ...s.dayXp, [today]: (s.dayXp[today] ?? 0) + xp },
        streak: { count, last: today },
        best: { ...s.best, [gameId]: Math.max(s.best[gameId] ?? 0, score) },
        gamesPlayed: s.gamesPlayed + 1,
      };
    });
  }, []);

  const toggleNotebook = useCallback((hanzi: string) => {
    setState((s) => ({
      ...s,
      notebook: s.notebook.includes(hanzi) ? s.notebook.filter((h) => h !== hanzi) : [hanzi, ...s.notebook],
    }));
  }, []);

  const addRecent = useCallback((hanzi: string) => {
    setState((s) => ({ ...s, recent: [hanzi, ...s.recent.filter((h) => h !== hanzi)].slice(0, 20) }));
  }, []);

  const clearRecent = useCallback(() => setState((s) => ({ ...s, recent: [] })), []);

  const updateSettings = useCallback((patch: Partial<Settings>) => {
    setState((s) => ({ ...s, settings: { ...s.settings, ...patch } }));
  }, []);

  const resetAll = useCallback(() => setState((s) => ({ ...DEFAULT_STATE, settings: s.settings })), []);

  const value = useMemo<Store>(() => {
    const today = todayKey();
    const alive = state.streak.last && daysBetween(state.streak.last, today) <= 1 ? state.streak.count : 0;
    return {
      ready,
      state,
      todayXp: state.dayXp[today] ?? 0,
      streak: alive,
      answer,
      finishGame,
      toggleNotebook,
      inNotebook: (h) => state.notebook.includes(h),
      addRecent,
      clearRecent,
      updateSettings,
      resetAll,
      isDue: (h) => {
        const w = state.words[h];
        return !!w && w.due <= Date.now();
      },
    };
  }, [state, ready, answer, finishGame, toggleNotebook, addRecent, clearRecent, updateSettings, resetAll]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore(): Store {
  const v = useContext(Ctx);
  if (!v) throw new Error("useStore must be used inside StoreProvider");
  return v;
}
