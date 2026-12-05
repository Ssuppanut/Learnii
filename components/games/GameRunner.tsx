"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { GAME_MAP, SOURCES, pickWords, poolFor, type GameId, type Source } from "@/lib/games";
import { playFinish } from "@/lib/sound";
import { useStore } from "@/lib/store";
import { cx } from "@/lib/utils";
import { SENTENCE_LIST, type Word } from "@/lib/words";
import { ProgressBar } from "../GameCard";
import { Icon } from "../icons";
import { Results } from "./Results";
import type { GameProps, GameResult } from "./types";
import { ChoiceQuiz } from "./ChoiceQuiz";
import { Flashcards } from "./Flashcards";
import { MatchGame } from "./MatchGame";
import { SentenceGame } from "./SentenceGame";
import { WritingGame } from "./WritingGame";

type Phase = "setup" | "play" | "done";

function GameBody({ id, ...props }: GameProps & { id: GameId }) {
  switch (id) {
    case "flashcards":
      return <Flashcards {...props} />;
    case "meaning":
    case "reverse":
    case "listening":
    case "pinyin":
      return <ChoiceQuiz mode={id} {...props} />;
    case "match":
      return <MatchGame {...props} />;
    case "sentence":
      return <SentenceGame {...props} />;
    case "writing":
      return <WritingGame {...props} />;
    case "storm":
      return null; // has its own page: /games/storm
  }
}

const SOURCE_KEY = "learnii-zh-source";

