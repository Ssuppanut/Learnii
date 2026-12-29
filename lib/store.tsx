"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { BOX_DAYS, DEFAULT_STATE, MASTERED_BOX, cleanState, dayStreak, isTaught, type AppState, type Settings, type WordStat } from "./state";
import { daysBetween, todayKey } from "./utils";

export { MASTERED_BOX, isTaught };
export type { AppState, Settings, WordStat };

const KEY = "learnii-zh-v1";

type Change = (s: AppState) => AppState;

/** What is saved right now; null when the browser blocks storage. */
function readRaw(): string | null {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
}

function writeRaw(json: string): boolean {
  try {
    localStorage.setItem(KEY, json);
    return true;
  } catch {
    return false; // full or blocked
  }
}

/** The review day `now` belongs to starts at 4 a.m. */
function dayStart(now: number): Date {
  const d = new Date(now);
  d.setHours(4, 0, 0, 0);
  if (d.getTime() > now) d.setDate(d.getDate() - 1);
  return d;
}

/** The next review starts at 4 a.m., so "tomorrow" means after a night's sleep, not 24 hours. */
function dueIn(days: number, now: number): number {
  if (days <= 0) return now;
  const d = dayStart(now);
  d.setDate(d.getDate() + days);
  return d.getTime();
}

/** Nights until a word is due: 0 = today, 1 = tomorrow. */
export function daysUntil(due: number, now = Date.now()): number {
  return due <= now ? 0 : Math.max(1, Math.round((due - dayStart(now).getTime()) / 86400000));
}

const NEW_WORD: WordStat = { box: 0, due: 0, right: 0, wrong: 0, last: 0 };

interface Store {
  ready: boolean;
  /** The last change is only in memory: storage is full or blocked. */
  saveFailed: boolean;
  state: AppState;
  todayXp: number;
  /** Today's date; changes at midnight even when the app stays open. */
  today: string;
  /** Days practised in a row, with days off allowed (see dayStreak). */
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
  /** A lesson was finished for the first time. */
  finishLesson: () => void;
  finishSound: (id: string, right: number) => void;
  /** Replace all progress with a checked backup, or with what was there before one. False = not saved, nothing changed. */
  restore: (next: AppState) => boolean;
  noteBackup: (patch: Partial<Pick<AppState, "lastBackup" | "backupAskedAt">>) => void;
  /** Nothing has been done yet: show the first lesson. */
  isNew: boolean;
  teachFirst: boolean;
  toggleNotebook: (hanzi: string) => void;
  inNotebook: (hanzi: string) => boolean;
  addRecent: (hanzi: string) => void;
  clearRecent: () => void;
  updateSettings: (patch: Partial<Settings>) => void;
  resetAll: () => boolean;
  isDue: (hanzi: string) => boolean;
}

