"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { playCorrect, playWrong } from "@/lib/sound";
import { speak } from "@/lib/speech";
import { useStore } from "@/lib/store";
import { cx, shuffle } from "@/lib/utils";
import type { Word } from "@/lib/words";
import { Icon } from "../icons";
import type { GameProps } from "./types";

const PER_ROUND = 5;

export function MatchGame({ words, count, onProgress, onFinish }: GameProps) {
  const { state, answer } = useStore();
  const rounds = useMemo(() => {
    const n = Math.max(1, Math.min(count, Math.floor(words.length / PER_ROUND)));
    return Array.from({ length: n }, (_, r) => words.slice(r * PER_ROUND, r * PER_ROUND + PER_ROUND));
  }, [words, count]);
  const totalPairs = rounds.reduce((a, r) => a + r.length, 0);

  const [round, setRound] = useState(0);
  const [left, setLeft] = useState<string | null>(null);
  const [right, setRight] = useState<string | null>(null);
  const [matched, setMatched] = useState<Set<string>>(new Set());
  const [bad, setBad] = useState<[string, string] | null>(null);
  const [seconds, setSeconds] = useState(0);
  const missed = useRef(new Set<string>());
  const mistakes = useRef(0);
  const pairsDone = useRef(0);

  const current = rounds[round];
  const leftCol = useMemo(() => shuffle(current), [current]);
  const rightCol = useMemo(() => shuffle(current), [current]);

  useEffect(() => {
    onProgress(0, totalPairs);
    const t = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, [onProgress, totalPairs]);

  // Check a pair once both sides are picked.
  useEffect(() => {
    if (!left || !right) return;
    if (left === right) {
      const firstTime = !missed.current.has(left);
      answer(left, firstTime);
      playCorrect(state.settings.sound);
      const next = new Set(matched).add(left);
      setMatched(next);
      pairsDone.current++;
      onProgress(pairsDone.current, totalPairs);
      setLeft(null);
      setRight(null);
      if (next.size === current.length) {
        setTimeout(() => {
          if (round + 1 < rounds.length) {
            setRound(round + 1);
            setMatched(new Set());
          } else {
            const all = rounds.flat();
            const wrong = all.filter((w) => missed.current.has(w.hanzi));
            const correct = all.length - wrong.length;
            const score = Math.max(0, Math.round(all.length * 20 - seconds - mistakes.current * 5));
            const m = Math.floor(seconds / 60);
            const s = String(seconds % 60).padStart(2, "0");
            onFinish({ correct, total: all.length, xp: all.length * 4, score, wrong, note: `ใช้เวลา ${m}:${s} นาที · จับผิด ${mistakes.current} ครั้ง` });
          }
        }, 450);
      }
    } else {
      missed.current.add(left);
      missed.current.add(right);
      mistakes.current++;
      playWrong(state.settings.sound);
      setBad([left, right]);
      setTimeout(() => {
        setBad(null);
        setLeft(null);
        setRight(null);
      }, 500);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [left, right]);

  const tile = (w: Word, side: "l" | "r") => {
    const sel = side === "l" ? left === w.hanzi : right === w.hanzi;
    const isMatched = matched.has(w.hanzi);
    const isBad = bad && (side === "l" ? bad[0] === w.hanzi : bad[1] === w.hanzi);
    return (
      <button
        key={side + w.hanzi}
        disabled={isMatched || !!bad}
        onClick={() => {
          if (side === "l") {
            setLeft(w.hanzi);
            speak(w.hanzi, state.settings.rate);
          } else setRight(w.hanzi);
        }}
        className={cx(
          "option flex min-h-[4.25rem] items-center justify-center text-center transition",
          side === "l" ? "font-han text-2xl" : "text-sm leading-snug",
          sel && "border-sky bg-sky-tint text-sky shadow-[0_2px_0_var(--sky)]",
          isMatched && "scale-95 border-jade bg-jade-tint text-jade opacity-0",
          isBad && "option-wrong"
        )}
        lang={side === "l" ? "zh-CN" : undefined}
      >
        {side === "l" ? w.hanzi : w.meaning}
      </button>
    );
  };

  const m = Math.floor(seconds / 60);
  const s = String(seconds % 60).padStart(2, "0");

  return (
    <div className="px-4 pb-10 pt-2">
      <div className="flex items-center justify-between text-sm font-semibold text-ink-soft">
        <span>
          รอบ {round + 1}/{rounds.length}
        </span>
        <span className="flex items-center gap-1 tabular-nums">
          ⏱ {m}:{s}
        </span>
      </div>
      <p className="mt-1 text-center text-sm text-ink-soft">แตะคำจีน แล้วแตะความหมายที่ตรงกัน</p>
      <div key={round} className="animate-pop mt-4 grid grid-cols-2 gap-3">
        <div className="grid gap-3">{leftCol.map((w) => tile(w, "l"))}</div>
        <div className="grid gap-3">{rightCol.map((w) => tile(w, "r"))}</div>
      </div>
      {matched.size === current.length && (
        <p className="animate-pop mt-6 flex items-center justify-center gap-2 font-semibold text-jade">
          <Icon name="check" strokeWidth={3} /> ครบรอบแล้ว!
        </p>
      )}
    </div>
  );
}
