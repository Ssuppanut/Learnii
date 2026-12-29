import { LESSON_LINES } from "./data/lessons";
import { isTaught, type AppState } from "./state";
import { SENTENCE_LIST, WORD_MAP, type Sentence, type Word } from "./words";

export interface Lesson {
  n: number;
  title: string;
  words: Word[];
}

export const LESSONS: Lesson[] = LESSON_LINES.trim()
  .split("\n")
  .map((line, i) => {
    const [title, words] = line.split("|");
    return { n: i + 1, title, words: words.split(" ").map((h) => WORD_MAP.get(h)!) };
  });

export const LESSON_PARTS: { title: string; from: number; to: number }[] = [
  { title: "เริ่มพูดได้", from: 1, to: 13 },
  { title: "ชีวิตประจำวัน", from: 14, to: 30 },
  { title: "เล่าเรื่องตัวเอง", from: 31, to: 45 },
  { title: "ไปไหนมาไหน", from: 46, to: LESSONS.length },
];

/** After this many new lessons in a day the home page stops offering another one. */
export const LESSONS_PER_DAY = 2;

/** Words of the lesson the learner hasn't been taught, wherever the others were learned. */
export const newWords = (l: Lesson, state: AppState) => l.words.filter((w) => !isTaught(state.words[w.hanzi]));

/** There is no separate record of finished lessons, so progress from the games counts too. */
export const lessonDone = (l: Lesson, state: AppState) => newWords(l, state).length === 0;

export const nextLesson = (state: AppState): Lesson | undefined => LESSONS.find((l) => !lessonDone(l, state));

/**
 * A sentence that uses this lesson's words and has nothing the learner hasn't met. Words outside
 * the word list (饭, 今年) are fine when every character is known from other words.
 */
export function lessonSentence(l: Lesson, state: AppState): Sentence | undefined {
  const known = new Set(l.words.map((w) => w.hanzi));
  for (const [h, s] of Object.entries(state.words)) if (isTaught(s)) known.add(h);
  const chars = new Set(Array.from(known).flatMap((h) => [...h]));
  const own = (s: Sentence) => l.words.filter((w) => s.words.includes(w.hanzi)).length;
  return SENTENCE_LIST.filter((s) => own(s) > 0 && s.words.every((h) => (WORD_MAP.has(h) ? known.has(h) : [...h].every((c) => chars.has(c))))).sort((a, b) => own(b) - own(a))[0];
}
