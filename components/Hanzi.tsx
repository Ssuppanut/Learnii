"use client";

import { charTones, type Word } from "@/lib/words";
import { useStore } from "@/lib/store";
import { cx } from "@/lib/utils";

/** A word shown with per-character tone colours and optional pinyin above each character. */
export function Hanzi({
  word,
  className,
  pinyin,
  serif,
  colors,
}: {
  word: Word;
  className?: string;
  /** Force pinyin on/off; defaults to the user's setting. */
  pinyin?: boolean;
  serif?: boolean;
  colors?: boolean;
}) {
  const { state } = useStore();
  const showPy = pinyin ?? state.settings.showPinyin;
  const colored = colors ?? state.settings.toneColors;
  const parts = charTones(word);
  return (
    <span className={cx("inline-flex items-end", serif ? "font-hanserif" : "font-han", className)} lang="zh-CN">
      {parts.map((p, i) => (
        <span key={i} className="inline-flex flex-col items-center">
          {showPy && (
            <span
              className="font-sans text-[0.32em] font-medium leading-tight"
              style={{ color: colored ? `var(--tone-${p.tone})` : "var(--ink-soft)" }}
            >
              {p.syllable === "r" ? "r" : p.syllable}
            </span>
          )}
          <span style={{ color: colored ? `var(--tone-${p.tone})` : undefined }}>{p.char}</span>
        </span>
      ))}
    </span>
  );
}

/** Pinyin text coloured by tone. */
export function Pinyin({ word, className }: { word: Word; className?: string }) {
  const { state } = useStore();
  const parts = charTones(word);
  return (
    <span className={cx("font-medium", className)}>
      {parts.map((p, i) => {
        const needsApostrophe = i > 0 && /^[aeoāáǎàēéěèōóǒò]/i.test(p.syllable);
        return (
          <span key={i} style={{ color: state.settings.toneColors ? `var(--tone-${p.tone})` : undefined }}>
            {needsApostrophe ? "'" : ""}
            {p.syllable}
          </span>
        );
      })}
    </span>
  );
}
