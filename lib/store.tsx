"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { daysBetween, todayKey } from "./utils";

/**
 * Leitner-style review: each box waits longer before the word is due again (days).
 * A word only moves up when it is due, so reaching MASTERED_BOX takes at least a week.
 */
const BOX_DAYS = [0, 1, 2, 4, 8, 16, 32];
export const MASTERED_BOX = 4;

export interface WordStat {
  box: number;
  due: number; // epoch ms
  right: number;
  wrong: number;
  last: number;
}

/**
 * The learner has been asked about this word. Words that only appeared in a sentence or were
 * copied have a stat too (for review), but haven't been taught yet.
 */
export function isTaught(stat: WordStat | undefined): boolean {
  return !!stat && stat.right + stat.wrong > 0;
}

export interface Settings {
  showPinyin: boolean;
  toneColors: boolean;
  sound: boolean;
  rate: number;
  theme: "system" | "light" | "dark";
  dailyGoal: number;
  /** Teach new words before asking about them. Unset = decided by how the learner started. */
  teachFirst?: boolean;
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
  /** First lesson: "" = not decided yet, "done" = finished it, "skipped" = already knows some Chinese. */
  intro: "" | "done" | "skipped";
  /** Where the learner is in the first lesson; "" = at the start. */
  introStep: string;
  /** How many times each character has been written correctly (guide lines fade as this grows). */
  chars: Record<string, number>;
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
  intro: "",
  introStep: "",
  chars: {},
  settings: { showPinyin: true, toneColors: true, sound: true, rate: 0.85, theme: "system", dailyGoal: 50 },
};

const KEY = "learnii-zh-v1";

function load(): AppState {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return DEFAULT_STATE;
    const parsed = JSON.parse(raw) as Partial<AppState>;
    // Saved before the first lesson existed: anyone with progress has already started.
    if (parsed.intro === undefined) {
      const used = !!(parsed.xp || parsed.gamesPlayed || parsed.notebook?.length || Object.keys(parsed.words ?? {}).length);
      parsed.intro = used ? "skipped" : "";
    }
    return { ...DEFAULT_STATE, ...parsed, settings: { ...DEFAULT_STATE.settings, ...parsed.settings } };
  } catch {
    return DEFAULT_STATE;
  }
}

/** The next review starts at 4 a.m., so "tomorrow" means after a night's sleep, not 24 hours. */
function dueIn(days: number, now: number): number {
  if (days <= 0) return now;
  const d = new Date(now);
  d.setHours(4, 0, 0, 0);
  if (d.getTime() > now) d.setDate(d.getDate() - 1);
  d.setDate(d.getDate() + days);
  return d.getTime();
}

const NEW_WORD: WordStat = { box: 0, due: 0, right: 0, wrong: 0, last: 0 };

interface Store {
  ready: boolean;
  state: AppState;
  todayXp: number;
  /** Streak that is still alive today (0 if a day was missed). */
  streak: number;
  /** The learner had to recall this word. Only this can move a word up a box. */
  answer: (hanzi: string, correct: boolean) => void;
  /** The word was used without testing recall (copied, or part of a sentence). */
  practice: (hanzi: string, ok: boolean) => void;
  /** A character was written correctly. */
  wroteChar: (char: string) => void;
  /** `bestKey` separates records that can't be compared, e.g. 10 and 30 questions. */
  finishGame: (bestKey: string, xp: number, score: number) => void;
  finishIntro: (how: "done" | "skipped") => void;
  setIntroStep: (step: string) => void;
  /** Nothing has been done yet: show the first lesson. */
  isNew: boolean;
  teachFirst: boolean;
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
      const prev = s.words[hanzi] ?? NEW_WORD;
      let { box, due } = prev;
      if (!correct) {
        box = Math.max(0, prev.box - 2);
        due = dueIn(Math.min(1, BOX_DAYS[box]), now); // back tomorrow at the latest
      } else if (prev.due <= now) {
        box = Math.min(prev.box + 1, BOX_DAYS.length - 1);
        due = dueIn(BOX_DAYS[box], now);
      }
      const stat = { box, due, right: prev.right + (correct ? 1 : 0), wrong: prev.wrong + (correct ? 0 : 1), last: now };
      return { ...s, words: { ...s.words, [hanzi]: stat } };
    });
  }, []);

  const practice = useCallback((hanzi: string, ok: boolean) => {
    setState((s) => {
      const now = Date.now();
      const prev = s.words[hanzi];
      let stat: WordStat;
      if (ok) stat = prev ? { ...prev, last: now } : { ...NEW_WORD, box: 1, due: dueIn(1, now), last: now };
      else stat = { ...(prev ?? NEW_WORD), box: Math.max(0, (prev?.box ?? 0) - 1), due: now, last: now };
      return { ...s, words: { ...s.words, [hanzi]: stat } };
    });
  }, []);

  const wroteChar = useCallback((char: string) => {
    setState((s) => ({ ...s, chars: { ...s.chars, [char]: (s.chars[char] ?? 0) + 1 } }));
  }, []);

  const finishIntro = useCallback((how: "done" | "skipped") => setState((s) => ({ ...s, intro: how })), []);

  const setIntroStep = useCallback((introStep: string) => setState((s) => ({ ...s, introStep })), []);

  const finishGame = useCallback((bestKey: string, xp: number, score: number) => {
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
        best: { ...s.best, [bestKey]: Math.max(s.best[bestKey] ?? 0, score) },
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
      practice,
      wroteChar,
      finishGame,
      finishIntro,
      setIntroStep,
      isNew: ready && state.intro === "" && state.xp === 0 && state.gamesPlayed === 0,
      teachFirst: state.settings.teachFirst ?? state.intro !== "skipped",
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
  }, [state, ready, answer, practice, wroteChar, finishGame, finishIntro, setIntroStep, toggleNotebook, addRecent, clearRecent, updateSettings, resetAll]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore(): Store {
  const v = useContext(Ctx);
  if (!v) throw new Error("useStore must be used inside StoreProvider");
  return v;
}
