"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { distractors, lookalikeWords, poolFor } from "@/lib/games";
import { confusable } from "@/lib/parts";
import { joinSyllables, toneNote, toneVariants } from "@/lib/pinyin";
import { playCorrect, playWrong } from "@/lib/sound";
import { speak, useVoiceStatus } from "@/lib/speech";
import { useStore, type AppState } from "@/lib/store";
import { cx, shuffle } from "@/lib/utils";
import { WORDS, type Word } from "@/lib/words";
import { Han, LookalikePair } from "../CharParts";
import { Hanzi, Pinyin } from "../Hanzi";
import { Icon } from "../icons";
import { SpeakButton } from "../SpeakButton";
import { ToneLines } from "../ToneLine";
import { Feedback } from "./Feedback";
import type { GameProps } from "./types";

export type QuizMode = "meaning" | "reverse" | "listening" | "pinyin";

interface Option {
  key: string;
  label: string;
  word?: Word;
  syllables?: string[];
}

interface Question {
  word: Word;
  options: Option[];
  answer: string;
}

function buildQuestion(word: Word, mode: QuizMode, pool: Word[], state: AppState): Question {
  if (mode === "pinyin") {
    const real = word.syllables.map((s) => s.toLowerCase());
    const options = [real, ...toneVariants(word.hanzi, word.syllables, 3)].map((syllables) => ({ key: joinSyllables(syllables), label: joinSyllables(syllables), syllables }));
    return { word, answer: joinSyllables(real), options: shuffle(options) };
  }
  // Use the game's pool for distractors when it's big enough, else the whole dictionary.
  const others = distractors(word, 3, pool.length >= 8 ? pool : WORDS, { first: mode === "reverse" ? lookalikeWords(word, poolFor("learned", state)) : [] });
  const all = shuffle([word, ...others]);
  const label = (w: Word) => (mode === "meaning" ? w.meaning : w.hanzi);
  return { word, answer: word.hanzi, options: all.map((w) => ({ key: w.hanzi, label: label(w), word: w })) };
}

const PROMPT: Record<QuizMode, string> = {
  meaning: "คำนี้แปลว่าอะไร?",
  reverse: "คำไหนมีความหมายนี้?",
  listening: "ฟังแล้วเลือกคำที่ได้ยิน",
  pinyin: "คำนี้อ่านว่าอย่างไร?",
};

