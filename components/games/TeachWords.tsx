"use client";

import { useEffect, useState } from "react";
import { toneNote } from "@/lib/pinyin";
import { speak } from "@/lib/speech";
import { useStore } from "@/lib/store";
import { cx } from "@/lib/utils";
import type { Word } from "@/lib/words";
import { Hanzi, Pinyin } from "../Hanzi";
import { Icon } from "../icons";
import { SpeakButton } from "../SpeakButton";
import { Term } from "../Term";
import { ToneLines } from "../ToneLine";

/** One new word, large: the character, how it sounds and what it means. */
export function WordCard({ word, simple, plain }: { word: Word; /** Before tones have been explained. */ simple?: boolean; /** Without the note on tone changes. */ plain?: boolean }) {
  const note = simple || plain ? null : toneNote(word.hanzi, word.syllables);
  return (
    <div className="flex flex-col items-center text-center">
      <div className="flex">
        {[...word.hanzi].map((c, i) => (
          <span
            key={i}
            lang="zh-CN"
            className={cx("mizige -ml-[1.5px] flex items-center justify-center font-hanserif", word.hanzi.length === 1 ? "h-44 w-44 text-[7.5rem]" : word.hanzi.length === 2 ? "h-36 w-36 text-8xl" : "h-24 w-24 text-6xl")}
          >
            {c}
          </span>
        ))}
      </div>
      <div className="mt-5 flex items-center gap-3">
        {!simple && <ToneLines syllables={word.syllables} width={38} draw />}
        <Pinyin word={word} className="text-3xl" />
        <SpeakButton text={word.hanzi} />
      </div>
      <p className="mt-2 text-2xl font-semibold">{word.meaning}</p>
      {note && <p className="mt-3 max-w-sm text-sm text-ink-soft">{note}</p>}
    </div>
  );
}

/** Shows the round's new words one at a time, before any question about them. */
export function TeachWords({ words, onDone, onQuit }: { words: Word[]; onDone: () => void; onQuit: () => void }) {
  const { state } = useStore();
  const [i, setI] = useState(0);
  const w = words[i];
  const last = i + 1 >= words.length;

  useEffect(() => {
    const t = setTimeout(() => speak(w.hanzi, state.settings.rate), 300);
    return () => clearTimeout(t);
  }, [w, state.settings.rate]);

  return (
    <div className="flex min-h-dvh flex-col px-4 pb-6">
      <div className="flex items-center gap-2 py-2">
        <button onClick={onQuit} aria-label="ออกจากเกม" className="-ml-2 flex h-11 w-11 items-center justify-center rounded-full text-ink-soft">
          <Icon name="x" size={26} />
        </button>
        <p className="flex-1 font-semibold">รู้จักคำใหม่ก่อน</p>
        <p className="text-sm text-ink-soft">
          คำที่ {i + 1} จาก {words.length}
        </p>
      </div>
      <div className="flex flex-1 flex-col items-center justify-center py-4">
        <WordCard key={w.hanzi} word={w} />
        {i === 0 && (
          <div className="mt-4 w-full max-w-sm">
            <Term name="pinyin" />
            <Term name="tone" className="mt-1" />
          </div>
        )}
      </div>
      <div className="flex gap-2">
        {i > 0 && (
          <button onClick={() => setI(i - 1)} className="btn-ghost" aria-label="คำก่อนหน้า">
            <Icon name="left" />
          </button>
        )}
        <button onClick={() => (last ? onDone() : setI(i + 1))} className="btn-primary flex-1 py-4 text-lg">
          {last ? "เริ่มเล่น" : "คำต่อไป"}
        </button>
      </div>
    </div>
  );
}
