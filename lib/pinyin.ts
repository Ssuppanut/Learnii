// Pinyin helpers: tones, tone-marking, joining syllables and search normalisation.
// Keep imports to lib/data only: scripts/check-data.mjs loads this file on its own.
import { OTHER_READINGS } from "./data/readings";

const MARKS: Record<string, [string, number]> = {};
const TABLE: Record<string, string[]> = {
  a: ["ā", "á", "ǎ", "à"],
  e: ["ē", "é", "ě", "è"],
  i: ["ī", "í", "ǐ", "ì"],
  o: ["ō", "ó", "ǒ", "ò"],
  u: ["ū", "ú", "ǔ", "ù"],
  ü: ["ǖ", "ǘ", "ǚ", "ǜ"],
};
for (const [base, list] of Object.entries(TABLE)) {
  list.forEach((m, i) => {
    MARKS[m] = [base, i + 1];
    MARKS[m.toUpperCase()] = [base.toUpperCase(), i + 1];
  });
}

/** 1–4, or 5 for the neutral tone. */
export function toneOf(syllable: string): number {
  for (const ch of syllable) if (MARKS[ch]) return MARKS[ch][1];
  return 5;
}

/** Remove the tone mark but keep ü. */
export function stripTone(syllable: string): string {
  let out = "";
  for (const ch of syllable) out += MARKS[ch] ? MARKS[ch][0] : ch;
  return out;
}

/** Put a tone (1–5) on a toneless syllable using the standard placement rules. */
export function applyTone(base: string, tone: number): string {
  if (tone === 5 || tone < 1) return base;
  const lower = base.toLowerCase();
  let idx = -1;
  if (lower.includes("a")) idx = lower.indexOf("a");
  else if (lower.includes("e")) idx = lower.indexOf("e");
  else if (lower.includes("ou")) idx = lower.indexOf("o");
  else {
    for (let i = lower.length - 1; i >= 0; i--) {
      if ("iouü".includes(lower[i])) {
        idx = i;
        break;
      }
    }
  }
  if (idx < 0) return base;
  const ch = base[idx];
  const list = TABLE[ch.toLowerCase()];
  if (!list) return base;
  let marked = list[tone - 1];
  if (ch !== ch.toLowerCase()) marked = marked.toUpperCase();
  return base.slice(0, idx) + marked + base.slice(idx + 1);
}

/** Join syllables into a written word: "nǚ ér" → "nǚ'ér", "nǎ r" → "nǎr". */
export function joinSyllables(syllables: string[]): string {
  let out = "";
  syllables.forEach((s, i) => {
    if (i === 0) out = s;
    else if (s === "r") out += "r";
    else if (/^[aeoāáǎàēéěèōóǒò]/i.test(s)) out += "'" + s;
    else out += s;
  });
  return out;
}

