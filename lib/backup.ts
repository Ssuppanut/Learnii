// Backup files: progress saved outside the browser, which may clear its storage.
// A file can come from anywhere, so nothing in it is used before it has been checked.
import { cleanState, isObject, type AppState } from "./state";
import { todayKey } from "./utils";

const APP = "learnii-zh";
const FORMAT = 1;
export const MAX_BYTES = 1024 * 1024;

export interface Backup {
  state: AppState;
  /** Epoch ms, or null when the file has no usable date. */
  savedAt: number | null;
  /** Words in the file that couldn't be read. */
  skipped: number;
}

/** .txt because phones can share it, unlike .json. */
export function backupFile(state: AppState, now = new Date()): File {
  const body = JSON.stringify({ app: APP, format: FORMAT, savedAt: now.toISOString(), state });
  return new File([body], `learnii-${todayKey(now)}.txt`, { type: "text/plain" });
}

/** Null when the text isn't a Learnii backup. */
export function parseBackup(text: string): Backup | null {
  if (text.length > MAX_BYTES) return null;
  let raw: unknown;
  try {
    raw = JSON.parse(text.replace(/^\uFEFF/, ""));
  } catch {
    return null;
  }
  if (!isObject(raw) || raw.app !== APP || raw.format !== FORMAT || !isObject(raw.state) || !isObject(raw.state.words)) return null;
  const state = cleanState(raw.state);
  const at = typeof raw.savedAt === "string" ? Date.parse(raw.savedAt) : NaN;
  return { state, savedAt: Number.isNaN(at) ? null : at, skipped: Object.keys(raw.state.words).length - Object.keys(state.words).length };
}

export async function readBackup(file: File): Promise<Backup | null> {
  if (file.size === 0 || file.size > MAX_BYTES) return null;
  try {
    return parseBackup(await file.text());
  } catch {
    return null;
  }
}

/** Shares the file, or downloads it when the device can't. False when the learner cancelled. */
export async function saveFile(file: File): Promise<boolean> {
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] });
      return true;
    } catch (e) {
      if ((e as Error).name === "AbortError") return false;
      // Sharing isn't allowed here: download instead.
    }
  }
  const url = URL.createObjectURL(file);
  const a = document.createElement("a");
  a.href = url;
  a.download = file.name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
  return true;
}

export const thaiDate = (d: Date | number) => new Date(d).toLocaleDateString("th-TH-u-ca-gregory", { day: "numeric", month: "short", year: "numeric" });

/** The data from before the first restore, kept for this tab so a reload on the page keeps it too. */
export const BEFORE_KEY = "learnii-zh-before-restore";

export function forgetBeforeRestore() {
  try {
    sessionStorage.removeItem(BEFORE_KEY);
  } catch {
    /* nothing was kept */
  }
}
