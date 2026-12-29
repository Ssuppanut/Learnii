"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { GAME_MAP, NEW_PER_OWN_ROUND, NEW_PER_ROUND, SOURCES, gamePool, nextNewWords, pickTaughtWords, pickWords, type GameId, type Source } from "@/lib/games";
import { playFinish } from "@/lib/sound";
import { useVoiceStatus } from "@/lib/speech";
import { isTaught, useStore } from "@/lib/store";
import { useBackGuard } from "@/lib/useBackGuard";
import { cx, shuffle } from "@/lib/utils";
import { SENTENCE_LIST, type Word } from "@/lib/words";
import { GameSample, ProgressBar } from "../GameCard";
import { Icon } from "../icons";
import { Term } from "../Term";
import { VOICE_HELP } from "../VoiceNotice";
import { Results } from "./Results";
import type { GameProps, GameResult } from "./types";
import { ChoiceQuiz } from "./ChoiceQuiz";
import { Flashcards } from "./Flashcards";
import { MatchGame } from "./MatchGame";
import { TeachWords } from "./TeachWords";
import { SentenceGame } from "./SentenceGame";
import { WritingGame } from "./WritingGame";

type Phase = "setup" | "teach" | "play" | "done";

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
const LEVEL_SOURCES: Source[] = ["hsk1", "hsk2", "all"];