export function ChoiceQuiz({ mode, words, count, onProgress, onFinish }: GameProps & { mode: QuizMode }) {
  const { state, answer } = useStore();
  const total = Math.min(count, words.length);
  // Answers change the progress; the questions of this round stay as they were.
  const atStart = useRef(state);
  const questions = useMemo(() => words.slice(0, total).map((w) => buildQuestion(w, mode, words, atStart.current)), [words, total, mode]);
  const [i, setI] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [combo, setCombo] = useState(0);
  const silent = useVoiceStatus() === "none";
  const stats = useRef({ correct: 0, xp: 0, wrong: [] as Word[] });

  const q = questions[i];
  const done = picked !== null;
  const isRight = picked === q?.answer;

  // Auto-play the audio for listening questions.
  useEffect(() => {
    if (mode === "listening" && q) {
      const t = setTimeout(() => speak(q.word.hanzi, state.settings.rate), 250);
      return () => clearTimeout(t);
    }
  }, [i, mode, q, state.settings.rate]);

  const choose = useCallback(
    (key: string) => {
      if (done || !q) return;
      const right = key === q.answer;
      setPicked(key);
      answer(q.word.hanzi, right);
      if (right) {
        const nextCombo = combo + 1;
        setCombo(nextCombo);
        stats.current.correct++;
        stats.current.xp += 10 + Math.min(nextCombo - 1, 5) * 2;
        playCorrect(state.settings.sound);
      } else {
        setCombo(0);
        stats.current.wrong.push(q.word);
        playWrong(state.settings.sound);
      }
      if (mode !== "listening") setTimeout(() => speak(q.word.hanzi, state.settings.rate), 150);
      onProgress(i + 1, total);
    },
    [done, q, answer, combo, state.settings.sound, state.settings.rate, mode, onProgress, i, total]
  );

  const next = useCallback(() => {
    if (i + 1 >= total) {
      const s = stats.current;
      onFinish({ correct: s.correct, total, xp: s.xp, score: s.correct * 10, wrong: s.wrong });
      return;
    }
    setI(i + 1);
    setPicked(null);
  }, [i, total, onFinish]);

  // Keyboard: 1–4 to answer, Enter to continue.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!q) return;
      if (!done && /^[1-4]$/.test(e.key)) choose(q.options[Number(e.key) - 1]?.key ?? "");
      else if (done && e.key === "Enter" && !(e.target as HTMLElement).closest?.("button, a")) {
        e.preventDefault();
        next(); // a focused button already handles Enter itself
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [q, done, choose, next]);

  useEffect(() => onProgress(0, total), [onProgress, total]);

  if (!q) return null;
  const hanziOptions = mode === "reverse" || mode === "listening";
  const pickedOption = q.options.find((o) => o.key === picked);
  const alike = mode === "reverse" && done && !isRight && pickedOption?.word ? confusable(q.word, pickedOption.word) : null;
  const note = mode === "pinyin" && done ? toneNote(q.word.hanzi, q.word.syllables) : null;

  return (
    <div className="px-4 pb-72 pt-2">
      <div className="flex items-center justify-between">
        <p className="font-semibold text-ink-soft">{PROMPT[mode]}</p>
        {combo >= 2 && (
          <span key={combo} className="flex items-center gap-1 text-sm font-bold text-gold">
            <Icon name="flame" size={15} fill="currentColor" strokeWidth={0} /> ถูกติดกัน {combo} ข้อ
          </span>
        )}
      </div>

      {/* Prompt */}
      <div key={i} className="mizige mt-3 flex min-h-[11rem] flex-col items-center justify-center gap-2 rounded-lg p-5 text-center">
        {mode === "meaning" && (
          <>
            <Hanzi word={q.word} pinyin={done ? true : undefined} serif className="text-6xl" />
            {done && <SpeakButton text={q.word.hanzi} size="sm" />}
          </>
        )}
        {mode === "pinyin" && (
          <>
            <Hanzi word={q.word} pinyin={false} serif className="text-6xl" colors={done ? undefined : false} />
            <p className="text-ink-soft">{q.word.meaning}</p>
            {!silent && <SpeakButton text={q.word.hanzi} label="ฟังเสียงก่อนตอบ" />}
          </>
        )}
        {mode === "reverse" && (
          <>
            <p className="text-2xl font-semibold">{q.word.meaning}</p>
            {done && (
              <p className="text-ink-soft">
                <span className="font-han text-xl text-ink" lang="zh-CN">{q.word.hanzi}</span> · <Pinyin word={q.word} />
              </p>
            )}
          </>
        )}
        {mode === "listening" && (
          <>
            {silent ? (
              <>
                <p className="text-4xl font-semibold">
                  <Pinyin word={q.word} />
                </p>
                <p className="text-sm text-ink-soft">เครื่องนี้ไม่มีเสียงภาษาจีน จึงแสดงคำอ่านแทน</p>
              </>
            ) : (
              <>
                <button
                  onClick={() => speak(q.word.hanzi, state.settings.rate)}
                  className="flex h-24 w-24 items-center justify-center rounded-full bg-sky text-paper active:translate-y-0.5"
                  aria-label="ฟังอีกครั้ง"
                >
                  <Icon name="volume" size={44} />
                </button>
                <button onClick={() => speak(q.word.hanzi, 0.55)} className="min-h-[44px] rounded-full bg-surface px-4 text-sm font-medium text-sky">
                  ฟังช้า ๆ
                </button>
              </>
            )}
            {done && (
              <p className="text-ink-soft">
                <Pinyin word={q.word} /> · {q.word.meaning}
              </p>
            )}
          </>
        )}
      </div>

      {/* Options */}
      <div className={cx("mt-5 grid gap-3", hanziOptions ? "grid-cols-2" : "grid-cols-1")}>
        {q.options.map((o, n) => {
          const state_ = !done ? "" : o.key === q.answer ? "option-right" : o.key === picked ? "option-wrong" : "opacity-50";
          return (
            <button key={o.key} onClick={() => choose(o.key)} disabled={done} className={cx("option flex items-center gap-3", state_, hanziOptions && "flex-col justify-center py-5 text-center")}>
              {!hanziOptions && (
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-line text-xs text-ink-soft">{n + 1}</span>
              )}
              {hanziOptions ? (
                <>
                  <span className="font-han text-3xl" lang="zh-CN">
                    {o.label}
                  </span>
                  {done && o.word && <span className="text-xs text-ink-soft">{o.word.pinyin}</span>}
                </>
              ) : (
                <>
                  <span className={cx("flex-1", mode === "pinyin" && "text-xl")}>{o.label}</span>
                  {o.syllables && <ToneLines syllables={o.syllables} />}
                </>
              )}
            </button>
          );
        })}
      </div>

      {done && (
        <Feedback correct={isRight} onNext={next} nextLabel={i + 1 >= total ? "ดูผลลัพธ์" : "ต่อไป"}>
          <span className="flex flex-wrap items-center gap-x-2">
            <span className="font-han text-xl" lang="zh-CN">
              {q.word.hanzi}
            </span>
            <Pinyin word={q.word} />
            <span className="text-ink-soft">— {q.word.meaning}</span>
          </span>
          {mode === "pinyin" && !isRight && pickedOption?.syllables && (
            <span className="mt-2 grid grid-cols-2 gap-2 text-sm">
              {[
                { l: "ที่เลือก", syl: pickedOption.syllables, key: pickedOption.label },
                { l: "ที่ถูก", syl: q.word.syllables, key: q.answer },
              ].map((x) => (
                <span key={x.l} className="flex flex-col gap-1 rounded-xl bg-surface p-2">
                  <span className="text-ink-soft">
                    {x.l} <b className="text-ink">{x.key}</b>
                  </span>
                  <ToneLines syllables={x.syl} width={40} draw />
                </span>
              ))}
            </span>
          )}
          {alike && (
            <div className="mt-2">
              <LookalikePair chars={[alike.b, alike.a]} note={alike.note} />
            </div>
          )}
          {note && <span className="mt-2 block text-sm text-ink-soft"><Han text={note} /></span>}
        </Feedback>
      )}
    </div>
  );
}
