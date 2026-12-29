import { STROKE_COUNTS } from "./data/strokeCounts";

const COUNTS = new Map(STROKE_COUNTS.split(" ").map((x) => [[...x][0], Number([...x].slice(1).join(""))]));

/** Number of strokes in a character (a typical value when it is unknown). */
export function strokeCount(char: string): number {
  return COUNTS.get(char) ?? 9;
}
