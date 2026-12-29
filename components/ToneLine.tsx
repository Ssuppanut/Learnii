import { TONE_NAMES, toneOf } from "@/lib/pinyin";
import { cx } from "@/lib/utils";

/** Pitch over time in a 40×28 box; the top is a high voice. */
const LINES: Record<number, string> = {
  1: "M4 6H36",
  2: "M4 17C14 16 26 11 36 5",
  3: "M4 18C8 23 13 24 24 24",
  4: "M4 5C14 8 27 16 36 24",
};

/** The pitch of one syllable drawn as a line. Tone 3 is low; its rise is dotted because it often isn't heard. */
export function ToneLine({ tone, width = 40, draw, className }: { tone: number; width?: number; draw?: boolean; className?: string }) {
  return (
    <svg width={width} height={width * 0.7} viewBox="0 0 40 28" role="img" aria-label={TONE_NAMES[tone]} className={cx("shrink-0", className)} fill="none" strokeLinecap="round">
      <path d="M2 2.5H38M2 26.5H38" stroke="var(--line)" strokeWidth="1" />
      {LINES[tone] ? (
        <path d={LINES[tone]} pathLength={1} className={draw ? "tone-draw" : undefined} stroke={`var(--tone-${tone})`} strokeWidth="3" />
      ) : (
        <circle cx="20" cy="15" r="3" fill="var(--tone-5)" />
      )}
      {tone === 3 && <path d="M28 22.5C31 20 33 17 35 13" stroke="var(--tone-3)" strokeWidth="2.4" strokeDasharray="0.1 4.4" />}
    </svg>
  );
}

/** Pitch lines for a word as it is spoken: a 3rd tone rises like a 2nd before another 3rd. */
export function ToneLines({ syllables, width = 30, draw, className }: { syllables: string[]; width?: number; draw?: boolean; className?: string }) {
  const tones = syllables.map(toneOf);
  return (
    <span className={cx("inline-flex gap-1", className)}>
      {syllables.map((s, i) => (s === "r" ? null : <ToneLine key={i} tone={tones[i] === 3 && tones[i + 1] === 3 ? 2 : tones[i]} width={width} draw={draw} />))}
    </span>
  );
}
