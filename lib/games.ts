import { isTaught, type AppState } from "./state";
import { FIRST_LESSON } from "./data/starter";
import { LESSONS } from "./lessons";
import { confusable } from "./parts";
import { canQuizTone } from "./pinyin";
import { WORDS, WORD_MAP, byLevel, type Word } from "./words";

export type GameId = "flashcards" | "meaning" | "reverse" | "listening" | "pinyin" | "match" | "sentence" | "writing" | "storm";

export interface GameMeta {
  id: GameId;
  title: string;
  desc: string;
  /** What the game trains; the games page groups by this. */
  skill: "read" | "sound" | "write";
  /** Question counts offered in setup. */
  counts: number[];
  /** Minimum words needed in the pool. */
  minPool: number;
  usesSentences?: boolean;
  /** Has its own full-screen page instead of the shared game runner. */
  standalone?: boolean;
}

export const GAMES: GameMeta[] = [
  { id: "storm", title: "ฝนอักษร", desc: "เขียนตัวอักษรที่ตกลงมาให้ทันก่อนถึงกำแพง", skill: "write", counts: [10, 15, 20], minPool: 1, standalone: true },
  { id: "meaning", title: "เลือกความหมาย", desc: "ดูตัวอักษรจีน แล้วเลือกความหมายที่ถูก", skill: "read", counts: [10, 20, 30], minPool: 1 },
  { id: "flashcards", title: "บัตรคำ", desc: "นึกคำตอบเอง แล้วพลิกการ์ดดู", skill: "read", counts: [10, 20, 30], minPool: 1 },
  { id: "reverse", title: "หาตัวอักษร", desc: "อ่านความหมายภาษาไทย แล้วเลือกคำจีน", skill: "read", counts: [10, 20, 30], minPool: 1 },
  { id: "match", title: "จับคู่คำ", desc: "จับคู่คำจีนกับความหมายให้เร็วที่สุด", skill: "read", counts: [3, 5, 8], minPool: 5 },
  { id: "listening", title: "ฟังแล้วเลือก", desc: "ฟังเสียงอ่าน แล้วเลือกคำที่ได้ยิน", skill: "sound", counts: [10, 20, 30], minPool: 1 },
  { id: "pinyin", title: "ฝึกวรรณยุกต์", desc: "เลือกคำอ่านที่ขึ้นลงเสียงถูกต้อง", skill: "sound", counts: [10, 20, 30], minPool: 1 },
  { id: "writing", title: "เขียนตัวอักษร", desc: "ลอกตาม แล้วเขียนเองจากความจำ ไม่จับเวลา", skill: "write", counts: [5, 10, 15], minPool: 1 },
  { id: "sentence", title: "เรียงประโยค", desc: "เรียงคำให้เป็นประโยคที่ถูกต้อง", skill: "write", counts: [5, 10, 15], minPool: 0, usesSentences: true },
];

export const SKILLS: { id: GameMeta["skill"]; title: string }[] = [
  { id: "read", title: "อ่านและจำความหมาย" },
  { id: "sound", title: "ฟังและวรรณยุกต์" },
  { id: "write", title: "เขียนและแต่งประโยค" },
];

export const GAME_MAP = new Map(GAMES.map((g) => [g.id, g]));

export type Source = "hsk1" | "hsk2" | "all" | "notebook" | "review" | "learned";

export const SOURCES: { id: Source; label: string; hint: string }[] = [
  { id: "hsk1", label: "HSK 1", hint: "คำพื้นฐาน" },
  { id: "hsk2", label: "HSK 2", hint: "ต่อยอด" },
  { id: "all", label: "ทั้งหมด", hint: "สองระดับ" },
  { id: "notebook", label: "สมุดคำ", hint: "คำที่บันทึกไว้" },
  { id: "review", label: "ทบทวน", hint: "ถึงรอบทบทวน" },
  { id: "learned", label: "คำที่เรียนแล้ว", hint: "ไม่มีคำใหม่" },
];

/** Words whose review time has come. A wrong answer brings a word back within a day. */
export function reviewWords(state: AppState): Word[] {
  const now = Date.now();
  return Object.entries(state.words)
    .filter(([, s]) => s.due <= now)
    .sort(([, a], [, b]) => a.box - b.box || a.due - b.due)
    .map(([h]) => WORD_MAP.get(h))
    .filter((w): w is Word => !!w);
}

/** Best score for a game across every round length, including scores saved by older versions. */
export function bestOf(id: GameId, state: AppState): number {
  return Math.max(0, ...Object.entries(state.best).filter(([k]) => k === id || k.startsWith(id + ":")).map(([, v]) => v));
}

export function poolFor(source: Source, state: AppState): Word[] {
  switch (source) {
    case "hsk1":
      return byLevel(1);
    case "hsk2":
      return byLevel(2);
    case "all":
      return WORDS;
    case "notebook":
      return state.notebook.map((h) => WORD_MAP.get(h)).filter((w): w is Word => !!w);
    case "review":
      return reviewWords(state);
    case "learned":
      return WORDS.filter((w) => isTaught(state.words[w.hanzi]));
  }
}