const Ctx = createContext<Store | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AppState>(DEFAULT_STATE);
  const [ready, setReady] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);
  const [hour, setHour] = useState("");

  // The app can be open in several tabs, so what is saved is the truth and this tab only holds a
  // copy: every change is made to the saved progress as it is at that moment, never to an old copy.
  const copy = useRef<{ raw: string | null | undefined; state: AppState; unsaved: Change[] }>({ raw: undefined, state: DEFAULT_STATE, unsaved: [] });

  /** Bring the copy up to date. Changes that couldn't be saved are made again on top. */
  const refresh = useCallback(() => {
    const c = copy.current;
    const raw = readRaw();
    if (raw === c.raw) return c;
    let saved = DEFAULT_STATE;
    if (raw !== null) {
      try {
        saved = cleanState(JSON.parse(raw));
      } catch {
        // Unreadable: keep what this tab still has instead of starting from nothing.
        c.raw = raw;
        return c;
      }
    }
    c.raw = raw;
    c.state = c.unsaved.reduce((s, f) => f(s), saved);
    return c;
  }, []);

  /** Save the copy. Only called when there is something new, so tabs can't keep waking each other. */
  const save = useCallback(() => {
    const c = copy.current;
    const json = JSON.stringify(c.state);
    const ok = writeRaw(json);
    if (ok) {
      c.raw = json;
      c.unsaved = [];
    }
    setSaveFailed(!ok);
    return ok;
  }, []);

  /** `f` may run again later (see refresh), so it must not read the clock. */
  const change = useCallback(
    (f: Change) => {
      const c = refresh();
      c.state = f(c.state);
      c.unsaved.push(f);
      save();
      setState(c.state);
    },
    [refresh, save]
  );

  /** Replace everything, or change nothing at all when it can't be saved. */
  const replace = useCallback(
    (f: Change): boolean => {
      const c = refresh();
      const next = f(c.state);
      const json = JSON.stringify(next);
      if (!writeRaw(json)) return false;
      copy.current = { raw: json, state: next, unsaved: [] };
      setSaveFailed(false);
      setState(next);
      return true;
    },
    [refresh]
  );

  // First load, and every way of learning that another tab changed something. Phones pause tabs in
  // the background and may drop the storage event, so look again whenever this tab comes back.
  useEffect(() => {
    const sync = () => {
      const c = refresh();
      if (c.unsaved.length) save();
      setState(c.state);
    };
    const onStorage = (e: StorageEvent) => {
      if (e.key === KEY || e.key === null) sync();
    };
    const onVisible = () => {
      if (document.visibilityState === "visible") sync();
    };
    sync();
    setReady(true);
    window.addEventListener("storage", onStorage);
    window.addEventListener("pageshow", sync);
    window.addEventListener("focus", sync);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.removeEventListener("storage", onStorage);
      window.removeEventListener("pageshow", sync);
      window.removeEventListener("focus", sync);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [refresh, save]);

  // An app left open overnight: show the new day, and the words that became due.
  useEffect(() => {
    const check = () => setHour(`${todayKey()} ${new Date().getHours()}`);
    check();
    const timer = setInterval(check, 30000);
    document.addEventListener("visibilitychange", check);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", check);
    };
  }, []);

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
    const now = Date.now();
    change((s) => {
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
  }, [change]);

  const practice = useCallback((hanzi: string, ok: boolean) => {
    const now = Date.now();
    change((s) => {
      const prev = s.words[hanzi];
      let stat: WordStat;
      if (ok) stat = prev ? { ...prev, last: now } : { ...NEW_WORD, box: 1, due: dueIn(1, now), last: now };
      else stat = { ...(prev ?? NEW_WORD), box: Math.max(0, (prev?.box ?? 0) - 1), due: now, last: now };
      return { ...s, words: { ...s.words, [hanzi]: stat } };
    });
  }, [change]);

  const wroteChar = useCallback((char: string) => {
    change((s) => ({ ...s, chars: { ...s.chars, [char]: (s.chars[char] ?? 0) + 1 } }));
  }, [change]);

  const finishIntro = useCallback((how: "done" | "skipped") => change((s) => ({ ...s, intro: how })), [change]);

  const setIntroStep = useCallback((introStep: string) => change((s) => ({ ...s, introStep })), [change]);

  const finishGame = useCallback((bestKey: string, xp: number, score: number) => {
    const today = todayKey();
    change((s) => {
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
  }, [change]);

  const finishLesson = useCallback(() => {
    const today = todayKey();
    change((s) => {
      return { ...s, dayLessons: { ...s.dayLessons, [today]: (s.dayLessons[today] ?? 0) + 1 } };
    });
  }, [change]);

  const finishSound = useCallback((id: string, right: number) => {
    change((s) => ({ ...s, sounds: { ...s.sounds, [id]: Math.max(s.sounds[id] ?? 0, right) } }));
  }, [change]);

  const restore = useCallback((next: AppState) => replace(() => next), [replace]);

  const noteBackup = useCallback((patch: Partial<Pick<AppState, "lastBackup" | "backupAskedAt">>) => change((s) => ({ ...s, ...patch })), [change]);

  const toggleNotebook = useCallback((hanzi: string) => {
    change((s) => ({
      ...s,
      notebook: s.notebook.includes(hanzi) ? s.notebook.filter((h) => h !== hanzi) : [hanzi, ...s.notebook],
    }));
  }, [change]);

  const addRecent = useCallback((hanzi: string) => {
    change((s) => ({ ...s, recent: [hanzi, ...s.recent.filter((h) => h !== hanzi)].slice(0, 20) }));
  }, [change]);

  const clearRecent = useCallback(() => change((s) => ({ ...s, recent: [] })), [change]);

  const updateSettings = useCallback((patch: Partial<Settings>) => {
    change((s) => ({ ...s, settings: { ...s.settings, ...patch } }));
  }, [change]);

  const resetAll = useCallback(() => replace((s) => ({ ...DEFAULT_STATE, settings: s.settings })), [replace]);

  const value = useMemo<Store>(() => {
    const today = todayKey();
    return {
      ready,
      saveFailed,
      state,
      todayXp: state.dayXp[today] ?? 0,
      today,
      streak: dayStreak(state.dayXp, today),
      answer,
      practice,
      wroteChar,
      finishGame,
      finishIntro,
      setIntroStep,
      finishLesson,
      finishSound,
      restore,
      noteBackup,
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
    // `hour` is not read, but today and isDue change with it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state, ready, saveFailed, hour, answer, practice, wroteChar, finishGame, finishIntro, setIntroStep, finishLesson, finishSound, restore, noteBackup, toggleNotebook, addRecent, clearRecent, updateSettings, resetAll]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore(): Store {
  const v = useContext(Ctx);
  if (!v) throw new Error("useStore must be used inside StoreProvider");
  return v;
}