export function GameRunner({ id }: { id: GameId }) {
  const game = GAME_MAP.get(id)!;
  const router = useRouter();
  const { state, ready, finishGame } = useStore();
  const [phase, setPhase] = useState<Phase>("setup");
  const [source, setSource] = useState<Source>("hsk1");
  const [count, setCount] = useState(game.counts[0]);
  const [words, setWords] = useState<Word[]>([]);
  const [progress, setProgress] = useState({ done: 0, total: 1 });
  const [result, setResult] = useState<GameResult | null>(null);
  const [round, setRound] = useState(0);

  // Initial word set: ?source=… from links, otherwise the last one used.
  useEffect(() => {
    const fromUrl = new URLSearchParams(window.location.search).get("source") as Source | null;
    let saved: Source | null = null;
    try {
      saved = localStorage.getItem(SOURCE_KEY) as Source | null;
    } catch {
      /* ignore */
    }
    const pick = fromUrl ?? saved;
    if (pick && SOURCES.some((s) => s.id === pick)) setSource(pick);
  }, []);

  const pool = useMemo(() => (ready ? poolFor(source, state) : []), [source, state, ready]);
  const level: 1 | 2 | null = source === "hsk1" ? 1 : source === "hsk2" ? 2 : null;
  const sentenceCount = SENTENCE_LIST.filter((s) => level === null || s.level === level).length;
  const enough = game.usesSentences ? sentenceCount > 0 : pool.length >= game.minPool;

  const start = useCallback(() => {
    try {
      localStorage.setItem(SOURCE_KEY, source);
    } catch {
      /* ignore */
    }
    // Take more words than questions so quizzes have variety; games slice what they need.
    const n = id === "match" ? count * 5 : Math.max(count, 12);
    setWords(pickWords(pool, Math.min(n, pool.length), state));
    setProgress({ done: 0, total: 1 });
    setResult(null);
    setRound((r) => r + 1);
    setPhase("play");
  }, [id, count, pool, state, source]);

  const onProgress = useCallback((done: number, total: number) => setProgress({ done, total }), []);
  const onFinish = useCallback(
    (r: GameResult) => {
      finishGame(id, r.xp, r.score);
      playFinish(state.settings.sound);
      setResult(r);
      setPhase("done");
    },
    [finishGame, id, state.settings.sound]
  );

  if (phase === "done" && result) {
    return <Results game={game} result={result} onAgain={start} onSetup={() => setPhase("setup")} />;
  }

  if (phase === "play") {
    return (
      <div className="min-h-dvh">
        <div className="sticky top-0 z-20 flex items-center gap-3 bg-paper/95 px-4 py-3 backdrop-blur">
          <button
            onClick={() => {
              if (progress.done === 0 || confirm("ออกจากเกม? ความคืบหน้ารอบนี้จะไม่ถูกบันทึก")) setPhase("setup");
            }}
            aria-label="ออกจากเกม"
            className="rounded-full p-1 text-ink-faint hover:text-ink"
          >
            <Icon name="x" size={26} />
          </button>
          <ProgressBar value={progress.done / progress.total} className="h-3 flex-1" color="bg-jade" />
          <span className="min-w-[3rem] text-right text-sm font-semibold text-ink-soft">
            {progress.done}/{progress.total}
          </span>
        </div>
        <GameBody key={round} id={id} words={words} count={count} level={level} onProgress={onProgress} onFinish={onFinish} />
      </div>
    );
  }

  // Setup screen
  return (
    <div className="flex min-h-dvh flex-col px-4 pb-8">
      <div className="flex items-center py-3">
        <button onClick={() => router.push("/games")} className="-ml-1 flex items-center gap-1 rounded-full p-1 text-ink-soft" aria-label="กลับ">
          <Icon name="left" /> เกมทั้งหมด
        </button>
      </div>
      <div className="mt-4 text-center">
        <p className="font-han text-5xl font-bold text-brand">{game.zh}</p>
        <h1 className="mt-2 text-2xl font-bold">{game.title}</h1>
        <p className="mt-1 text-ink-soft">{game.desc}</p>
        {state.best[id] > 0 && (
          <p className="mt-2 inline-flex items-center gap-1 rounded-full bg-gold-tint px-3 py-1 text-sm font-medium text-gold">
            <Icon name="trophy" size={15} /> สถิติสูงสุด {state.best[id]}
          </p>
        )}
      </div>

      <section className="mt-8">
        <h2 className="mb-2 text-sm font-semibold text-ink-soft">{game.usesSentences ? "ระดับประโยค" : "ชุดคำศัพท์"}</h2>
        <div className="grid grid-cols-2 gap-2">
          {SOURCES.filter((s) => !game.usesSentences || ["hsk1", "hsk2", "all"].includes(s.id)).map((s) => {
            const n = ready ? poolFor(s.id, state).length : 0;
            const shown = game.usesSentences
              ? SENTENCE_LIST.filter((x) => s.id === "all" || x.level === (s.id === "hsk1" ? 1 : 2)).length
              : n;
            return (
              <button
                key={s.id}
                onClick={() => setSource(s.id)}
                className={cx("card px-3 py-2.5 text-left transition", source === s.id ? "border-2 border-brand bg-brand-tint" : "border-2")}
              >
                <span className="block font-semibold">{s.label}</span>
                <span className="text-xs text-ink-soft">
                  {s.hint} · {shown} {game.usesSentences ? "ประโยค" : "คำ"}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      <section className="mt-6">
        <h2 className="mb-2 text-sm font-semibold text-ink-soft">{id === "match" ? "จำนวนรอบ (รอบละ 5 คู่)" : "จำนวนข้อ"}</h2>
        <div className="flex gap-2">
          {game.counts.map((c) => (
            <button key={c} onClick={() => setCount(c)} className={cx("chip flex-1 py-2 text-base", count === c && "chip-on")}>
              {c}
            </button>
          ))}
        </div>
      </section>

      <div className="mt-auto pt-8">
        {!enough && (
          <p className="mb-3 rounded-xl bg-gold-tint p-3 text-center text-sm text-gold">
            {source === "notebook"
              ? `ต้องมีคำในสมุดคำอย่างน้อย ${game.minPool} คำ`
              : source === "review"
                ? "ยังไม่มีคำที่ต้องทบทวน — ลองเล่นชุด HSK ก่อน"
                : "คำศัพท์ไม่พอสำหรับเกมนี้"}
            {source === "notebook" && (
              <Link href="/dictionary" className="ml-1 font-semibold underline">
                เพิ่มคำ
              </Link>
            )}
          </p>
        )}
        <button onClick={start} disabled={!enough || !ready} className="btn-primary w-full py-4 text-lg">
          <Icon name="play" size={20} fill="currentColor" /> เริ่มเล่น
        </button>
      </div>
    </div>
  );
}
