"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type HanziWriter from "hanzi-writer";
import { charDataLoader, loadHanziWriter, writerColors } from "@/lib/hanziWriter";
import { toneOf } from "@/lib/pinyin";
import { playCorrect, playWrong } from "@/lib/sound";
import { speak } from "@/lib/speech";
import { useStore } from "@/lib/store";
import { cx } from "@/lib/utils";
import type { Word } from "@/lib/words";
import { Icon } from "../icons";
import { Feedback } from "./Feedback";
import type { GameProps } from "./types";

interface Target {
  char: string;
  syllable: string;
  word: Word;
  index: number;
}

/** Turn words into single characters to write (no repeats). */
function targetsFrom(words: Word[], n: number): Target[] {
  const seen = new Set<string>();
  const out: Target[] = [];
  for (const word of words) {
    word.hanzi.split("").forEach((char, index) => {
      const syllable = word.syllables[index];
      if (seen.has(char) || syllable === "r" || out.length >= n) return;
      seen.add(char);
      out.push({ char, syllable, word, index });
    });
    if (out.length >= n) break;
  }
  return out;
}

const SIZE = 280;

export function WritingGame({ words, count, onProgress, onFinish }: GameProps) {
  const { state, answer } = useStore();
  const targets = useMemo(() => targetsFrom(words, count), [words, count]);
  const total = targets.length;
  const [i, setI] = useState(0);
  const [outline, setOutline] = useState(true);
  const [mistakes, setMistakes] = useState(0);
  const [result, setResult] = useState<"ok" | "bad" | null>(null);
  const [loadError, setLoadError] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const writer = useRef<HanziWriter | null>(null);
  const stats = useRef({ correct: 0, xp: 0, wrong: [] as Word[] });

  const t = targets[i];
  useEffect(() => onProgress(0, total), [onProgress, total]);

  const finishChar = useCallback(
    (ok: boolean) => {
      if (!t) return;
      setResult(ok ? "ok" : "bad");
      onProgress(i + 1, total);
      if (t.word.hanzi.length === 1) answer(t.word.hanzi, ok);
      if (ok) {
        stats.current.correct++;
        stats.current.xp += 12;
        playCorrect(state.settings.sound);
      } else {
        if (!stats.current.wrong.includes(t.word)) stats.current.wrong.push(t.word);
        playWrong(state.settings.sound);
      }
      speak(t.char, state.settings.rate);
    },
    [t, i, total, onProgress, answer, state.settings.sound, state.settings.rate]
  );

  // Create the writing quiz for the current character.
  useEffect(() => {
    const el = box.current;
    if (!el || !t) return;
    let cancelled = false;
    el.innerHTML = "";
    setMistakes(0);
    setResult(null);
    setLoadError(false);
    loadHanziWriter().then((HW) => {
      if (cancelled) return;
      const w = HW.create(el, t.char, {
        width: SIZE,
        height: SIZE,
        padding: 12,
        showCharacter: false,
        showOutline: outline,
        showHintAfterMisses: 3,
        highlightOnComplete: true,
        drawingWidth: 22,
        ...writerColors(),
        charDataLoader,
        onLoadCharDataError: () => !cancelled && setLoadError(true),
      });
      writer.current = w;
      w.quiz({
        onMistake: (s) => setMistakes(s.totalMistakes),
        onComplete: ({ totalMistakes }) => {
          if (cancelled) return;
          setMistakes(totalMistakes);
          finishChar(totalMistakes <= 3);
        },
      });
    });
    return () => {
      cancelled = true;
      writer.current?.cancelQuiz();
      writer.current = null;
    };
    // outline is applied live below, so it is not a dependency here
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [i, t]);

  useEffect(() => {
    if (!writer.current) return;
    if (outline) writer.current.showOutline();
    else writer.current.hideOutline();
  }, [outline]);

  const giveUp = () => {
    if (!writer.current || result) return;
    writer.current.cancelQuiz();
    writer.current.showCharacter();
    void writer.current.animateCharacter();
    finishChar(false);
  };

  const next = useCallback(() => {
    if (i + 1 >= total) {
      const s = stats.current;
      onFinish({ correct: s.correct, total, xp: s.xp, score: s.correct * 10, wrong: s.wrong, note: "เขียนผิดไม่เกิน 3 ขีดถือว่าผ่าน" });
      return;
    }
    setI(i + 1);
  }, [i, total, onFinish]);

  if (!t) return null;
  const tone = toneOf(t.syllable);

  return (
    <div className="px-4 pb-52 pt-2">
      <div key={i} className="animate-pop text-center">
        <p className="text-3xl font-semibold" style={{ color: `var(--tone-${tone})` }}>
          {t.syllable}
        </p>
        <p className="mt-1 text-ink-soft">
          {t.word.hanzi.length > 1 ? (
            <>
              ใน{" "}
              <span className="font-han text-lg text-ink" lang="zh-CN">
                {t.word.hanzi.split("").map((c, n) => (n === t.index ? <span key={n} className="text-brand">＿</span> : <span key={n}>{c}</span>))}
              </span>{" "}
              ({t.word.pinyin}) · {t.word.meaning}
            </>
          ) : (
            t.word.meaning
          )}
        </p>
      </div>

      <div className="mt-5 flex justify-center">
        <div className="tianzige relative rounded-2xl border-2 border-line bg-surface" style={{ width: SIZE, height: SIZE, touchAction: "none" }}>
          <div
            className="pointer-events-none absolute inset-0"
            style={{
              backgroundImage: "linear-gradient(45deg, transparent calc(50% - .5px), var(--line) 50%, transparent calc(50% + .5px)), linear-gradient(-45deg, transparent calc(50% - .5px), var(--line) 50%, transparent calc(50% + .5px))",
              opacity: 0.6,
            }}
          />
          <div ref={box} className="absolute inset-0" />
          {loadError && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 p-6 text-center text-sm text-ink-soft">
              <span className="font-hanserif text-7xl text-ink">{t.char}</span>
              ต้องเชื่อมต่ออินเทอร์เน็ตเพื่อโหลดข้อมูลลำดับขีด
            </div>
          )}
        </div>
      </div>

      <div className="mt-3 flex items-center justify-center gap-4 text-sm">
        <span className={cx("font-medium", mistakes > 3 ? "text-bad" : "text-ink-soft")}>เขียนผิด {mistakes} ขีด</span>
        <button onClick={() => speak(t.char, state.settings.rate)} className="flex items-center gap-1 font-medium text-brand">
          <Icon name="volume" size={16} /> ฟัง
        </button>
      </div>

      {!result && (
        <div className="pb-safe fixed inset-x-0 bottom-0 z-20 border-t border-line bg-paper">
          <div className="mx-auto grid max-w-lg grid-cols-2 gap-2 px-4 py-3">
            <button onClick={() => setOutline((o) => !o)} className={cx("btn-ghost", outline && "border-sky text-sky")}>
              <Icon name="eye" size={20} /> {outline ? "ซ่อนเส้นนำ" : "แสดงเส้นนำ"}
            </button>
            <button onClick={loadError ? () => finishChar(false) : giveUp} className="btn-ghost">
              <Icon name="skip" size={20} /> ดูเฉลย
            </button>
          </div>
        </div>
      )}

      {result && (
        <Feedback correct={result === "ok"} onNext={next} nextLabel={i + 1 >= total ? "ดูผลลัพธ์" : "ต่อไป"}>
          <span className="flex items-center gap-2">
            <span className="font-han text-2xl">{t.char}</span>
            <span style={{ color: `var(--tone-${tone})` }}>{t.syllable}</span>
            {result === "ok" && mistakes === 0 && <span className="text-sm text-jade">เขียนถูกทุกขีด!</span>}
          </span>
        </Feedback>
      )}
    </div>
  );
}
