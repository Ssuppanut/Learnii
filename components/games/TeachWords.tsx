"use client";

import { useEffect, useState, type ReactNode } from "react";
import { wordParts } from "@/lib/parts";
import { toneNote } from "@/lib/pinyin";
import { speak } from "@/lib/speech";
import { useStore } from "@/lib/store";
import { cx } from "@/lib/utils";
import type { Word } from "@/lib/words";
import { CharParts } from "../CharParts";
import { Pinyin } from "../Hanzi";
import { Icon } from "../icons";
import { SpeakButton } from "../SpeakButton";
import { Term } from "../Term";
import { ToneLines } from "../ToneLine";

/** One new word, large: the character, how it sounds and what it means. */
export function WordCard({ word, simple, plain }: { word: Word; /** Before tones have been explained. */ simple?: boolean; /** Without the note on tone changes. */ plain?: boolean }) {
  const note = simple || plain ? null : toneNote(word.hanzi, word.syllables);
  // One character per word, so a new word stays quick to read.
  const parts = simple || plain ? undefined : wordParts(word)[0];
  const pieces = parts ? [...parts.meaning.map((m) => m.part), ...(parts.sound ? [parts.sound.part] : [])] : [];
  const [replay, setReplay] = useState(0);
  return (
    <div className="flex flex-col items-center text-center">
      <div className="flex">
        {[...word.hanzi].map((c, i) => {
          const size = word.hanzi.length === 1 ? "h-44 w-44 text-[7.5rem]" : word.hanzi.length === 2 ? "h-36 w-36 text-8xl" : word.hanzi.length === 3 ? "h-24 w-24 text-6xl" : "h-[4.6rem] w-[4.6rem] text-5xl";
          const cell = cx("mizige -ml-[1.5px] flex items-center justify-center font-hanserif", size);
          if (!parts || pieces.length !== 2 || i !== word.hanzi.indexOf(parts.char))
            return (
              <span key={i} lang="zh-CN" className={cell}>
                {c}
              </span>
            );
          return (
            <button key={i} type="button" lang="zh-CN" className={cx(cell, "relative leading-none")} onClick={() => setReplay(replay + 1)} aria-label={`${c} ดูชิ้นส่วนรวมเป็นตัวอีกครั้ง`}>
              <span key={replay} aria-hidden className="contents">
                <span className="join-part join-left absolute inset-y-0 left-0 flex w-1/2 items-center justify-center text-[0.55em]">{pieces[0]}</span>
                <span className="join-part join-right absolute inset-y-0 right-0 flex w-1/2 items-center justify-center text-[0.55em]">{pieces[1]}</span>
                <span className="join-whole">{c}</span>
              </span>
            </button>
          );
        })}
      </div>
      <div className="mt-5 flex items-center gap-3">
        {!simple && <ToneLines syllables={word.syllables} width={38} draw />}
        <Pinyin word={word} className="text-3xl" />
        <SpeakButton text={word.hanzi} />
      </div>
      <p className="mt-2 text-2xl font-semibold">{word.meaning}</p>
      {parts && (
        <div className="mt-4 rounded-xl bg-surface-2 px-4 py-2">
          <CharParts info={parts} showChar={word.hanzi.length > 1} />
        </div>
      )}
      {note && <p className="mt-3 max-w-sm text-sm text-ink-soft">{note}</p>}
    </div>
  );
}

/** Shows the round's new words one at a time, before any question about them. */
export function TeachWords({ words, onDone, onQuit, title = "รู้จักคำใหม่ก่อน", doneLabel = "เริ่มเล่น", terms = true }: { words: Word[]; onDone: () => void; onQuit: () => void; title?: ReactNode; doneLabel?: string; /** Explain pinyin and tones under the first word. */ terms?: boolean }) {
  const { state } = useStore();
  const [i, setI] = useState(0);
  const w = words[i];
  const last = i + 1 >= words.length;

  useEffect(() => {
    const t = setTimeout(() => speak(w.hanzi, state.settings.rate), 300);
    return () => clearTimeout(t);
  }, [w, state.settings.rate]);

  return (
    <div className="flex min-h-dvh flex-col px-4">
      <div className="flex items-center gap-2 py-2">
        <button onClick={onQuit} aria-label="ออก" className="-ml-2 flex h-11 w-11 items-center justify-center rounded-full text-ink-soft">
          <Icon name="x" size={26} />
        </button>
        <p className="min-w-0 flex-1 truncate font-semibold">{title}</p>
        <p className="shrink-0 text-sm text-ink-soft">
          คำที่ {i + 1} จาก {words.length}
        </p>
      </div>
      <div className="flex flex-1 flex-col items-center justify-center py-4">
        <WordCard key={w.hanzi} word={w} />
        {i === 0 && terms && (
          <div className="mt-4 w-full max-w-sm">
            <Term name="pinyin" />
            <Term name="tone" className="mt-1" />
          </div>
        )}
      </div>
      <div className="sticky bottom-0 z-10 -mx-4 flex gap-2 bg-paper px-4 pb-6 pt-3">
        {i > 0 && (
          <button onClick={() => setI(i - 1)} className="btn-ghost" aria-label="คำก่อนหน้า">
            <Icon name="left" />
          </button>
        )}
        <button onClick={() => {
            if (last) return onDone();
            setI(i + 1);
            window.scrollTo(0, 0);
          }} className="btn-primary flex-1 py-4 text-lg">
          {last ? doneLabel : "คำต่อไป"}
        </button>
      </div>
    </div>
  );
}
