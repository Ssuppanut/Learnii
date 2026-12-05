"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { speak } from "@/lib/speech";
import { useStore } from "@/lib/store";
import { cx } from "@/lib/utils";
import { sentencesWith, type Word } from "@/lib/words";
import { Hanzi, Pinyin } from "../Hanzi";
import { Icon } from "../icons";
import { SpeakButton } from "../SpeakButton";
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
        onFinish({ correct, total, xp: total * 5, score: correct * 10, wrong, note: "การ์ดที่ยังจำไม่ได้จะถูกนำมาทบทวนเร็วขึ้น" });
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
      if (e.key === " " || e.key === "Enter") {
        e.preventDefault();
        setFlipped((f) => !f);
      } else if (flipped && (e.key === "ArrowLeft" || e.key === "1")) grade(false);
      else if (flipped && (e.key === "ArrowRight" || e.key === "2")) grade(true);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [flipped, grade]);

  if (!card) return null;
  const example = sentencesWith(card.hanzi)[0];

  return (
    <div className="flex min-h-[calc(100dvh-4rem)] flex-col px-4 pb-6 pt-2">
      <p className="text-center text-sm text-ink-soft">แตะการ์ดเพื่อพลิกดูคำตอบ</p>
      <button
        key={card.hanzi + queue.length}
        onClick={() => setFlipped((f) => !f)}
        className="animate-pop card relative mt-4 flex flex-1 flex-col items-center justify-center gap-4 p-6 shadow-[0_6px_0_var(--line)]"
        aria-label={flipped ? "ซ่อนคำตอบ" : "พลิกการ์ด"}
      >
        <span className="absolute left-4 top-4 rounded-full bg-gold-tint px-2 py-0.5 text-xs font-semibold text-gold">HSK {card.level}</span>
        <div className="tianzige flex items-center justify-center rounded-2xl px-6 py-4">
          <Hanzi word={card} pinyin={false} serif colors={flipped} className={card.hanzi.length > 2 ? "text-6xl" : "text-8xl"} />
        </div>
        {flipped ? (
          <div className="animate-rise text-center">
            <Pinyin word={card} className="text-2xl" />
            <p className="mt-2 text-xl font-semibold">{card.meaning}</p>
            {example && (
              <p className="mt-4 text-sm text-ink-soft">
                <span className="font-han text-base text-ink">{example.text}</span>
                <br />
                {example.meaning}
              </p>
            )}
          </div>
        ) : (
          <p className="text-ink-faint">จำได้ไหมว่าอ่านว่าอะไร แปลว่าอะไร?</p>
        )}
      </button>

      <div className="mt-5 flex justify-center">{flipped && <SpeakButton text={card.hanzi} />}</div>

      <div className={cx("mt-4 grid grid-cols-2 gap-3 transition", !flipped && "pointer-events-none opacity-40")}>
        <button onClick={() => grade(false)} className="btn border-2 border-bad bg-bad-tint py-4 text-bad">
          <Icon name="refresh" size={20} /> ยังไม่จำ
        </button>
        <button onClick={() => grade(true)} className="btn border-2 border-jade bg-jade-tint py-4 text-jade">
          <Icon name="check" size={20} strokeWidth={3} /> จำได้แล้ว
        </button>
      </div>
    </div>
  );
}
