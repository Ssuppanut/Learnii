// Pinyin helpers: tones, tone-marking, joining syllables and search normalisation.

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
  1: "เสียง 1 (ระดับสูง)",
  2: "เสียง 2 (ขึ้น)",
  3: "เสียง 3 (ลงแล้วขึ้น)",
  4: "เสียง 4 (ลง)",
  5: "เสียงเบา",
};

/** Tailwind-friendly CSS variable per tone. */
export function toneColor(tone: number): string {
  return `var(--tone-${tone})`;
}

/**
 * Make wrong-but-plausible pinyin answers by changing tones of the real syllables.
 * Returns up to `count` unique variants, never equal to the real answer.
 */
export function toneVariants(syllables: string[], count: number): string[][] {
  const bases = syllables.map((s) => stripTone(s.toLowerCase()));
  const real = syllables.map((s) => s.toLowerCase()).join(" ");
  const seen = new Set<string>([real]);
  const out: string[][] = [];
  // Syllables that can change tone (skip the "r" erhua suffix)
  const changeable = bases.map((b, i) => (b === "r" ? -1 : i)).filter((i) => i >= 0);
  let guard = 0;
  while (out.length < count && guard++ < 200) {
    const tones = syllables.map((s) => toneOf(s));
    // change 1 syllable, sometimes 2
    const n = Math.min(changeable.length, Math.random() < 0.35 ? 2 : 1);
    const picks = [...changeable].sort(() => Math.random() - 0.5).slice(0, n);
    for (const i of picks) {
      const options = [1, 2, 3, 4].filter((t) => t !== tones[i]);
      tones[i] = options[Math.floor(Math.random() * options.length)];
    }
    const variant = bases.map((b, i) => applyTone(b, tones[i]));
    const key = variant.join(" ");
    if (!seen.has(key)) {
      seen.add(key);
      out.push(variant);
    }
  }
  return out;
}
