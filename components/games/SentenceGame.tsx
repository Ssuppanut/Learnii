"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { playCorrect, playWrong } from "@/lib/sound";
import { speak } from "@/lib/speech";
import { useStore } from "@/lib/store";
import { cx, sample, shuffle } from "@/lib/utils";
import { SENTENCE_LIST, WORD_MAP, type Sentence, type Word } from "@/lib/words";
import { Icon } from "../icons";
import { SpeakButton } from "../SpeakButton";
import { Feedback } from "./Feedback";
import type { GameProps } from "./types";

interface Tile {
  id: number;
  text: string;
}

function tilesFor(s: Sentence): Tile[] {
  let order = shuffle(s.words.map((text, id) => ({ id, text })));
  // Make sure the shuffled order isn't already the answer.
  for (let k = 0; k < 5 && order.map((t) => t.text).join("") === s.words.join(""); k++) order = shuffle(order);
  return order;
}

export function SentenceGame({ count, level, onProgress, onFinish }: GameProps) {
  const { state } = useStore();
  const sentences = useMemo(() => {
    const pool = SENTENCE_LIST.filter((s) => level === null || s.level === level);
    return sample(pool, Math.min(count, pool.length));
  }, [count, level]);
  const total = sentences.length;

  const [i, setI] = useState(0);
  const [bank, setBank] = useState<Tile[]>(() => tilesFor(sentences[0]));
  const [line, setLine] = useState<Tile[]>([]);
  const [checked, setChecked] = useState<boolean | null>(null);
  const stats = useRef({ correct: 0, wrong: [] as Word[], xp: 0 });

  const s = sentences[i];
  useEffect(() => onProgress(0, total), [onProgress, total]);

  const check = useCallback(() => {
    const ok = line.map((t) => t.text).join("") === s.words.join("");
    setChecked(ok);
    onProgress(i + 1, total);
    if (ok) {
      stats.current.correct++;
      stats.current.xp += 15;
      playCorrect(state.settings.sound);
    } else {
      playWrong(state.settings.sound);
      // Words of a missed sentence go to the review list (when they're dictionary words).
      for (const w of s.words) {
        const entry = WORD_MAP.get(w);
        if (entry && !stats.current.wrong.includes(entry) && entry.hanzi.length > 1) stats.current.wrong.push(entry);
      }
    }
    setTimeout(() => speak(s.text, state.settings.rate), 200);
  }, [line, s, i, total, onProgress, state.settings.sound, state.settings.rate]);

  const next = useCallback(() => {
    if (i + 1 >= total) {
      const st = stats.current;
      onFinish({ correct: st.correct, total, xp: st.xp, score: st.correct * 10, wrong: st.wrong });
      return;
    }
    setI(i + 1);
    setBank(tilesFor(sentences[i + 1]));
    setLine([]);
    setChecked(null);
  }, [i, total, sentences, onFinish]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Enter") return;
      e.preventDefault();
      if (checked !== null) next();
      else if (bank.length === 0) check();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [checked, bank.length, next, check]);

  if (!s) return null;
  const locked = checked !== null;
  const endPunct = s.tokens[s.tokens.length - 1];
  const hasEndPunct = /[。？！?!]/.test(endPunct);

  return (
    <div className="px-4 pb-56 pt-2">
      <p className="font-semibold text-ink-soft">เรียงคำให้เป็นประโยค</p>
      <div key={i} className="animate-pop card mt-4 flex items-start gap-3 p-4">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-jade-tint text-jade">
          <Icon name="blocks" size={20} />
        </span>
        <p className="text-lg font-semibold leading-snug">{s.meaning}</p>
      </div>

      {/* Answer line */}
      <div
        className={cx(
          "mt-5 flex min-h-[7.5rem] flex-wrap content-start items-start gap-2 rounded-2xl border-2 border-dashed p-3",
          checked === true ? "border-jade bg-jade-tint" : checked === false ? "border-bad bg-bad-tint" : "border-line"
        )}
      >
        {line.length === 0 && <span className="m-auto text-sm text-ink-faint">แตะคำด้านล่างเพื่อเรียงประโยค</span>}
        {line.map((t) => (
          <button
            key={t.id}
            disabled={locked}
            onClick={() => {
              setLine(line.filter((x) => x.id !== t.id));
              setBank([...bank, t]);
            }}
            className="animate-pop rounded-xl border-2 border-line bg-surface px-3 py-2 font-han text-2xl shadow-[0_2px_0_var(--line)]"
            lang="zh-CN"
          >
            {t.text}
          </button>
        ))}
        {line.length > 0 && hasEndPunct && bank.length === 0 && <span className="self-end pb-2 font-han text-2xl text-ink-faint">{endPunct}</span>}
      </div>

      {/* Word bank */}
      <div className="mt-5 flex min-h-[4rem] flex-wrap justify-center gap-2">
        {bank.map((t) => (
          <button
            key={t.id}
            disabled={locked}
            onClick={() => {
              setBank(bank.filter((x) => x.id !== t.id));
              setLine([...line, t]);
              speak(t.text, state.settings.rate);
            }}
            className="rounded-xl border-2 border-line bg-surface px-3 py-2 font-han text-2xl shadow-[0_3px_0_var(--line)] active:translate-y-0.5 active:shadow-none"
            lang="zh-CN"
          >
            {t.text}
          </button>
        ))}
      </div>

      {!locked && (
        <div className="pb-safe fixed inset-x-0 bottom-0 z-20 border-t border-line bg-paper">
          <div className="mx-auto grid max-w-lg grid-cols-[auto_1fr] gap-2 px-4 py-3">
            <button
              onClick={() => {
                setBank(tilesFor(s));
                setLine([]);
              }}
              className="btn-ghost"
              aria-label="เริ่มเรียงใหม่"
            >
              <Icon name="refresh" size={20} />
            </button>
            <button onClick={check} disabled={bank.length > 0} className="btn-primary">
              ตรวจคำตอบ
            </button>
          </div>
        </div>
      )}

      {locked && (
        <Feedback correct={!!checked} onNext={next} nextLabel={i + 1 >= total ? "ดูผลลัพธ์" : "ต่อไป"}>
          <div className="flex items-start gap-2">
            <div className="flex-1">
              <p className="font-han text-xl" lang="zh-CN">
                {s.text}
              </p>
              <p className="text-sm text-ink-soft">{s.pinyin}</p>
            </div>
            <SpeakButton text={s.text} size="sm" />
          </div>
        </Feedback>
      )}
    </div>
  );
}
