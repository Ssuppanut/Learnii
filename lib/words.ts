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
  /** Other word orders that are also correct and mean the same, as lists of `words`. */
  alts: string[][];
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
    const [lv, zh, pinyin, meaning, alts] = line.split("|");
    const tokens = zh.trim().split(/\s+/);
    return {
      id,
      level: Number(lv) as Level,
      tokens,
      words: tokens.filter((t) => !PUNCT.test(t)),
      text: tokens.join(""),
      pinyin,
      meaning,
      alts: alts ? alts.split(" / ").map((a) => a.trim().split(/\s+/)) : [],
    };
  });

/** True for the listed order and for any other order that is also correct. */
export function isCorrectOrder(s: Sentence, order: string[]): boolean {
  const key = order.join(" ");
  return [s.words, ...s.alts].some((a) => a.join(" ") === key);
}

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
  return searchThai(q.toLowerCase());
}

/** Everyday Thai words that the dictionary meaning doesn't use. */
const ALIASES: Record<string, string> = {
  狗: "หมา",
  吃: "ทาน",
  老师: "อาจารย์, คุณครู",
  医生: "แพทย์, คุณหมอ",
  爸爸: "คุณพ่อ",
  妈妈: "คุณแม่",
  妻子: "เมีย",
  电影: "หนัง",
  电视: "ทีวี, โทรทัศน์",
  电脑: "คอม",
  公共汽车: "รถบัส",
  饭店: "ภัตตาคาร",
  苹果: "แอปเปิ้ล",
  羊肉: "เนื้อแพะ",
};

const thaiWords = typeof Intl !== "undefined" && "Segmenter" in Intl ? new Intl.Segmenter("th", { granularity: "word" }) : null;

/**
 * Best first: the whole meaning, the start of one, then inside one. Inside a meaning the match
 * has to be whole Thai words, so "หมา" doesn't find "ความหมาย".
 */
function searchThai(q: string): Word[] {
  const rank = (w: Word): number => {
    const text = `${w.meaning}, ${ALIASES[w.hanzi] ?? ""}`.toLowerCase();
    const parts = text.split(/[,()]/).map((p) => p.trim());
    if (parts.includes(q)) return 0;
    if (!text.includes(q)) return 9;
    const edges = new Set<number>();
    if (thaiWords) for (const s of thaiWords.segment(text)) edges.add(s.index).add(s.index + s.segment.length);
    for (let i = text.indexOf(q); i >= 0; i = text.indexOf(q, i + 1)) {
      if (parts.some((p) => p.startsWith(q))) return 1;
      if (!thaiWords || (edges.has(i) && edges.has(i + q.length))) return 2;
    }
    return 9;
  };
  return WORDS.map((w) => ({ w, r: rank(w) }))
    .filter((x) => x.r < 9)
    .sort((a, b) => a.r - b.r)
    .map((x) => x.w);
}

/** Same word every day for everyone — rotates through the list. */
export function wordOfTheDay(date = new Date()): Word {
  const day = Math.floor(date.getTime() / 86400000);
  return WORDS[(day * 37) % WORDS.length];
}
