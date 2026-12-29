"use client";

import type { Word } from "@/lib/words";
import { MASTERED_BOX, useStore } from "@/lib/store";
import { cx } from "@/lib/utils";
import { Pinyin } from "./Hanzi";
import { Icon } from "./icons";
import { SpeakButton } from "./SpeakButton";

export function WordRow({ word, onOpen, trailing }: { word: Word; onOpen: (w: Word) => void; trailing?: React.ReactNode }) {
  const { state, toggleNotebook, inNotebook } = useStore();
  const stat = state.words[word.hanzi];
  const saved = inNotebook(word.hanzi);
  return (
    <li className="flex items-center py-1.5 pl-4 pr-1">
      <button onClick={() => onOpen(word)} className="flex min-h-[48px] min-w-0 flex-1 items-center gap-3 text-left">
        <span className="font-han min-w-[3.2rem] text-2xl" lang="zh-CN">
          {word.hanzi}
        </span>
        <span className="min-w-0">
          <Pinyin word={word} className="text-sm" />
          <span className="block truncate text-sm text-ink-soft">{word.meaning}</span>
        </span>
        {stat && stat.box >= MASTERED_BOX && <Icon name="check" size={16} className="shrink-0 text-jade" aria-hidden={undefined} role="img" aria-label="จำได้แล้ว" />}
      </button>
      {trailing}
      <SpeakButton text={word.hanzi} size="sm" />
      <button
        onClick={() => toggleNotebook(word.hanzi)}
        aria-label={saved ? "นำออกจากสมุดคำ" : "เพิ่มลงสมุดคำ"}
        aria-pressed={saved}
        className={cx("flex h-11 w-11 shrink-0 items-center justify-center", saved ? "text-brand" : "text-ink-faint")}
      >
        <Icon name="bookmark" size={20} fill={saved ? "currentColor" : "none"} />
      </button>
    </li>
  );
}
