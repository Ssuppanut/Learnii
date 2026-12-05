import type { Word } from "@/lib/words";

export interface GameResult {
  correct: number;
  total: number;
  xp: number;
  /** Used for the personal best on this game. */
  score: number;
  /** Words the player got wrong, for the review list. */
  wrong: Word[];
  note?: string;
}

export interface GameProps {
  words: Word[];
  count: number;
  level: 1 | 2 | null;
  onProgress: (done: number, total: number) => void;
  onFinish: (result: GameResult) => void;
}
