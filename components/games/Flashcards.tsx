"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { toneNote } from "@/lib/pinyin";
import { speak } from "@/lib/speech";
import { useStore } from "@/lib/store";
import { cx } from "@/lib/utils";
import { sentencesWith, type Word } from "@/lib/words";
import { Han } from "../CharParts";
import { Hanzi, Pinyin } from "../Hanzi";
import { Icon } from "../icons";
import { SpeakButton } from "../SpeakButton";
import { ToneLines } from "../ToneLine";
import type { GameProps } from "./types";

export function Flashcards({ words, count, onProgress, onFinish }: GameProps) {
  const { state, answer } = useStore();
  const total = Math.min(count, words.length);
  const [queue, setQueue] = useState<Word[]>(() => words.slice(0, total));
  const [flipped, setFlipped] = useState(false);
  const [doneCount, setDoneCount] = useState(0);
  const firstTry = useRef(new Map<string, boolean>());
  const requeued = useRef(new Set<string>());
  const card = queue[0];

  useEffect(() => onProgress(0, total), [onProgress, total]);

  const grade = useCallback(
    (known: boolean) => {
      if (!card) return;
      if (!firstTry.current.has(card.hanzi)) firstTry.current.set(card.hanzi, known);
      answer(card.hanzi, known);
      // A word you didn't know comes back once more at the end of the deck.
      let nextQueue = queue.slice(1);
      let removed = true;
      if (!known && !requeued.current.has(card.hanzi)) {
        requeued.current.add(card.hanzi);
        nextQueue = [...nextQueue, card];
        removed = false;
      }
      const newDone = removed ? doneCount + 1 : doneCount;
      setDoneCount(newDone);
      onProgress(newDone, total);
      setFlipped(false);
      if (nextQueue.length === 0) {
        const results = Array.from(firstTry.current.entries());
        const correct = results.filter(([, k]) => k).length;
        const wrong = words.filter((w) => firstTry.current.get(w.hanzi) === false);
        onFinish({ correct, total, xp: total * 5, score: correct * 10, wrong, words: words.slice(0, total), note: wrong.length ? "คำที่ยังจำไม่ได้จะกลับมาให้ทบทวนเร็วขึ้น" : undefined });
        return;
      }
      setQueue(nextQueue);
    },
    [card, queue, answer, doneCount, onProgress, total, onFinish, words]
  );

  useEffect(() => {
    if (flipped && card) speak(card.hanzi, state.settings.rate);
  }, [flipped, card, state.settings.rate]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const onButton = !!(e.target as HTMLElement).closest?.("button, a");
      if (e.key === " " || e.key === "Enter") {
        if (onButton) return; // the focused button (card, answer or exit) does its own job
        e.preventDefault();
        setFlipped((f) => !f);
      } else if (flipped && (e.key === "ArrowLeft" || e.key === "1")) grade(false);
      else if (flipped && (e.key === "ArrowRight" || e.key === "2")) grade(true);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [flipped, grade]);

  if (!card) return null;
  const note = toneNote(card.hanzi, card.syllables);
  const example = sentencesWith(card.hanzi)[0];

  return (
    <div className="flex min-h-[calc(100dvh-4rem)] flex-col px-4 pb-6 pt-2">
      <p className="text-center text-sm text-ink-soft">แตะการ์ดเพื่อพลิกดูคำตอบ</p>
      <button
        key={card.hanzi + queue.length}
        onClick={() => setFlipped((f) => !f)}
        className="card relative mt-4 flex flex-1 flex-col items-center justify-center gap-4 p-6"
        aria-label={flipped ? "ซ่อนคำตอบ" : "พลิกการ์ด"}
      >
        <span className="absolute left-4 top-4 rounded-full bg-gold-tint px-2 py-0.5 text-xs font-semibold text-gold">HSK {card.level}</span>
        <div className="mizige flex items-center justify-center rounded-lg px-6 py-4">
          <Hanzi word={card} pinyin={false} serif colors={flipped ? undefined : false} className={card.hanzi.length > 2 ? "text-6xl" : "text-8xl"} />
        </div>
        {flipped ? (
          <div className="animate-rise text-center">
            <span className="flex items-center justify-center gap-2">
              <ToneLines syllables={card.syllables} />
              <Pinyin word={card} className="text-2xl" />
            </span>
            <p className="mt-2 text-xl font-semibold">{card.meaning}</p>
            {note && <p className="mt-2 text-sm text-ink-soft"><Han text={note} /></p>}
            {example && (
              <p className="mt-4 text-sm text-ink-soft">
                <span className="font-han text-base text-ink" lang="zh-CN">
                  {example.text}
                </span>
                <br />
                {example.meaning}
              </p>
            )}
          </div>
        ) : (
          <p className="text-ink-soft">จำได้ไหมว่าอ่านว่าอะไร แปลว่าอะไร?</p>
        )}
      </button>

      <div className="mt-3 flex min-h-[44px] justify-center">{flipped && <SpeakButton text={card.hanzi} />}</div>

      <div className={cx("mt-4 grid grid-cols-2 gap-3 transition", !flipped && "opacity-50")}>
        <button disabled={!flipped} onClick={() => grade(false)} className="btn border-2 border-bad bg-bad-tint py-4 text-bad disabled:opacity-100">
          <Icon name="refresh" size={20} /> ยังไม่จำ
        </button>
        <button disabled={!flipped} onClick={() => grade(true)} className="btn border-2 border-jade bg-jade-tint py-4 text-jade disabled:opacity-100">
          <Icon name="check" size={20} strokeWidth={3} /> จำได้แล้ว
        </button>
      </div>
    </div>
  );
}
