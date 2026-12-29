"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { toneOf } from "@/lib/pinyin";
import { playCorrect, playWrong } from "@/lib/sound";
import { speak } from "@/lib/speech";
import { useStore } from "@/lib/store";
import { strokeCount } from "@/lib/strokes";
import { cx } from "@/lib/utils";
import type { Word } from "@/lib/words";
import { CharPad, type Guide, type PadHandle } from "../CharPad";
import { Icon } from "../icons";
import { SpeakButton } from "../SpeakButton";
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

const STEPS: { guide: Guide; label: string; hint: string }[] = [
  { guide: "full", label: "ลอกตาม", hint: "เขียนทับเส้นจางทีละขีด" },
  { guide: "flash", label: "ดูแล้วจำ", hint: "เส้นจะหายไปในอีกครู่ จำให้ได้แล้วเขียน" },
  { guide: "none", label: "เขียนเอง", hint: "เขียนจากความจำ ครั้งนี้ครั้งเดียวที่นับผล" },
];
const RECALL = 2;
/** Written correctly this many times before: go straight to writing from memory. */
const KNOWN_AFTER = 3;

const SIZE = 280;

export function WritingGame({ words, count, onProgress, onFinish }: GameProps) {
  const { state, answer, wroteChar } = useStore();
  const targets = useMemo(() => targetsFrom(words, count), [words, count]);
  const total = targets.length;
  const firstStep = (t?: Target) => (t && (state.chars[t.char] ?? 0) >= KNOWN_AFTER ? RECALL : 0);
  const [i, setI] = useState(0);
  const [step, setStep] = useState(() => firstStep(targets[0]));
  const [mistakes, setMistakes] = useState(0);
  const [result, setResult] = useState<"ok" | "helped" | "bad" | null>(null);
  const [loadError, setLoadError] = useState(false);
  const pad = useRef<PadHandle>(null);
  const stats = useRef({ correct: 0, xp: 0, wrong: [] as Word[] });
  const timer = useRef(0);

  const t = targets[i];
  const allowed = t ? Math.max(2, Math.round(strokeCount(t.char) / 4)) : 2;
  useEffect(() => onProgress(0, total), [onProgress, total]);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const finishChar = useCallback(
    (r: "ok" | "helped" | "bad") => {
      if (!t) return;
      setResult(r);
      onProgress(i + 1, total);
      answer(t.word.hanzi, r === "ok");
      if (r === "ok") {
        stats.current.correct++;
        stats.current.xp += 12;
        playCorrect(state.settings.sound);
      } else {
        if (!stats.current.wrong.includes(t.word)) stats.current.wrong.push(t.word);
        playWrong(state.settings.sound);
      }
      // Whole word, because one character can have several readings (觉 in 睡觉 and 觉得).
      speak(t.word.hanzi, state.settings.rate);
    },
    [t, i, total, onProgress, answer, state.settings.sound, state.settings.rate]
  );

  const onDone = (r: { mistakes: number; helped: boolean }) => {
    setMistakes(r.mistakes);
    if (r.mistakes <= allowed) wroteChar(t.char);
    if (step < RECALL) {
      playCorrect(state.settings.sound);
      timer.current = window.setTimeout(() => {
        setMistakes(0);
        setStep(step + 1);
      }, 700);
    } else finishChar(r.mistakes > allowed ? "bad" : r.helped ? "helped" : "ok");
  };

  const next = () => {
    if (i + 1 >= total) {
      const s = stats.current;
      onFinish({ correct: s.correct, total, xp: s.xp, score: s.correct * 10, wrong: s.wrong, active: s.correct > 0, note: "นับเฉพาะตัวที่เขียนเองได้โดยไม่ดูเส้นนำ" });
      return;
    }
    setI(i + 1);
    setStep(firstStep(targets[i + 1]));
    setMistakes(0);
    setResult(null);
    setLoadError(false);
  };

  if (!t) return null;
  const tone = toneOf(t.syllable);
  const hidden = step === RECALL && !result;

  return (
    <div className="px-4 pb-56 pt-2">
      <ol className="grid grid-cols-3 gap-2 text-center text-xs font-medium">
        {STEPS.map((s, n) => (
          <li key={s.label} aria-current={n === step ? "step" : undefined} className={cx("border-t-[3px] pt-1.5", n === step ? "border-brand font-semibold text-ink" : n < step ? "border-jade text-ink-soft" : "border-line text-ink-soft")}>
            {s.label}
          </li>
        ))}
      </ol>
      <div key={`${i}-${step}`} className="mt-4 text-center">
        <p className="text-3xl font-semibold" style={{ color: `var(--tone-${tone})` }}>
          {t.syllable}
        </p>
        <p className="mt-1 text-ink-soft">
          {t.word.hanzi.length > 1 && (
            <>
              ใน{" "}
              <span className="font-han text-lg text-ink" lang="zh-CN">
                {t.word.hanzi.split("").map((c, n) => (
                  <span key={n} className={n === t.index ? "text-brand" : undefined}>
                    {n === t.index && hidden ? "＿" : c}
                  </span>
                ))}
              </span>{" "}
              ({t.word.pinyin}) ·{" "}
            </>
          )}
          {t.word.meaning}
        </p>
      </div>

      <div className="mt-4 flex justify-center">
        <CharPad key={`${i}-${step}`} ref={pad} char={t.char} size={SIZE} guide={STEPS[step].guide} demo={step === 0} onMistake={setMistakes} onDone={onDone} onLoadError={() => setLoadError(true)} />
      </div>
      <div className="mt-1 flex items-center justify-center gap-2 text-sm text-ink-soft">
        <span className={cx(mistakes > allowed && "font-semibold text-bad")}>{mistakes > 0 ? `เขียนผิด ${mistakes} ครั้ง (ผ่านได้ไม่เกิน ${allowed})` : STEPS[step].hint}</span>
        <SpeakButton text={t.word.hanzi} size="sm" />
      </div>

      {!result && (
        <div className="pb-safe fixed inset-x-0 bottom-0 z-20 border-t border-line bg-paper">
          <div className="mx-auto grid max-w-lg grid-cols-2 gap-2 px-4 py-3">
            {loadError ? (
              <button
                onClick={() => {
                  onProgress(i + 1, total);
                  next();
                }}
                className="btn-ghost col-span-2"
              >
                <Icon name="skip" size={20} /> ข้ามตัวนี้
              </button>
            ) : step < RECALL ? (
              <button
                onClick={() => {
                  window.clearTimeout(timer.current);
                  setMistakes(0);
                  setStep(RECALL);
                }}
                className="btn-ghost col-span-2"
              >
                <Icon name="skip" size={20} /> จำได้แล้ว ข้ามไปเขียนเอง
              </button>
            ) : (
              <>
                <button onClick={() => pad.current?.help()} className="btn-ghost">
                  <Icon name="bulb" size={20} /> ขอเส้นนำ
                </button>
                <button
                  onClick={() => {
                    pad.current?.showAnswer();
                    finishChar("bad");
                  }}
                  className="btn-ghost"
                >
                  <Icon name="skip" size={20} /> ดูเฉลย
                </button>
              </>
            )}
          </div>
        </div>
      )}

      {result && (
        <Feedback correct={result === "ok"} title={result === "helped" ? "เขียนครบแล้ว แต่ใช้เส้นนำ" : undefined} onNext={next} nextLabel={i + 1 >= total ? "ดูผลลัพธ์" : "ต่อไป"}>
          <span className="flex items-center gap-2">
            <span className="font-han text-2xl" lang="zh-CN">
              {t.char}
            </span>
            <span style={{ color: `var(--tone-${tone})` }}>{t.syllable}</span>
            <span className="text-sm text-ink-soft">{result === "ok" ? (mistakes === 0 ? "เขียนถูกทุกขีด" : "ผ่าน") : "จะกลับมาให้ทบทวนอีกครั้ง"}</span>
          </span>
        </Feedback>
      )}
    </div>
  );
}
