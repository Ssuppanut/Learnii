import type { Word } from "@/lib/words";

export interface GameResult {
  correct: number;
  total: number;
  xp: number;
  /** Used for the personal best on this game. */
  score: number;
  /** Words the player got wrong. All of them are already in the review list. */
  wrong: Word[];
  /** Every word of the round, when the result page should show when they come back. */
  words?: Word[];
  note?: string;
  /** False when nothing was really played (quit at once, only looked at answers): no streak, no round. */
  active?: boolean;
}

export interface GameProps {
  words: Word[];
  count: number;
  level: 1 | 2 | null;
  onProgress: (done: number, total: number) => void;
  onFinish: (result: GameResult) => void;
}
