import type { AppState } from "./store";
import { WORDS, WORD_MAP, byLevel, type Word } from "./words";

export type GameId = "flashcards" | "meaning" | "reverse" | "listening" | "pinyin" | "match" | "sentence" | "writing" | "storm";

export interface GameMeta {
  id: GameId;
  title: string;
  zh: string;
  desc: string;
  icon: string;
  color: "brand" | "gold" | "jade" | "sky";
  /** Question counts offered in setup. */
  counts: number[];
  /** Minimum words needed in the pool. */
  minPool: number;
  usesSentences?: boolean;
  /** Has its own full-screen page instead of the shared game runner. */
  standalone?: boolean;
  isNew?: boolean;
}

export const GAMES: GameMeta[] = [
  { id: "storm", title: "ฝนอักษร", zh: "字雨", desc: "เขียนตัวอักษรที่ตกลงมาให้ทันก่อนถึงกำแพง", icon: "brush", color: "brand", counts: [10, 15, 20], minPool: 1, standalone: true, isNew: true },
  { id: "flashcards", title: "บัตรคำ", zh: "卡片", desc: "พลิกการ์ดทบทวนคำศัพท์ จำได้หรือยัง", icon: "cards", color: "gold", counts: [10, 20, 30], minPool: 1 },
  { id: "meaning", title: "เลือกความหมาย", zh: "选意思", desc: "ดูตัวอักษรจีน แล้วเลือกความหมายที่ถูก", icon: "eye", color: "brand", counts: [10, 20, 30], minPool: 4 },
  { id: "reverse", title: "หาตัวอักษร", zh: "找汉字", desc: "อ่านความหมายภาษาไทย แล้วเลือกคำจีน", icon: "search", color: "jade", counts: [10, 20, 30], minPool: 4 },
  { id: "listening", title: "ฟังแล้วเลือก", zh: "听力", desc: "ฟังเสียงอ่าน แล้วเลือกคำที่ได้ยิน", icon: "ear", color: "sky", counts: [10, 20, 30], minPool: 4 },
  { id: "pinyin", title: "ฝึกวรรณยุกต์", zh: "声调", desc: "เลือกพินอินที่มีเสียงวรรณยุกต์ถูกต้อง", icon: "tone", color: "gold", counts: [10, 20, 30], minPool: 1 },
  { id: "match", title: "จับคู่คำ", zh: "配对", desc: "จับคู่คำจีนกับความหมายให้เร็วที่สุด", icon: "link", color: "brand", counts: [3, 5, 8], minPool: 5 },
  { id: "sentence", title: "เรียงประโยค", zh: "排句子", desc: "เรียงคำให้เป็นประโยคที่ถูกต้อง", icon: "blocks", color: "jade", counts: [5, 10, 15], minPool: 0, usesSentences: true },
  { id: "writing", title: "เขียนตัวอักษร", zh: "写汉字", desc: "ฝึกเขียนตามลำดับขีดทีละตัว", icon: "brush", color: "sky", counts: [5, 10, 15], minPool: 1 },
];

export const GAME_MAP = new Map(GAMES.map((g) => [g.id, g]));

export type Source = "hsk1" | "hsk2" | "all" | "notebook" | "review";

export const SOURCES: { id: Source; label: string; hint: string }[] = [
  { id: "hsk1", label: "HSK 1", hint: "คำพื้นฐาน" },
  { id: "hsk2", label: "HSK 2", hint: "ต่อยอด" },
  { id: "all", label: "ทั้งหมด", hint: "HSK 1–2" },
  { id: "notebook", label: "สมุดคำ", hint: "คำที่บันทึกไว้" },
  { id: "review", label: "ทบทวน", hint: "ถึงเวลา/ยังพลาด" },
];

/** Words that are due for review, or answered wrong more often than right. */
export function reviewWords(state: AppState): Word[] {
  const now = Date.now();
  return Object.entries(state.words)
    .filter(([, s]) => s.due <= now || s.wrong > s.right)
    .sort(([, a], [, b]) => a.box - b.box || a.due - b.due)
    .map(([h]) => WORD_MAP.get(h))
    .filter((w): w is Word => !!w);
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
  }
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

/** Wrong answers for a multiple-choice question: similar length first, never the same meaning. */
export function distractors(answer: Word, n: number, from: Word[] = WORDS): Word[] {
  const others = from.filter((w) => w.hanzi !== answer.hanzi && w.meaning !== answer.meaning && w.pinyin.toLowerCase() !== answer.pinyin.toLowerCase());
  const close = others.filter((w) => Math.abs(w.hanzi.length - answer.hanzi.length) === 0);
  const pick = [...close].sort(() => Math.random() - 0.5).slice(0, n);
  if (pick.length < n) {
    const rest = others.filter((w) => !pick.includes(w)).sort(() => Math.random() - 0.5);
    pick.push(...rest.slice(0, n - pick.length));
  }
  return pick;
}