export function GameRunner({ id }: { id: GameId }) {
  const game = GAME_MAP.get(id)!;
  const router = useRouter();
  const { state, ready, teachFirst, updateSettings, finishGame } = useStore();
  const voice = useVoiceStatus();
  const [phase, setPhase] = useState<Phase>("setup");
  const [source, setSource] = useState<Source>("hsk1");
  const [linked, setLinked] = useState(false);
  /** The home page already chose the words: skip the setup screen once. */
  const [autoStart, setAutoStart] = useState<Source | null>(null);
  const [count, setCount] = useState(game.counts[0]);
  const [words, setWords] = useState<Word[]>([]);
  const [fresh, setFresh] = useState<Word[]>([]);
  const [progress, setProgress] = useState({ done: 0, total: 1 });
  const [result, setResult] = useState<GameResult | null>(null);
  const [record, setRecord] = useState(false);
  const [round, setRound] = useState(0);

  const pool = useMemo(() => (ready ? gamePool(id, source, state) : []), [id, source, state, ready]);
  const level: 1 | 2 | null = source === "hsk1" ? 1 : source === "hsk2" ? 2 : null;
  const sentenceCount = SENTENCE_LIST.filter((s) => level === null || s.level === level).length;
  const enough = game.usesSentences ? sentenceCount > 0 : pool.length >= game.minPool;

  // Initial word set: ?source=… from links, otherwise the last HSK level used. "Review" and the
  // notebook are never remembered: they run out, and would leave the next game with no words.
  useEffect(() => {
    if (!ready) return;
    const usable = (s: Source) => (game.usesSentences ? LEVEL_SOURCES.includes(s) : gamePool(id, s, state).length >= game.minPool);
    const params = new URLSearchParams(window.location.search);
    const fromUrl = params.get("source") as Source | null;
    let saved: Source | null = null;
    try {
      saved = localStorage.getItem(SOURCE_KEY) as Source | null;
    } catch {
      /* ignore */
    }
    if (fromUrl && SOURCES.some((s) => s.id === fromUrl) && usable(fromUrl)) {
      setSource(fromUrl);
      setLinked(fromUrl === "learned");
      if (params.get("start") === "1") setAutoStart(fromUrl);
    }
    else if (saved && LEVEL_SOURCES.includes(saved)) setSource(saved);
    // Only when the page opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready]);

  // The review list can empty out while playing.
  useEffect(() => {
    if (ready && phase === "setup" && !enough) setSource("hsk1");
  }, [ready, phase, enough]);

  const start = useCallback(() => {
    if (!enough) {
      setPhase("setup");
      return;
    }
    if (LEVEL_SOURCES.includes(source)) {
      try {
        localStorage.setItem(SOURCE_KEY, source);
      } catch {
        /* ignore */
      }
    }
    // Matching needs spare words, because words that mean the same can't share a round.
    const n = id === "match" ? count * 5 + 10 : count;
    let picked: Word[];
    let news: Word[] = [];
    if (game.usesSentences) picked = [];
    else if (teachFirst && LEVEL_SOURCES.includes(source)) {
      const r = pickTaughtWords(pool, n, state);
      picked = shuffle(r.words);
      news = r.fresh;
    } else {
      // Review starts with the least known words, already first in the pool.
      picked = source === "review" ? shuffle(pool.slice(0, n)) : pickWords(pool, Math.min(n, pool.length), state);
      if (teachFirst) {
        // Never ask about a word that hasn't been taught: extra new words wait for the next round.
        const untaught = picked.filter((w) => !isTaught(state.words[w.hanzi]));
        news = untaught.slice(0, NEW_PER_OWN_ROUND);
        const later = new Set(untaught.slice(NEW_PER_OWN_ROUND));
        picked = picked.filter((w) => !later.has(w));
      }
    }
    setWords(picked);
    setFresh(news);
    setProgress({ done: 0, total: 1 });
    setResult(null);
    setRound((r) => r + 1);
    setPhase(news.length ? "teach" : "play");
  }, [id, game.usesSentences, count, pool, state, source, enough, teachFirst]);

  useEffect(() => {
    if (!autoStart || source !== autoStart) return;
    setAutoStart(null);
    start();
  }, [autoStart, source, start]);

  const onProgress = useCallback((done: number, total: number) => setProgress({ done, total }), []);
  const onFinish = useCallback(
    (r: GameResult) => {
      const key = `${id}:${r.total}`;
      setRecord((state.best[key] ?? 0) > 0 && r.score > state.best[key]);
      if (r.active !== false) finishGame(key, r.xp, r.score);
      playFinish(state.settings.sound);
      setResult(r);
      setPhase("done");
    },
    [finishGame, id, state.best, state.settings.sound]
  );

  const quit = useCallback(() => {
    const ok = progress.done === 0 || confirm("ออกจากเกมไหม? คำที่ตอบไปแล้วถูกบันทึกไว้ แต่จะไม่ได้ XP ของรอบนี้");
    if (ok) setPhase("setup");
    return !ok; // stay guarded when the player keeps playing
  }, [progress.done]);
  useBackGuard(phase === "play" || phase === "teach", quit);

  if (phase === "done" && result) {
    return <Results game={game} result={result} record={record} review={source === "review" ? { left: enough ? pool.length : 0 } : undefined} onAgain={start} onSetup={() => setPhase("setup")} />;
  }

  if (phase === "teach") {
    return <TeachWords key={round} words={fresh} onDone={() => setPhase("play")} onQuit={() => setPhase("setup")} />;
  }

  if (phase === "play") {
    return (
      <div className="min-h-dvh">
        <div className="sticky top-0 z-20 flex items-center gap-2 bg-paper px-4 py-2 backdrop-blur">
          <button onClick={quit} aria-label="ออกจากเกม" className="-ml-2 flex h-11 w-11 items-center justify-center rounded-full text-ink-soft hover:text-ink">
            <Icon name="x" size={26} />
          </button>
          <ProgressBar value={progress.done / progress.total} className="flex-1" color="bg-jade" />
          <span className="min-w-[3rem] text-right text-sm font-semibold text-ink-soft">
            {progress.done}/{progress.total}
          </span>
        </div>
        <GameBody key={round} id={id} words={words} count={count} level={level} onProgress={onProgress} onFinish={onFinish} />
      </div>
    );
  }

  // Setup screen
  const teaching = teachFirst && !game.usesSentences;
  const newCount = teaching && LEVEL_SOURCES.includes(source) ? nextNewWords(pool, NEW_PER_ROUND, state).length : 0;
  const seenCount = pool.filter((w) => isTaught(state.words[w.hanzi])).length;
  const roundWords = !teaching ? pool.length : seenCount + (LEVEL_SOURCES.includes(source) ? newCount : Math.min(NEW_PER_OWN_ROUND, pool.length - seenCount));
  const asked = id === "match" || game.usesSentences ? null : Math.min(count, roundWords);
  const best = state.best[`${id}:${id === "match" ? count * 5 : (asked ?? count)}`] ?? 0;
  const oldBest = state.best[id] ?? 0;
  // "Words already learned" is only offered when a link opened the game with it.
  const own = (["review", "notebook", ...(linked ? (["learned"] as const) : [])] as const).map((s) => ({ ...SOURCES.find((x) => x.id === s)!, n: ready ? gamePool(id, s, state).length : 0 })).filter((s) => s.n > 0);
  const tile = (on: boolean) => cx("rounded-xl border-2 px-3 py-2 text-left transition", on ? "border-brand bg-brand-tint" : "border-line bg-surface");

  return (
    <div className="flex min-h-dvh flex-col px-4">
      <div className="flex items-center py-2">
        <button onClick={() => router.push("/games")} className="-ml-2 flex min-h-[44px] items-center gap-1 rounded-full px-2 text-ink-soft">
          <Icon name="left" /> เกมทั้งหมด
        </button>
      </div>
      <div className="mt-2 flex items-center gap-4">
        <GameSample id={id} size="lg" />
        <div className="min-w-0">
          <h1 className="text-2xl font-bold">{game.title}</h1>
          <p className="mt-0.5 text-ink-soft">{game.desc}</p>
          {(best > 0 || oldBest > 0) && (
            <p className="mt-1 flex items-center gap-1 text-sm font-medium text-gold">
              <Icon name="trophy" size={15} /> {best > 0 ? `สถิติของรอบขนาดนี้ ${best}` : `สถิติเดิม ${oldBest}`}
            </p>
          )}
        </div>
      </div>

      {id === "listening" && voice === "none" && (
        <div className="mt-5 flex gap-3 rounded-2xl border border-gold bg-gold-tint p-4 text-sm">
          <Icon name="mute" className="mt-0.5 shrink-0 text-gold" />
          <div>
            <p className="font-semibold">เครื่องนี้ไม่มีเสียงภาษาจีน</p>
            <p className="mt-1 text-ink-soft">เกมจะแสดงคำอ่าน (พินอิน) แทนเสียง ถ้าอยากฝึกฟัง {VOICE_HELP}</p>
          </div>
        </div>
      )}

      <section className="mt-6">
        <h2 className="text-sm font-semibold text-ink-soft">{game.usesSentences ? "ระดับประโยค" : "ใช้คำจาก"}</h2>
        {!game.usesSentences && own.length > 0 && (
          <div className={cx("mt-2 grid gap-2", own.length > 1 && "grid-cols-2")}>
            {own.map((s) => {
              const short = s.n < game.minPool;
              return (
                <button key={s.id} onClick={() => setSource(s.id)} disabled={short} aria-pressed={source === s.id} className={cx(tile(source === s.id), short && "opacity-60")}>
                  <span className="block font-semibold">{s.label}</span>
                  <span className="text-xs text-ink-soft">{short ? `มี ${s.n} คำ ต้องมีอย่างน้อย ${game.minPool}` : `${s.hint} · ${s.n} คำ`}</span>
                </button>
              );
            })}
          </div>
        )}
        <div className="mt-2 grid grid-cols-3 gap-2">
          {SOURCES.filter((s) => LEVEL_SOURCES.includes(s.id)).map((s) => {
            const n = game.usesSentences
              ? SENTENCE_LIST.filter((x) => s.id === "all" || x.level === (s.id === "hsk1" ? 1 : 2)).length
              : ready
                ? gamePool(id, s.id, state).length
                : 0;
            return (
              <button key={s.id} onClick={() => setSource(s.id)} aria-pressed={source === s.id} className={tile(source === s.id)}>
                <span className="block font-semibold">{s.label}</span>
                <span className="block text-xs text-ink-soft">{s.hint}</span>
                <span className="block text-xs text-ink-soft">
                  {n} {game.usesSentences ? "ประโยค" : "คำ"}
                </span>
              </button>
            );
          })}
        </div>
        <Term name="hsk" />
        {id === "pinyin" && (
          <>
            <Term name="pinyin" />
            <Term name="tone" />
          </>
        )}
      </section>

      <section className="mt-4">
        <h2 className="mb-2 text-sm font-semibold text-ink-soft">{id === "match" ? "จำนวนรอบ (รอบละไม่เกิน 5 คู่)" : id === "writing" ? "จำนวนตัวอักษร" : "จำนวนข้อ"}</h2>
        <div className="flex gap-2">
          {game.counts.map((c) => (
            <button key={c} onClick={() => setCount(c)} aria-pressed={count === c} className={cx("chip flex-1 text-base", count === c && "chip-on")}>
              {c}
            </button>
          ))}
        </div>
      </section>

      {!game.usesSentences && (
        <button
          onClick={() => updateSettings({ teachFirst: !teachFirst })}
          role="switch"
          aria-checked={teachFirst}
          className="mt-4 flex min-h-[44px] w-full items-center justify-between gap-3 rounded-xl border border-line bg-surface px-4 py-3 text-left"
        >
          <span>
            <span className="block font-semibold">สอนคำใหม่ก่อนถาม</span>
            <span className="text-xs text-ink-soft">รอบละไม่เกิน {NEW_PER_ROUND} คำใหม่ ที่เหลือเป็นคำที่เคยเจอแล้ว</span>
          </span>
          <span className={cx("relative h-7 w-12 shrink-0 rounded-full transition-colors", teachFirst ? "bg-jade" : "bg-ink-faint")}>
            <span className={cx("absolute left-1 top-1 h-5 w-5 rounded-full bg-white transition-transform", teachFirst && "translate-x-5")} />
          </span>
        </button>
      )}

      <div className="sticky bottom-0 -mx-4 mt-auto bg-paper px-4 pb-4 pt-4">
        {asked !== null && asked > 0 && asked < count && id !== "writing" && (
          <p className="mb-3 text-center text-sm text-ink-soft">
            รอบนี้มี {asked} ข้อ{newCount > 0 ? ` (คำใหม่ ${newCount} คำ) เล่นไปเรื่อย ๆ แล้วจำนวนข้อจะเพิ่มขึ้น` : " เท่าจำนวนคำในชุดนี้"}
          </p>
        )}
        <button onClick={start} disabled={!enough || !ready} className="btn-primary w-full py-4 text-lg">
          {newCount > 0 && asked !== null ? `เรียน ${Math.min(newCount, count)} คำใหม่ แล้วเริ่มเล่น` : "เริ่มเล่น"}
        </button>
      </div>
    </div>
  );
}
