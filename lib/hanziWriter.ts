// Lazy loader for hanzi-writer (stroke order). Stroke data is served from /strokes
// (copied at build time, works offline); if a character is missing there, it is
// fetched from the hanzi-writer-data CDN instead.
import type HanziWriterType from "hanzi-writer";
import type { CharacterJson } from "hanzi-writer";

let mod: Promise<typeof HanziWriterType> | null = null;

export function loadHanziWriter(): Promise<typeof HanziWriterType> {
  if (!mod) mod = import("hanzi-writer").then((m) => m.default);
  return mod;
}

const CDN = "https://cdn.jsdelivr.net/npm/hanzi-writer-data@2.0.1/";

async function getJson(url: string): Promise<CharacterJson> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

export function charDataLoader(char: string, onLoad: (data: CharacterJson) => void, onError: (err?: unknown) => void) {
  const local = `/strokes/${char.codePointAt(0)!.toString(16)}.json`;
  getJson(local)
    .catch(() => getJson(`${CDN}${encodeURIComponent(char)}.json`))
    .then(onLoad)
    .catch(onError);
}

export function cssVar(name: string, fallback: string): string {
  if (typeof window === "undefined") return fallback;
  const v = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  return v || fallback;
}

export function writerColors() {
  return {
    strokeColor: cssVar("--ink", "#2a1f1b"),
    radicalColor: cssVar("--brand", "#c8372d"),
    outlineColor: cssVar("--line", "#e8ded0"),
    highlightColor: cssVar("--jade", "#23805f"),
    drawingColor: cssVar("--brand", "#c8372d"),
  };
}
