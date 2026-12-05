import { HSK1 } from "./data/hsk1";
import { HSK2 } from "./data/hsk2";
import { SENTENCES } from "./data/sentences";
import { joinSyllables, normalizePinyin, stripToneNumbers, toneOf } from "./pinyin";

export type Level = 1 | 2;

export interface Word {
  /** The Chinese word — also its unique id. */
  hanzi: string;
  /** One pinyin syllable per character. */
  syllables: string[];
  /** Written pinyin, e.g. "péngyou". */
  pinyin: string;
  meaning: string;
  level: Level;
  /** Search key: toneless pinyin without spaces. */
  plain: string;
}

export interface Sentence {
  id: number;
  level: Level;
  /** Words in order, punctuation included as separate tokens. */
  tokens: string[];
  /** Words only — the tiles in the sentence game. */
  words: string[];
  text: string;
  pinyin: string;
  meaning: string;
}

function parseWords(raw: string, level: Level): Word[] {
  return raw
    .trim()
    .split("\n")
    .map((line) => {
      const [hanzi, py, meaning] = line.split("|");
      const syllables = py.trim().split(/\s+/);
      const pinyin = joinSyllables(syllables);
      return { hanzi, syllables, pinyin, meaning, level, plain: normalizePinyin(pinyin) };
    });
}

export const WORDS: Word[] = [...parseWords(HSK1, 1), ...parseWords(HSK2, 2)];
export const WORD_MAP = new Map(WORDS.map((w) => [w.hanzi, w]));
export const byLevel = (level: Level) => WORDS.filter((w) => w.level === level);

const PUNCT = /^[。？！，、?!,.]$/;
export const SENTENCE_LIST: Sentence[] = SENTENCES.trim()
  .split("\n")
  .map((line, id) => {
    const [lv, zh, pinyin, meaning] = line.split("|");
    const tokens = zh.trim().split(/\s+/);
    return {
      id,
      level: Number(lv) as Level,
      tokens,
      words: tokens.filter((t) => !PUNCT.test(t)),
      text: tokens.join(""),
      pinyin,
      meaning,
    };
  });

export function sentencesWith(hanzi: string): Sentence[] {
  return SENTENCE_LIST.filter((s) => s.words.includes(hanzi) || (hanzi.length > 1 && s.text.includes(hanzi)));
}

/** Other words that share a character with this one. */
export function relatedWords(word: Word, limit = 8): Word[] {
  const chars = new Set(word.hanzi.split(""));
  return WORDS.filter((w) => w.hanzi !== word.hanzi && w.hanzi.split("").some((c) => chars.has(c))).slice(0, limit);
}

/** Per-character pinyin + tone for a word. */
export function charTones(word: Word): { char: string; syllable: string; tone: number }[] {
  return word.hanzi.split("").map((char, i) => {
    const syllable = word.syllables[i] ?? "";
    return { char, syllable, tone: syllable === "r" ? 5 : toneOf(syllable) };
  });
}

/** Search by Chinese characters, pinyin (with/without tones or numbers) or Thai meaning. */
export function searchWords(query: string): Word[] {
  const q = query.trim();
  if (!q) return [];
  const hasHan = /[\u4e00-\u9fff]/.test(q);
  if (hasHan) {
    const exact = WORDS.filter((w) => w.hanzi === q);
    const starts = WORDS.filter((w) => w.hanzi !== q && w.hanzi.startsWith(q));
    const contains = WORDS.filter((w) => !w.hanzi.startsWith(q) && (w.hanzi.includes(q) || q.includes(w.hanzi)));
    return [...exact, ...starts, ...contains];
  }
  const latin = /^[a-zA-Zāáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜü'’\s1-5:]+$/.test(q);
  if (latin) {
    const key = normalizePinyin(stripToneNumbers(q));
    const exact = WORDS.filter((w) => w.plain === key);
    const starts = WORDS.filter((w) => w.plain !== key && w.plain.startsWith(key));
    const contains = WORDS.filter((w) => !w.plain.startsWith(key) && w.plain.includes(key));
    // When the user typed tone marks, put exact-tone matches first
    const typedTones = q.toLowerCase().replace(/\s/g, "");
    const rank = (w: Word) => (w.pinyin.toLowerCase().startsWith(typedTones) ? 0 : 1);
    return [...exact, ...starts, ...contains].sort((a, b) => rank(a) - rank(b));
  }
  const lower = q.toLowerCase();
  return WORDS.filter((w) => w.meaning.toLowerCase().includes(lower));
}

/** Same word every day for everyone — rotates through the list. */
export function wordOfTheDay(date = new Date()): Word {
  const day = Math.floor(date.getTime() / 86400000);
  return WORDS[(day * 37) % WORDS.length];
}
