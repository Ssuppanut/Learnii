"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { playCorrect, playWrong } from "@/lib/sound";
import { speak } from "@/lib/speech";
import { useStore } from "@/lib/store";
import { cx, sample, shuffle } from "@/lib/utils";
import { SENTENCE_LIST, WORD_MAP, isCorrectOrder, type Sentence, type Word } from "@/lib/words";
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
  // Make sure the shuffled order isn't already an answer.
  for (let k = 0; k < 20 && isCorrectOrder(s, order.map((t) => t.text)); k++) order = shuffle(order);
  return order;
}

interface Props extends GameProps {
  /** Ask about these instead of a random set. */
  only?: Sentence[];
  title?: string;
  lastLabel?: string;
}

export function SentenceGame({ count, level, onProgress, onFinish, only, title = "เรียงคำให้เป็นประโยค", lastLabel = "ดูผลลัพธ์" }: Props) {
  const { state, teachFirst, practice } = useStore();
  const sentences = useMemo(() => {
    if (only) return only;
    const pool = SENTENCE_LIST.filter((s) => level === null || s.level === level);
    return sample(pool, Math.min(count, pool.length));
  }, [count, level, only]);
  const total = sentences.length;

  const [i, setI] = useState(0);
  const [bank, setBank] = useState<Tile[]>(() => tilesFor(sentences[0]));
  const [line, setLine] = useState<Tile[]>([]);
  const [checked, setChecked] = useState<boolean | null>(null);
  const stats = useRef({ correct: 0, wrong: [] as Word[], xp: 0 });

  const s = sentences[i];
  useEffect(() => onProgress(0, total), [onProgress, total]);

  const check = useCallback(() => {
    const ok = isCorrectOrder(s, line.map((t) => t.text));
    setChecked(ok);
    onProgress(i + 1, total);
    // The Thai meaning is on screen, so this is practice with the words, not a memory test.
    const entries = s.words.map((w) => WORD_MAP.get(w)).filter((w): w is Word => !!w && w.hanzi.length > 1);
    entries.forEach((w) => practice(w.hanzi, ok));
    if (ok) {
      stats.current.correct++;
      stats.current.xp += 15;
      playCorrect(state.settings.sound);
    } else {
      playWrong(state.settings.sound);
      for (const w of entries) if (!stats.current.wrong.includes(w)) stats.current.wrong.push(w);
    }
    setTimeout(() => speak(s.text, state.settings.rate), 200);
  }, [line, s, i, total, onProgress, practice, state.settings.sound, state.settings.rate]);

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
      // A focused button (word tile, check, exit) handles Enter itself.
      if (e.key !== "Enter" || (e.target as HTMLElement).closest?.("button, a, summary")) return;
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
  const usual = checked && line.map((t) => t.text).join(" ") !== s.words.join(" ");
  const glossary = Array.from(new Set(s.words)).map((w) => WORD_MAP.get(w)).filter((w): w is Word => !!w);
  const hasEndPunct = /[。？！?!]/.test(endPunct);

  return (
    <div className="px-4 pb-56 pt-2">
      <p className="font-semibold text-ink-soft">{title}</p>
      <p key={i} className="mt-2 text-xl font-semibold leading-snug">
        {s.meaning}
      </p>
      <details key={`g${i}`} open={teachFirst || undefined} className="group mt-1 text-sm">
        <summary className="inline-flex min-h-[44px] cursor-pointer list-none items-center gap-1 font-medium text-sky [&::-webkit-details-marker]:hidden">
          คำแปลทีละคำ <Icon name="right" size={15} className="transition-transform group-open:rotate-90" />
        </summary>
        <ul className="flex flex-wrap gap-x-4 gap-y-1 pb-1 text-ink-soft">
          {glossary.map((w) => (
            <li key={w.hanzi}>
              <span className="font-han text-base text-ink" lang="zh-CN">
                {w.hanzi}
              </span>{" "}
              {w.pinyin} · {w.meaning}
            </li>
          ))}
        </ul>
      </details>

      {/* Answer line */}
      <div
        className={cx(
          "mt-3 flex min-h-[7.5rem] flex-wrap content-start items-start gap-2 rounded-2xl border-2 border-dashed p-3",
          checked === true ? "border-jade bg-jade-tint" : checked === false ? "border-bad bg-bad-tint" : "border-line"
        )}
      >
        {line.length === 0 && <span className="m-auto text-sm text-ink-soft">แตะคำด้านล่างเพื่อเรียงประโยค</span>}
        {line.map((t) => (
          <button
            key={t.id}
            disabled={locked}
            onClick={() => {
              setLine(line.filter((x) => x.id !== t.id));
              setBank([...bank, t]);
            }}
            className="min-h-[44px] min-w-[44px] rounded-xl border-2 border-line bg-surface px-3 py-2 font-han text-2xl"
            lang="zh-CN"
          >
            {t.text}
          </button>
        ))}
        {line.length > 0 && hasEndPunct && bank.length === 0 && <span className="self-end pb-2 font-han text-2xl text-ink-soft" lang="zh-CN">{endPunct}</span>}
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
            className="min-h-[44px] min-w-[44px] rounded-xl border-2 border-line bg-surface px-3 py-2 font-han text-2xl active:translate-y-0.5"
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
        <Feedback correct={!!checked} title={checked ? undefined : "ยังไม่ตรงกับลำดับที่ใช้ทั่วไป"} onNext={next} nextLabel={i + 1 >= total ? lastLabel : "ต่อไป"}>
          <div className="flex items-start gap-2">
            <div className="flex-1">
              {usual && <p className="text-sm text-ink-soft">เรียงแบบที่ตอบก็ถูก อีกแบบที่ใช้กันคือ</p>}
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