/** For search: lowercase, no tones, no spaces/apostrophes, ü → v. */
export function normalizePinyin(text: string): string {
  return stripTone(text.toLowerCase())
    .replace(/ü/g, "v")
    .replace(/u:/g, "v")
    .replace(/[\s'’·-]/g, "");
}

/** Numbered pinyin like "ni3hao3" → "nihao" (for search). */
export function stripToneNumbers(text: string): string {
  return text.replace(/[1-5]/g, "");
}

export const TONE_NAMES: Record<number, string> = {
  1: "เสียง 1 (สูงเรียบ)",
  2: "เสียง 2 (ขึ้น)",
  3: "เสียง 3 (ต่ำ)",
  4: "เสียง 4 (ตก)",
  5: "เสียงเบา",
};

export const TONE_HINTS: Record<number, string> = {
  1: "สูงและยาวเท่าเดิม",
  2: "ไล่จากกลางขึ้นสูง",
  3: "กดเสียงให้ต่ำ ปลายขึ้นเล็กน้อยเมื่อพูดคำเดียวหรืออยู่ท้ายประโยค",
  4: "ตกจากสูงลงต่ำเร็ว ๆ",
  5: "สั้นและเบา ไม่มีเส้นบนสระ",
};

/** Tailwind-friendly CSS variable per tone. */
export function toneColor(tone: number): string {
  return `var(--tone-${tone})`;
}

const OTHER = new Map<string, number[]>();
for (const line of OTHER_READINGS.trim().split("\n")) {
  const [word, index, tones] = line.split("|");
  OTHER.set(`${word}:${index}`, tones.split(",").map(Number));
}

/**
 * Tones that must not be offered as "wrong" for syllable `i`, because people really say or
 * write the word that way: 一/不 change tone, a 3rd tone rises before another 3rd tone, and
 * some words have other readings. Neutral syllables return every tone: their full-tone form
 * (xuéshēng for xuésheng) is what many dictionaries print.
 */
export function acceptedTones(hanzi: string, syllables: string[], i: number): number[] {
  const tone = toneOf(syllables[i]);
  const char = [...hanzi][i];
  if (tone === 5) return [1, 2, 3, 4, 5];
  const ok = [tone, ...(OTHER.get(`${hanzi}:${i}`) ?? [])];
  if (char === "一") ok.push(1, 2, 4);
  if (char === "不") ok.push(2, 4, 5);
  if (tone === 3 && i + 1 < syllables.length && toneOf(syllables[i + 1]) === 3) ok.push(2);
  return ok;
}

/**
 * How a reading can sound when spoken: a 3rd tone before another 3rd tone becomes a 2nd tone.
 * In a run of three or more, the earlier ones may stay low, so there can be several forms.
 */
export function spokenForms(tones: number[]): string[] {
  let forms: number[][] = [[]];
  tones.forEach((t, i) => {
    const rises = t === 3 && tones[i + 1] === 3;
    const can = !rises ? [t] : tones[i + 2] === 3 ? [2, 3] : [2];
    forms = forms.flatMap((f) => can.map((c) => [...f, c]));
  });
  return forms.map((f) => f.join(""));
}

/**
 * Every reading that is wrong in one syllable, then every one that is wrong in two. No two of
 * them sound alike, and none sounds like an accepted reading: niǔnǎi is said just like niúnǎi.
 */
export function allToneVariants(hanzi: string, syllables: string[]): { one: string[][]; two: string[][] } {
  const real = syllables.map((s) => s.toLowerCase());
  const wrong = real.map((s, i) => {
    const ok = acceptedTones(hanzi, syllables, i);
    return [1, 2, 3, 4].filter((t) => !ok.includes(t)).map((t) => applyTone(stripTone(s), t));
  });
  const swap = (base: string[], i: number, s: string) => base.map((x, k) => (k === i ? s : x));
  const one: string[][] = [];
  const two: string[][] = [];
  wrong.forEach((list, i) => {
    for (const a of list) {
      one.push(swap(real, i, a));
      for (let j = i + 1; j < wrong.length; j++) for (const b of wrong[j]) two.push(swap(swap(real, i, a), j, b));
    }
  });
  // Sounds that are taken, starting with every accepted reading of the word.
  let accepted: number[][] = [[]];
  real.forEach((s, i) => {
    const tones = toneOf(s) === 5 ? [5] : Array.from(new Set(acceptedTones(hanzi, syllables, i)));
    accepted = accepted.flatMap((f) => tones.map((t) => [...f, t]));
  });
  const taken = new Set(accepted.flatMap(spokenForms));
  // Of two that sound alike, keep the one spelled the way it sounds.
  const keep = new Set<string[]>();
  const asSpoken = (v: string[]) => spokenForms(v.map(toneOf)).includes(v.map(toneOf).join(""));
  const all = [...one, ...two];
  for (const v of [...all.filter(asSpoken), ...all.filter((x) => !asSpoken(x))]) {
    const forms = spokenForms(v.map(toneOf));
    if (forms.some((f) => taken.has(f))) continue;
    forms.forEach((f) => taken.add(f));
    keep.add(v);
  }
  return { one: one.filter((v) => keep.has(v)), two: two.filter((v) => keep.has(v)) };
}

/** Particles (吗, 的) and 一 have too few tones that are really wrong to make a question. */
export function canQuizTone(hanzi: string, syllables: string[]): boolean {
  return allToneVariants(hanzi, syllables).one.length >= 2;
}

/** Up to `count` wrong-but-plausible readings, mostly one syllable off. */
export function toneVariants(hanzi: string, syllables: string[], count: number): string[][] {
  const mix = (list: string[][]) => [...list].sort(() => Math.random() - 0.5);
  const { one, two } = allToneVariants(hanzi, syllables);
  const singles = mix(one);
  const doubles = mix(two);
  const out = singles.splice(0, doubles.length ? count - 1 : count);
  return [...out, ...mix([...singles, ...doubles])].slice(0, count);
}

/** Why the word sounds different from its characters in a textbook, in Thai. Null when it doesn't. */
export function toneNote(hanzi: string, syllables: string[]): string | null {
  const chars = [...hanzi];
  const notes: string[] = [];
  chars.forEach((c, i) => {
    const t = toneOf(syllables[i] ?? "");
    if (c === "一" && (chars.length === 1 || t !== 1))
      notes.push("一 อ่านเดี่ยว ๆ ว่า yī แต่เปลี่ยนเป็น yí หน้าเสียงตก (เสียง 4) และ yì หน้าเสียงสูงเรียบ ขึ้น และต่ำ (เสียง 1, 2, 3) ตำราหลายเล่มเขียน yī ทุกที่ ซึ่งไม่ผิด");
    if (c === "不" && (chars.length === 1 || t === 2))
      notes.push("不 ปกติอ่าน bù แต่เปลี่ยนเป็น bú เมื่ออยู่หน้าเสียงตก (เสียง 4) ตำราหลายเล่มเขียน bù ทุกที่ ซึ่งไม่ผิด");
    if (t === 3 && toneOf(syllables[i + 1] ?? "") === 3) {
      const said = joinSyllables(syllables.map((s, k) => (k === i ? applyTone(stripTone(s), 2) : s)));
      notes.push(`เสียงต่ำ (เสียง 3) ติดกันสองพยางค์ พยางค์แรกพูดเป็นเสียงขึ้น (เสียง 2) จึงเขียน ${joinSyllables(syllables)} แต่พูดว่า ${said}`);
    }
  });
  if (hanzi === "喂") notes.push("ตอนรับโทรศัพท์ คนจีนมักออกเสียงเป็น wéi");
  return notes.length ? notes.join(" · ") : null;
}
