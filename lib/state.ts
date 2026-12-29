// The shape of the saved progress, and the check every copy goes through before it is used
// (this device's storage and backup files). No React here, so scripts can test it.
import { todayKey } from "./utils";
import { WORD_MAP } from "./words";

/**
 * Leitner-style review: each box waits longer before the word is due again (days).
 * A word only moves up when it is due, so reaching MASTERED_BOX takes at least a week.
 */
export const BOX_DAYS = [0, 1, 2, 4, 8, 16, 32];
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
  /** One entry for every day with a finished round or lesson, even when it gave 0 XP. */
  dayXp: Record<string, number>;
  /** Lessons finished for the first time, per day. */
  dayLessons: Record<string, number>;
  /** No longer shown (see dayStreak); kept so older versions can still read a backup. */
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
  /** Pinyin lessons finished: best number of right answers. */
  sounds: Record<string, number>;
  /** Day of the last backup file, and the last day the home page's reminder was closed. */
  lastBackup: string;
  backupAskedAt: string;
  settings: Settings;
}

export const DEFAULT_STATE: AppState = {
  xp: 0,
  dayXp: {},
  dayLessons: {},
  streak: { count: 0, last: "" },
  best: {},
  gamesPlayed: 0,
  words: {},
  notebook: [],
  recent: [],
  intro: "",
  introStep: "",
  chars: {},
  sounds: {},
  lastBackup: "",
  backupAskedAt: "",
  settings: { showPinyin: true, toneColors: true, sound: true, rate: 0.85, theme: "system", dailyGoal: 50 },
};

export const isObject = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);

const MAX_COUNT = 1e7;
const DAY_MS = 86400000;

/** A whole number in range, or null when the value can't be used at all. */
function int(v: unknown, max = MAX_COUNT): number | null {
  return typeof v === "number" && Number.isFinite(v) ? Math.min(max, Math.max(0, Math.round(v))) : null;
}

function day(v: unknown): string {
  if (typeof v !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return "";
  const d = new Date(v + "T00:00:00");
  return !Number.isNaN(d.getTime()) && todayKey(d) === v ? v : "";
}

/** Keep only entries with a valid key and a usable count. */
function counts(v: unknown, validKey: (k: string) => boolean): Record<string, number> {
  const out: Record<string, number> = {};
  if (!isObject(v)) return out;
  for (const [k, x] of Object.entries(v)) {
    const n = int(x);
    if (n !== null && validKey(k)) out[k] = n;
  }
  return out;
}

const wordList = (v: unknown): string[] => (Array.isArray(v) ? Array.from(new Set(v.filter((h): h is string => typeof h === "string" && WORD_MAP.has(h)))) : []);

const isDay = (k: string) => day(k) !== "";

/**
 * Turns anything into a usable state: every field is checked, and one that is missing or has the
 * wrong type gets its default. Never throws.
 */
export function cleanState(raw: unknown, now = Date.now()): AppState {
  const r = isObject(raw) ? raw : {};
  const words: AppState["words"] = {};
  if (isObject(r.words)) {
    for (const [h, s] of Object.entries(r.words)) {
      if (!WORD_MAP.has(h) || !isObject(s)) continue;
      const [box, right, wrong, last] = [int(s.box, BOX_DAYS.length - 1), int(s.right), int(s.wrong), int(s.last, now)];
      // Nothing waits longer than the last box, so a word can't be lost in the far future.
      const due = int(s.due, now + (BOX_DAYS[BOX_DAYS.length - 1] + 1) * DAY_MS);
      if (box === null || right === null || wrong === null || due === null) continue;
      words[h] = { box, due, right, wrong, last: last ?? 0 };
    }
  }
  const xp = int(r.xp) ?? 0;
  const gamesPlayed = int(r.gamesPlayed) ?? 0;
  const notebook = wordList(r.notebook);
  const known = r.intro === "" || r.intro === "done" || r.intro === "skipped" ? r.intro : null;
  // Saved before the first lesson existed: anyone with progress has already started.
  const used = xp > 0 || gamesPlayed > 0 || notebook.length > 0 || Object.keys(words).length > 0;
  const streak = isObject(r.streak) ? r.streak : {};
  const s = isObject(r.settings) ? r.settings : {};
  const d = DEFAULT_STATE.settings;
  const flag = (v: unknown, fallback: boolean) => (typeof v === "boolean" ? v : fallback);
  const settings: Settings = {
    showPinyin: flag(s.showPinyin, d.showPinyin),
    toneColors: flag(s.toneColors, d.toneColors),
    sound: flag(s.sound, d.sound),
    rate: typeof s.rate === "number" && s.rate >= 0.5 && s.rate <= 1.5 ? s.rate : d.rate,
    theme: s.theme === "light" || s.theme === "dark" || s.theme === "system" ? s.theme : d.theme,
    dailyGoal: typeof s.dailyGoal === "number" && s.dailyGoal >= 10 && s.dailyGoal <= 1000 ? Math.round(s.dailyGoal) : d.dailyGoal,
  };
  if (typeof s.teachFirst === "boolean") settings.teachFirst = s.teachFirst;
  return {
    xp,
    dayXp: counts(r.dayXp, isDay),
    dayLessons: counts(r.dayLessons, isDay),
    streak: { count: int(streak.count) ?? 0, last: day(streak.last) },
    best: counts(r.best, (k) => /^[a-z]+(:[a-z0-9]+)*$/.test(k)),
    gamesPlayed,
    words,
    notebook,
    recent: wordList(r.recent).slice(0, 20),
    intro: known ?? (used ? "skipped" : ""),
    introStep: typeof r.introStep === "string" && /^[a-z]{0,20}$/.test(r.introStep) ? r.introStep : "",
    chars: counts(r.chars, (k) => /^[\u4e00-\u9fff]$/.test(k)),
    sounds: counts(r.sounds, (k) => /^[a-z]{1,20}$/.test(k)),
    lastBackup: day(r.lastBackup),
    backupAskedAt: day(r.backupAskedAt),
    settings,
  };
}

/**
 * Days practised in a row, where up to 2 days off in any 7 don't break the row. Counts the days
 * with practice, not the days off. Today never counts as a day off, because it isn't over.
 */
export function dayStreak(dayXp: Record<string, number>, today: string): number {
  const at = new Date(today + "T12:00:00");
  const off: number[] = [];
  let count = 0;
  for (let ago = 0; ; ago++) {
    if (todayKey(at) in dayXp) count++;
    else if (ago > 0) {
      off.push(ago);
      if (off.filter((x) => x > ago - 7).length > 2) return count;
    }
    at.setDate(at.getDate() - 1);
  }
}

/** Monday to Sunday of the week that contains `today`. */
export function weekDays(today: string): string[] {
  const d = new Date(today + "T12:00:00");
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return Array.from({ length: 7 }, () => {
    const key = todayKey(d);
    d.setDate(d.getDate() + 1);
    return key;
  });
}
