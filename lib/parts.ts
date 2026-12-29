import { LOOKALIKE_LINES } from "./data/lookalikes";
import { PART_LINES } from "./data/parts";
import { WORDS, type Word } from "./words";

export interface CharPartsInfo {
  char: string;
  /** Parts that hint at the meaning. */
  meaning: { part: string; th: string }[];
  /** The part that hints at the sound, only roughly. */
  sound?: { part: string; py: string };
  /** A sentence to remember it by. */
  hint?: string;
  /** How the two parts are put together, top or frame first. Only when they aren't simply side by side. */
  layout?: { kind: Layout; parts: string[] };
}

/** Side by side, one above the other, all around, around from above, around from the lower left. */
export type Layout = "⿰" | "⿱" | "⿴" | "⿵" | "⿺";

const PARTS = new Map<string, CharPartsInfo>(
  PART_LINES.trim()
    .split("\n")
    .map((line) => {
      const [char, meaning, sound, hint, layout] = line.split("|");
      const [part, py] = sound.split(" ");
      return [
        char,
        {
          char,
          meaning: meaning
            .split(" ")
            .filter(Boolean)
            .map((m) => ({ part: m.split("=")[0], th: m.split("=")[1] })),
          sound: part ? { part, py } : undefined,
          hint: hint || undefined,
          layout: layout ? { kind: layout[0] as Layout, parts: [...layout.slice(1)] } : undefined,
        },
      ];
    })
);

export const partsOf = (char: string) => PARTS.get(char);

/** Characters in the word that can be explained by their parts, each once. */
export const wordParts = (word: Word): CharPartsInfo[] => Array.from(new Set(word.hanzi)).flatMap((c) => PARTS.get(c) ?? []);

/** Other characters with the same part, each with the first word that uses it. */
export function sharing(part: string, except: string): { char: string; word: Word }[] {
  return Array.from(PARTS.values())
    .filter((p) => p.char !== except && (p.sound?.part === part || p.meaning.some((m) => m.part === part)))
    .flatMap((p) => {
      const word = WORDS.find((w) => w.hanzi.includes(p.char));
      return word ? [{ char: p.char, word }] : [];
    });
}

export interface Lookalikes {
  chars: string[];
  /** What to look at to tell them apart. */
  note: string;
}

const GROUPS: Lookalikes[] = LOOKALIKE_LINES.trim()
  .split("\n")
  .map((line) => {
    const [chars, note] = line.split("|");
    return { chars: chars.split(" "), note };
  });

export const lookalikesOf = (char: string) => GROUPS.find((g) => g.chars.includes(char));

/** The characters that differ, when two words can be mistaken for each other (左边/右边, 大/太). */
export function confusable(a: Word, b: Word): { a: string; b: string; note: string } | null {
  const [x, y] = [[...a.hanzi], [...b.hanzi]];
  if (x.length !== y.length) return null;
  let found: { a: string; b: string; note: string } | null = null;
  for (let i = 0; i < x.length; i++) {
    if (x[i] === y[i]) continue;
    const group = lookalikesOf(x[i]);
    if (!group?.chars.includes(y[i])) return null;
    found ??= { a: x[i], b: y[i], note: group.note };
  }
  return found;
}