/** The words of a source that a game can ask about. */
export function gamePool(id: GameId, source: Source, state: AppState): Word[] {
  const pool = poolFor(source, state);
  return id === "pinyin" ? pool.filter((w) => canQuizTone(w.hanzi, w.syllables)) : pool;
}

/** Prefer words the learner hasn't mastered yet, but keep some variety. */
export function pickWords(pool: Word[], n: number, state: AppState): Word[] {
  const scored = pool.map((w) => {
    const s = state.words[w.hanzi];
    const weight = s ? Math.max(0.2, 6 - s.box) + (s.due <= Date.now() ? 3 : 0) : 4;
    return { w, key: Math.random() * weight };
  });
  return scored
    .sort((a, b) => b.key - a.key)
    .slice(0, n)
    .map((x) => x.w);
}

/** New words introduced per round while learning from zero. */
export const NEW_PER_ROUND = 5;

/** The same for the notebook and the review list, which the learner chose or has met before. */
export const NEW_PER_OWN_ROUND = 10;

const LESSON_RANK = new Map([...FIRST_LESSON, ...LESSONS.flatMap((l) => l.words.map((w) => w.hanzi))].map((h, i) => [h, i]));

/** Words not taught yet, in the order the lessons teach them. */
export function nextNewWords(pool: Word[], n: number, state: AppState): Word[] {
  return pool
    .filter((w) => !isTaught(state.words[w.hanzi]))
    .map((w, i) => ({ w, r: LESSON_RANK.get(w.hanzi) ?? 1000 + i }))
    .sort((a, b) => a.r - b.r)
    .slice(0, n)
    .map((x) => x.w);
}

/** A round for a beginner: a few new words to be taught first, the rest already taught. */
export function pickTaughtWords(pool: Word[], n: number, state: AppState): { words: Word[]; fresh: Word[] } {
  const seen = pool.filter((w) => isTaught(state.words[w.hanzi]));
  const fresh = nextNewWords(pool, Math.min(n, NEW_PER_ROUND), state);
  return { words: [...fresh, ...pickWords(seen, n - fresh.length, state)], fresh };
}

/** Words that mean nearly the same but are translated with different Thai words. */
const SIMILAR = [
  ["多", "很", "太", "非常", "真"],
  ["会", "能", "可以", "可能"],
  ["工作", "上班"],
  ["早上", "上午"],
  ["日", "号", "天气"],
  ["不", "没", "别"],
  ["看", "看见"],
  ["哪", "哪儿", "哪里"],
  ["那", "那儿"],
  ["这", "这儿"],
  ["怎么", "怎么样"],
  ["都", "大家"],
  ["里", "在"],
  ["觉得", "想"],
  ["说", "告诉", "叫"],
  ["去", "走", "向"],
  ["高兴", "快乐"],
  ["学习", "读"],
  ["了", "已经", "完"],
  ["还", "再", "也", "就"],
  ["吧", "请"],
];

function glosses(w: Word): string[] {
  return w.meaning
    .replace(/\([^)]*\)/g, "")
    .split(",")
    .map((g) => g.trim())
    .filter(Boolean);
}

/** True when one word could fairly be given as the answer for the other. */
export function meansSame(a: Word, b: Word): boolean {
  if (a.hanzi === b.hanzi || a.meaning === b.meaning) return true;
  const other = glosses(b);
  return glosses(a).some((g) => other.includes(g)) || SIMILAR.some((s) => s.includes(a.hanzi) && s.includes(b.hanzi));
}

/**
 * Wrong answers for a multiple-choice question: similar length first, no two options that mean
 * the same. `only` never goes outside `from`, so there may be fewer than `n`.
 */
export function distractors(answer: Word, n: number, from: Word[] = WORDS, opts: { only?: boolean; first?: Word[] } = {}): Word[] {
  const pick: Word[] = [];
  const add = (list: Word[], max = n) => {
    for (const w of [...list].sort(() => Math.random() - 0.5)) {
      if (pick.length >= max) return;
      if (w.pinyin.toLowerCase() === answer.pinyin.toLowerCase()) continue;
      if ([answer, ...pick].some((x) => meansSame(x, w))) continue;
      pick.push(w);
    }
  };
  if (opts.first) add(opts.first, 1);
  add(from.filter((w) => w.hanzi.length === answer.hanzi.length));
  add(from);
  if (from !== WORDS && !opts.only) add(WORDS);
  return pick;
}

/** Words that look like this one, only when both are in `taught`: a trap is unfair before that. */
export function lookalikeWords(word: Word, taught: Word[]): Word[] {
  return taught.includes(word) ? taught.filter((w) => w !== word && confusable(word, w)) : [];
}

/** Split words into matching rounds where every meaning fits only one word. */
export function matchRounds(words: Word[], rounds: number, size: number): Word[][] {
  const left = [...words];
  const out: Word[][] = [];
  while (out.length < rounds && left.length > 1) {
    const round: Word[] = [];
    for (let i = 0; i < left.length && round.length < size; ) {
      if (round.some((x) => meansSame(x, left[i]))) i++;
      else round.push(...left.splice(i, 1));
    }
    if (round.length < 2 || (out.length > 0 && round.length < size)) break;
    out.push(round);
  }
  return out;
}
