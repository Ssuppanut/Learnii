"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState, type MutableRefObject } from "react";
import type HanziWriter from "hanzi-writer";
import { GAME_MAP, bestOf, pickWords } from "@/lib/games";
import { charDataLoader, loadHanziWriter } from "@/lib/hanziWriter";
import { toneOf } from "@/lib/pinyin";
import { playCorrect, playFinish, playWrong } from "@/lib/sound";
import { speak } from "@/lib/speech";
import { useStore, type AppState } from "@/lib/store";
import { strokeCount } from "@/lib/strokes";
import { useBackGuard } from "@/lib/useBackGuard";
import { cx, shuffle } from "@/lib/utils";
import { byLevel, type Word } from "@/lib/words";
import { CharPad } from "../../CharPad";
import { Icon } from "../../icons";
import { SpeakButton } from "../../SpeakButton";
import { Results } from "../Results";
import type { GameResult } from "../types";
import { Horizon, SKY, Stars, WALL_HEIGHT } from "./Scene";

type Mode = "stage" | "time";
type Show = "both" | "hanzi" | "pinyin" | "meaning";
type Pace = "slow" | "normal" | "fast";

interface Config {
  /** 0 = easy characters only (up to 5 strokes). */
  level: 0 | 1 | 2;
  mode: Mode;
  show: Show;
  /** Practice help: teach new characters first and show guide lines that fade as they are learned. */
  outline: boolean;
  count: number;
  pace: Pace;
}

interface Target {
  char: string;
  syllable: string;
  word: Word;
}

const CONFIG_KEY = "learnii-storm";
const DEFAULT_CONFIG: Config = { level: 0, mode: "stage", show: "both", outline: true, count: 10, pace: "slow" };
const TIME_LIMIT = 60;
const LIVES = 3;
const EASY_STROKES = 5;
const NEW_PER_ROUND = 5;
const META = GAME_MAP.get("storm")!;

const LEVELS: { v: Config["level"]; l: string; hint: string }[] = [
  { v: 0, l: "ตัวง่าย", hint: `ตัวที่มีไม่เกิน ${EASY_STROKES} ขีด เหมาะกับการเริ่มเขียน` },
  { v: 1, l: "HSK 1", hint: "ตัวอักษรในคำพื้นฐาน มีตั้งแต่ 1 ถึง 15 ขีด" },
  { v: 2, l: "HSK 2", hint: "ตัวอักษรในคำระดับต่อยอด" },
];
const SHOWS: { v: Show; l: string }[] = [
  { v: "both", l: "ตัวจีนและคำอ่าน" },
  { v: "hanzi", l: "ตัวจีนอย่างเดียว" },
  { v: "pinyin", l: "คำอ่านและความหมาย" },
  { v: "meaning", l: "ความหมายอย่างเดียว" },
];

/**
 * Time allowed per character: time to recognise it plus time for every stroke (ms).
 * Each character lands at least this long after the one before it, so someone who keeps
 * this speed never falls behind, however many characters are in the sky.
 */
const PACE: Record<Pace, { l: string; think: number; stroke: number; minFall: number; fastest: number }> = {
  slow: { l: "ช้า", think: 3200, stroke: 1900, minFall: 10000, fastest: 1 },
  normal: { l: "ปานกลาง", think: 2400, stroke: 1200, minFall: 8000, fastest: 0.75 },
  fast: { l: "เร็ว", think: 1600, stroke: 700, minFall: 6500, fastest: 0.6 },
};

function timeFor(char: string, cfg: Config, hits: number): number {
  const p = PACE[cfg.pace];
  const recall = cfg.show === "both" || cfg.show === "hanzi" ? 1 : 1.35; // the shape has to be remembered
  return (p.think + p.stroke * strokeCount(char)) * recall * Math.max(p.fastest, 1 - hits * 0.02);
}

const allowedMistakes = (char: string) => Math.max(2, Math.round(strokeCount(char) / 4));

/** Single characters to write. Meaning mode and the easy level use one-character words only. */
function candidates(cfg: Config, state: AppState): Target[] {
  const words = byLevel(cfg.level === 2 ? 2 : 1).filter(
    (w) => (w.hanzi.length === 1 || (cfg.show !== "meaning" && cfg.level !== 0)) && (cfg.level !== 0 || strokeCount(w.hanzi) <= EASY_STROKES)
  );
  const seen = new Set<string>();
  const out: Target[] = [];
  for (const word of pickWords(words, words.length, state)) {
    [...word.hanzi].forEach((char, i) => {
      const syllable = word.syllables[i];
      if (syllable === "r" || seen.has(char)) return;
      seen.add(char);
      out.push({ char, syllable, word });
    });
  }
  return out;
}

/** `set` is what the round draws from; `teach` are the ones never written before. */
function buildRound(cfg: Config, state: AppState): { set: Target[]; teach: Target[] } {
  const all = candidates(cfg, state);
  if (!cfg.outline) return { set: all, teach: [] };
  // Practice: a small set that comes round again, with at most a few new characters.
  const size = cfg.mode === "time" ? 8 : Math.max(5, Math.ceil(cfg.count / 2));
  const writes = (t: Target) => state.chars[t.char] ?? 0;
  const learning = all.filter((t) => writes(t) > 0 && writes(t) < 3).slice(0, size);
  const fresh = all.filter((t) => writes(t) === 0).sort((a, b) => strokeCount(a.char) - strokeCount(b.char));
  const teach = fresh.slice(0, Math.min(NEW_PER_ROUND, size - learning.length));
  const known = all.filter((t) => writes(t) >= 3).slice(0, size - learning.length - teach.length);
  return { set: [...learning, ...teach, ...known], teach };
}

function loadConfig(): Config {
  try {
    const c = { ...DEFAULT_CONFIG, ...JSON.parse(localStorage.getItem(CONFIG_KEY) ?? "{}") } as Config;
    if (!PACE[c.pace] || ![0, 1, 2].includes(c.level) || !SHOWS.some((s) => s.v === c.show)) return DEFAULT_CONFIG;
    return c;
  } catch {
    return DEFAULT_CONFIG;
  }
}

export function InkStorm() {
  const { state, ready, finishGame } = useStore();
  const [cfg, setCfg] = useState<Config>(DEFAULT_CONFIG);
  const [phase, setPhase] = useState<"setup" | "teach" | "play" | "done">("setup");
  const [set, setSet] = useState<Target[]>([]);
  const [teach, setTeach] = useState<Target[]>([]);
  const [result, setResult] = useState<GameResult | null>(null);
  const [record, setRecord] = useState(false);
  const [round, setRound] = useState(0);
  const onBack = useRef<(() => void) | null>(null);

  useEffect(() => setCfg(loadConfig()), []);
  const update = (patch: Partial<Config>) => {
    const next = { ...cfg, ...patch };
    setCfg(next);
    try {
      localStorage.setItem(CONFIG_KEY, JSON.stringify(next));
    } catch {
      /* ignore */
    }
  };

  // Back pauses a running game, and leaves the teaching step.
  useBackGuard(phase === "play" || phase === "teach", () => {
    if (phase === "play") {
      onBack.current?.();
      return true;
    }
    setPhase("setup");
  });

  const start = () => {
    const r = buildRound(cfg, state);
    setSet(r.set);
    setTeach(r.teach);
    setResult(null);
    setRound((n) => n + 1);
    setPhase(r.teach.length ? "teach" : "play");
  };

  const bestKey = `storm:${cfg.mode === "stage" ? cfg.count : "time"}:${cfg.pace}`;
  const end = useCallback(
    (r: GameResult) => {
      const best = state.best[bestKey] ?? 0;
      setRecord(best > 0 && r.score > best);
      if (r.active !== false) finishGame(bestKey, r.xp, r.score);
      playFinish(state.settings.sound);
      setResult(r);
      setPhase("done");
    },
    [finishGame, bestKey, state.best, state.settings.sound]
  );

  if (phase === "done" && result) {
    return <Results game={META} result={result} record={record} onAgain={start} onSetup={() => setPhase("setup")} />;
  }
  if (phase === "teach") {
    return <StormTeach key={round} targets={teach} onDone={() => setPhase("play")} onQuit={() => setPhase("setup")} />;
  }
  if (phase === "play") {
    return <StormPlay key={round} cfg={cfg} set={set} onEnd={end} onQuit={() => setPhase("setup")} backRef={onBack} />;
  }

  const best = bestOf("storm", state);
  return (
    <div className="on-night relative flex min-h-dvh flex-col overflow-clip text-[#f4ead2]" style={{ background: SKY }}>
      <Stars />
      <div className="relative z-10 flex items-center justify-between px-4 py-2">
        <Link href="/games" aria-label="กลับ" className="flex h-11 w-11 items-center justify-center rounded-full bg-white/10">
          <Icon name="x" />
        </Link>
        {best > 0 && (
          <span className="flex items-center gap-1 text-sm font-semibold text-[#e3ae4c]">
            <Icon name="trophy" size={16} /> {best}
          </span>
        )}
      </div>

      <div className="relative z-10 max-w-[min(16rem,calc(100%-6.5rem))] pl-5 pt-1">
        <h1 className="text-3xl font-bold">ฝนอักษร</h1>
        <p className="mt-1 text-sm leading-relaxed text-[#f4ead2]/85">ตัวอักษรตกจากฟ้า เขียนตัวที่มีกรอบสว่างลงบนกระดาษให้เสร็จก่อนถึงกำแพง</p>
      </div>

      {/* falling preview */}
      <div className="storm-float pointer-events-none absolute right-6 top-14 z-[5]" aria-hidden>
        <Talisman char="雨" syllable="yǔ" show="both" />
      </div>
      <div className="min-h-[56px] flex-1" />
      <div className="relative">
        <Horizon />
      </div>

      <div className="relative z-10 bg-[#262b3f] px-4 pt-4">
        <Segment label="ตัวอักษร" value={cfg.level} onChange={(level) => update({ level })} options={LEVELS} />
        <p className="mt-1.5 text-xs text-white/75">{LEVELS[cfg.level].hint}</p>

        <button onClick={() => update({ outline: !cfg.outline })} className="mt-3 flex min-h-[44px] w-full items-center justify-between gap-3 rounded-xl bg-white/5 px-4 py-2.5 text-left" role="switch" aria-checked={cfg.outline}>
          <span>
            <span className="block text-sm font-semibold">ช่วยมือใหม่</span>
            <span className="text-xs text-white/75">สอนตัวใหม่ก่อนจับเวลา และมีเส้นนำที่จางลงเมื่อเขียนคล่อง</span>
          </span>
          <span className={cx("relative h-7 w-12 shrink-0 rounded-full transition-colors", cfg.outline ? "bg-[#4cc497]" : "bg-white/25")}>
            <span className={cx("absolute left-1 top-1 h-5 w-5 rounded-full bg-white transition-transform", cfg.outline && "translate-x-5")} />
          </span>
        </button>

        <details className="group mt-1">
          <summary className="flex min-h-[44px] cursor-pointer list-none items-center gap-1 text-sm font-semibold text-white/90 [&::-webkit-details-marker]:hidden">
            ปรับความเร็วและรูปแบบ <Icon name="right" size={16} className="transition-transform group-open:rotate-90" />
            <span className="ml-auto font-normal text-white/75">
              {PACE[cfg.pace].l} · {cfg.mode === "stage" ? `${cfg.count} ตัว` : `${TIME_LIMIT} วินาที`}
            </span>
          </summary>
          <div className="space-y-3 pb-3">
            <Segment label="ความเร็ว" value={cfg.pace} onChange={(pace) => update({ pace })} options={(Object.keys(PACE) as Pace[]).map((v) => ({ v, l: PACE[v].l }))} />
            <Segment
              label="รูปแบบ"
              value={cfg.mode}
              onChange={(mode) => update({ mode })}
              options={[
                { v: "stage", l: "ครบจำนวน" },
                { v: "time", l: `${TIME_LIMIT} วินาที` },
              ]}
            />
            {cfg.mode === "stage" && <Segment label="จำนวนตัว" value={cfg.count} onChange={(count) => update({ count })} options={META.counts.map((n) => ({ v: n, l: String(n) }))} />}
            <Segment label="สิ่งที่เห็นบนแผ่นกระดาษ" value={cfg.show} onChange={(show) => update({ show })} options={SHOWS} two />
          </div>
        </details>

      </div>

      {/* Outside the panel, so it stays in view on short and landscape screens too. */}
      <div className="sticky bottom-0 z-20 bg-[#262b3f] px-4 pb-4 pt-2">
        <button onClick={start} disabled={!ready} className="w-full rounded-2xl bg-[#c8372d] py-4 text-lg font-bold text-white active:scale-[.99] disabled:opacity-50">
          เริ่มป้องกันกำแพง
        </button>
      </div>
    </div>
  );
}

function Segment<T extends string | number>({ label, value, onChange, options, two }: { label: string; value: T; onChange: (v: T) => void; options: { v: T; l: string }[]; two?: boolean }) {
  return (
    <div role="group" aria-label={label}>
      <p className="mb-1.5 text-xs text-white/75">{label}</p>
      <div className={cx("grid gap-1 rounded-xl bg-black/25 p-1", two ? "grid-cols-2" : "auto-cols-fr grid-flow-col")}>
        {options.map((o) => (
          <button key={o.v} onClick={() => onChange(o.v)} aria-pressed={value === o.v} className={cx("min-h-[44px] rounded-lg px-1 text-sm font-semibold", value === o.v ? "bg-[#f4ead2] text-[#1b1726]" : "text-white/80")}>
            {o.l}
          </button>
        ))}
      </div>
    </div>
  );
}

/** Untimed: hear it, see the strokes once, trace it once. */
function StormTeach({ targets, onDone, onQuit }: { targets: Target[]; onDone: () => void; onQuit: () => void }) {
  const { state } = useStore();
  const [i, setI] = useState(0);
  const [traced, setTraced] = useState(false);
  const t = targets[i];
  const last = i + 1 >= targets.length;

  useEffect(() => {
    const id = setTimeout(() => speak(t.word.hanzi, state.settings.rate), 300);
    return () => clearTimeout(id);
  }, [t, state.settings.rate]);

  return (
    <div className="on-night flex min-h-dvh flex-col text-[#f4ead2]" style={{ background: SKY }}>
      <div className="flex items-center gap-2 px-3 py-2">
        <button onClick={onQuit} aria-label="กลับ" className="flex h-11 w-11 items-center justify-center rounded-full bg-white/10">
          <Icon name="x" />
        </button>
        <p className="flex-1 font-semibold">รู้จักตัวใหม่ก่อน ยังไม่จับเวลา</p>
        <p className="pr-1 text-sm text-white/80">
          {i + 1}/{targets.length}
        </p>
      </div>
      <div className="flex flex-1 items-center justify-center gap-5 px-5 py-3">
        <Talisman char={t.char} syllable={t.syllable} show="both" active />
        <div className="min-w-0">
          <p className="text-2xl font-bold">{t.word.hanzi.length === 1 ? t.word.meaning : `ใน ${t.word.meaning}`}</p>
          <p className="mt-1 text-white/80">
            {t.word.hanzi.length > 1 && (
              <>
                <span lang="zh-CN" className="font-han text-lg">
                  {t.word.hanzi}
                </span>{" "}
                {t.word.pinyin} ·{" "}
              </>
            )}
            {strokeCount(t.char)} ขีด
          </p>
          <SpeakButton text={t.word.hanzi} className="mt-2 bg-white/10 text-[#f4ead2]" />
        </div>
      </div>
      <div className="flex flex-col items-center bg-[#efe3cb] px-4 pb-4 pt-3 text-[#3b2c22]">
        <p className="mb-2 text-sm" role="status">
          {traced ? "เขียนได้แล้ว" : "ดูลำดับขีดหนึ่งครั้ง แล้วลากนิ้วทับเส้นจาง"}
        </p>
        <CharPad key={t.char} char={t.char} size={256} guide="full" demo paper onDone={() => setTraced(true)} onLoadError={() => setTraced(true)} />
        <div className="mt-3 grid w-full max-w-sm grid-cols-[auto_1fr] gap-2">
          <button onClick={onDone} className="min-h-[48px] rounded-xl px-4 font-semibold">
            ข้ามไปเล่น
          </button>
          <button
            onClick={() => {
              if (last) return onDone();
              setTraced(false);
              setI(i + 1);
            }}
            className={cx("min-h-[48px] rounded-xl font-bold", traced ? "bg-[#c8372d] text-white" : "border border-[#8a755a]")}
          >
            {last ? "เริ่มจับเวลา" : "ตัวต่อไป"}
          </button>
        </div>
      </div>
    </div>
  );
}

/** The paper talisman a falling character is written on. */
function Talisman({ char, syllable, meaning, show, dim, active, waiting }: { char: string; syllable: string; meaning?: string; show: Show; dim?: boolean; active?: boolean; waiting?: boolean }) {
  const tone = toneOf(syllable);
  const showChar = show === "both" || show === "hanzi";
  const showPy = show === "both" || show === "pinyin";
  return (
    <div className={cx("flex flex-col items-center", dim && "opacity-45")}>
      <span className="h-3 w-px bg-[#e3ae4c]/70" />
      <div
        className={cx(
          "on-paper relative flex min-w-[76px] max-w-[min(148px,29vw)] flex-col items-center rounded-xl border-2 border-[#c8372d] bg-[#f7ecd6] px-3 pb-2 pt-1.5 text-[#1b1410] transition-[transform,opacity] duration-200",
          active ? "shadow-[0_0_0_3px_#e3ae4c,0_0_34px_8px_rgba(227,174,76,.7)]" : "shadow-[0_0_24px_rgba(255,190,120,.35)]",
          waiting && "scale-[.82] opacity-80"
        )}
      >
        {showPy && (
          <span className="text-sm font-semibold" style={{ color: `var(--tone-${tone})` }}>
            {syllable}
          </span>
        )}
        {showChar ? (
          <span className="font-hanserif text-5xl font-bold leading-tight" lang="zh-CN">
            {char}
          </span>
        ) : (
          <span className="font-hanserif text-4xl font-bold leading-tight text-[#c8372d]">？</span>
        )}
        {(show === "pinyin" || show === "meaning") && meaning && <span className="mt-0.5 max-w-full text-center text-xs leading-tight text-[#5b4636] [overflow-wrap:anywhere]">{meaning}</span>}
        <span className="absolute -bottom-2 left-1/2 h-2 w-6 -translate-x-1/2 rounded-b bg-[#c8372d]" />
      </div>
    </div>
  );
}

/** Hint text under a hidden character: the word with a blank, plus its meaning. */
function context(t: Target): string {
  if (t.word.hanzi.length === 1) return t.word.meaning;
  const blanked = [...t.word.hanzi].map((c) => (c === t.char ? "＿" : c)).join("");
  return `${blanked} · ${t.word.meaning}`;
}

/** What the character means: its own meaning, or the word it is part of. */
function Meaning({ t }: { t: Target }) {
  return t.word.hanzi.length === 1 ? (
    <>{t.word.meaning}</>
  ) : (
    <>
      ใน{" "}
      <span lang="zh-CN" className="font-han">
        {t.word.hanzi}
      </span>{" "}
      {t.word.meaning}
    </>
  );
}

const PARTICLES = Array.from({ length: 12 }, (_, i) => {
  const a = (i / 12) * Math.PI * 2;
  const d = 55 + (i % 3) * 20;
  return { dx: `${Math.cos(a) * d}px`, dy: `${Math.sin(a) * d}px`, c: i % 2 ? "#ffb347" : "#ff6b5e" };
});

interface Drop {
  id: number;
  target: Target;
  /** Horizontal position in % of the sky width. */
  x: number;
  duration: number;
  /** performance.now() when it will reach the wall (adjusted for pauses). */
  landsAt: number;
  /** landed = reached the wall; the rain waits while the learner finishes writing it. */
  status: "falling" | "landed" | "hit";
  gain?: number;
}

const TOP = 60; // px below the HUD where drops appear

/** One falling talisman. It animates itself on mount and reports when it reaches the wall. */
function FallingDrop({
  drop,
  show,
  active,
  register,
  onLand,
}: {
  drop: Drop;
  show: Show;
  active: boolean;
  register: (id: number, a: Animation | null) => void;
  onLand: (id: number) => void;
}) {
  const el = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const node = el.current;
    const sky = node?.parentElement;
    if (!node || !sky) return;
    const dist = Math.max(60, sky.clientHeight - WALL_HEIGHT - node.offsetHeight - TOP + 6);
    // Falling is the game itself, so it also runs with reduced motion; the decoration around it doesn't.
    const a = node.animate([{ transform: "translate(-50%, 0)" }, { transform: `translate(-50%, ${dist}px)` }], {
      duration: drop.duration,
      easing: "linear",
      fill: "forwards",
    });
    a.onfinish = () => onLand(drop.id);
    register(drop.id, a);
    return () => {
      a.onfinish = null;
      register(drop.id, null);
    };
    // Animate once per drop.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div ref={el} className={cx("absolute w-max", active ? "z-20" : "z-10")} style={{ left: `${drop.x}%`, top: TOP, transform: "translate(-50%, 0)" }}>
      <div className={cx(drop.status === "hit" && "storm-burst", drop.status === "landed" && "storm-miss")}>
        <Talisman char={drop.target.char} syllable={drop.target.syllable} meaning={context(drop.target)} show={drop.status === "landed" ? "both" : show} active={active} waiting={!active && drop.status === "falling"} />
      </div>
      {drop.status === "hit" && (
        <>
          {PARTICLES.map((p, k) => (
            <span key={k} aria-hidden className="storm-particle absolute left-1/2 top-1/2 h-2.5 w-2.5 rounded-full" style={{ background: p.c, ["--dx" as string]: p.dx, ["--dy" as string]: p.dy }} />
          ))}
          <span className="animate-pop absolute -top-6 left-1/2 -translate-x-1/2 whitespace-nowrap text-lg font-extrabold text-[#e3ae4c] drop-shadow">+{drop.gain}</span>
        </>
      )}
    </div>
  );
}

function StormPlay({ cfg, set, onEnd, onQuit, backRef }: { cfg: Config; set: Target[]; onEnd: (r: GameResult) => void; onQuit: () => void; backRef: MutableRefObject<(() => void) | null> }) {
  const { state, answer, practice, wroteChar } = useStore();
  const { sound, rate } = state.settings;
  const [drops, setDrops] = useState<Drop[]>([]);
  const [paused, setPaused] = useState(false);
  const [hud, setHud] = useState({ score: 0, combo: 0, lives: LIVES, timeLeft: TIME_LIMIT, mistakes: 0, done: 0 });
  const [lastHit, setLastHit] = useState<Target | null>(null);
  const [lost, setLost] = useState(false);
  const [touched, setTouched] = useState(false);
  const [padSize, setPadSize] = useState(240);
  const [ready, setReady] = useState(false);

  const pad = useRef<HTMLDivElement>(null);
  const writerBox = useRef<HTMLDivElement>(null);
  const writer = useRef<HanziWriter | null>(null);
  const anims = useRef(new Map<number, Animation>());
  const dropsRef = useRef<Drop[]>([]);
  // Without help the words come in review priority first; practice rounds shuffle their small set.
  const queue = useRef<Target[]>(cfg.outline ? [] : [...set]);
  const chars = useRef(state.chars);
  chars.current = state.chars;
  /** Rain and clock stand still while the menu is open or a landed character is being finished. */
  const menuOpen = useRef(false);
  const waiting = useRef(false);
  const timers = useRef<number[]>([]);
  const g = useRef({
    score: 0, combo: 0, bestCombo: 0, lives: LIVES, hits: 0, misses: 0, activeMs: 0, timeLeft: TIME_LIMIT,
    mistakes: 0, hinted: false, ended: false, missed: [] as Word[], sinceSpawn: 0, nextId: 1,
  });

  const total = cfg.mode === "stage" ? cfg.count : Infinity;
  const recall = cfg.show === "pinyin" || cfg.show === "meaning";

  const commit = (next: Drop[]) => {
    dropsRef.current = next;
    setDrops(next);
  };
  const sync = () => {
    const x = g.current;
    setHud((h) => ({ ...h, score: x.score, combo: x.combo, lives: x.lives, timeLeft: x.timeLeft, mistakes: x.mistakes, done: x.hits }));
  };
  const later = (fn: () => void, ms: number) => timers.current.push(window.setTimeout(fn, ms));
  const remove = (id: number) => commit(dropsRef.current.filter((d) => d.id !== id));

  /** The drop to write: one that has landed, else the one that will land first. */
  const active = drops.find((d) => d.status === "landed") ?? drops.find((d) => d.status === "falling") ?? null;
  const landed = active?.status === "landed" ? active : null;

  const stopRain = () => anims.current.forEach((a) => a.playState !== "finished" && a.pause());
  const resumeRain = () => {
    if (menuOpen.current || waiting.current || g.current.ended) return;
    const now = performance.now();
    dropsRef.current.forEach((d) => {
      const a = anims.current.get(d.id);
      if (!a || d.status !== "falling") return;
      d.landsAt = now + (d.duration - Number(a.currentTime ?? 0));
      a.play();
    });
  };

  const finish = useCallback(() => {
    const x = g.current;
    if (x.ended) return;
    x.ended = true;
    anims.current.forEach((a) => a.pause());
    writer.current?.cancelQuiz();
    const wrong = Array.from(new Map(x.missed.map((w) => [w.hanzi, w])).values());
    const defended = cfg.mode === "stage" && x.lives > 0 && x.hits >= total;
    onEnd({
      correct: x.hits,
      total: x.hits + x.misses,
      xp: x.hits * 12 + (defended ? 20 : 0),
      score: x.score,
      wrong,
      active: x.hits > 0,
      note: defended ? "ป้องกันกำแพงสำเร็จ ได้เพิ่ม 20 XP" : x.lives <= 0 ? "กำแพงแตกแล้ว ลองปรับความเร็วเป็นช้า หรือเลือกตัวง่าย" : undefined,
    });
  }, [onEnd, cfg.mode, total]);

  const nextTarget = (): Target => {
    if (queue.current.length === 0) {
      queue.current = shuffle(set);
    }
    // Not a character that is already in the sky, if there is another choice.
    const inSky = new Set(dropsRef.current.map((d) => d.target.char));
    const i = Math.max(0, queue.current.findIndex((t) => !inSky.has(t.char)));
    return queue.current.splice(i, 1)[0];
  };

  const spawn = () => {
    const x = g.current;
    const falling = dropsRef.current.filter((d) => d.status === "falling");
    if (x.ended || x.lives <= 0 || x.hits + falling.length >= total) return;
    const target = nextTarget();
    const now = performance.now();
    const need = timeFor(target.char, cfg, x.hits);
    // Lands at least `need` after the drop ahead, so the lowest is always the one to write.
    const last = falling[falling.length - 1];
    const duration = Math.max(PACE[cfg.pace].minFall, need * 1.2, last ? last.landsAt - now + need : 0);
    // Three lanes with a little sway, never one that is in use, so talismans don't cover each other.
    const lanes = [18, 50, 82].filter((l) => !dropsRef.current.some((d) => d.status !== "hit" && Math.abs(d.x - l) < 12));
    const lane = lanes[Math.floor(Math.random() * lanes.length)] ?? 50;
    const xPos = lane + (Math.random() - 0.5) * 4;
    x.sinceSpawn = 0;
    commit([...dropsRef.current, { id: x.nextId++, target, x: xPos, duration, landsAt: now + duration, status: "falling" }]);
  };

  const register = useCallback((id: number, a: Animation | null) => {
    if (a) {
      anims.current.set(id, a);
      if (menuOpen.current || waiting.current) a.pause();
    } else anims.current.delete(id);
  }, []);

  const onLand = (id: number) => {
    const d = dropsRef.current.find((x) => x.id === id);
    const x = g.current;
    if (!d || d.status !== "falling" || x.ended) return;
    x.combo = 0;
    x.misses++;
    x.missed.push(d.target.word);
    if (cfg.mode === "stage") x.lives--;
    if (recall) answer(d.target.word.hanzi, false);
    else practice(d.target.word.hanzi, false);
    // The paper stays as it is: the rain waits until this character is finished.
    waiting.current = true;
    stopRain();
    commit(dropsRef.current.map((y) => (y.id === id ? { ...y, status: "landed" } : y)));
    void writer.current?.showOutline();
    x.hinted = true;
    sync();
    playWrong(sound);
    speak(d.target.word.hanzi, rate);
    if (x.lives <= 0) {
      setLost(true);
      later(finish, 2600);
    }
  };

  /** A landed character was finished or skipped: it comes back later in the round. */
  const leaveLanded = (id: number) => {
    const d = dropsRef.current.find((x) => x.id === id);
    if (!d || g.current.lives <= 0) return;
    const inSky = dropsRef.current.filter((y) => y.status === "falling").length;
    queue.current.splice(Math.max(0, 2 - inSky), 0, d.target);
    remove(id);
    waiting.current = false;
    resumeRain();
    if (!dropsRef.current.some((y) => y.status === "falling")) spawn();
  };

  const onWritten = (id: number, mistakes: number, guided: boolean) => {
    const d = dropsRef.current.find((x) => x.id === id);
    const x = g.current;
    if (!d || x.ended) return;
    if (d.status === "landed") {
      playCorrect(sound);
      later(() => leaveLanded(id), 500);
      return;
    }
    if (d.status !== "falling") return;
    const a = anims.current.get(id);
    const progress = a && a.currentTime !== null ? Number(a.currentTime) / d.duration : 1;
    a?.pause();
    x.combo++;
    x.bestCombo = Math.max(x.bestCombo, x.combo);
    x.hits++;
    const base = 10 + Math.round((1 - progress) * 10) + (mistakes === 0 && !x.hinted ? 5 : 0);
    const gain = Math.round(base * (1 + Math.min(x.combo - 1, 10) * 0.1));
    x.score += gain;
    const clean = mistakes <= allowedMistakes(d.target.char);
    if (clean) wroteChar(d.target.char);
    // Copying a character that is on screen doesn't show that it is remembered.
    if (recall && !guided && !x.hinted) answer(d.target.word.hanzi, clean);
    else practice(d.target.word.hanzi, true);
    commit(dropsRef.current.map((y) => (y.id === id ? { ...y, status: "hit", gain } : y)));
    setLastHit(d.target);
    later(() => setLastHit((t) => (t === d.target ? null : t)), 1800);
    later(() => remove(id), 650);
    sync();
    playCorrect(sound);
    speak(d.target.word.hanzi, rate);
    if (x.hits >= total) return later(finish, 900);
    // Nothing left in the sky? Bring the next one right away.
    if (!dropsRef.current.some((y) => y.status === "falling")) spawn();
  };

  // Animation and timer callbacks outlive a render, so they go through this ref.
  const live = useRef({ onLand, onWritten, spawn, finish });
  live.current = { onLand, onWritten, spawn, finish };
  const landRef = useCallback((id: number) => live.current.onLand(id), []);

  // Size the writing pad to the space available.
  useEffect(() => {
    const measure = () => {
      const el = pad.current;
      if (el) setPadSize(Math.floor(Math.min(el.clientWidth - 32, el.clientHeight - 10, 340)));
    };
    measure();
    setReady(true);
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, []);

  // Game clock: 60-second countdown and the steady stream of new drops.
  useEffect(() => {
    if (!ready) return;
    if (dropsRef.current.length === 0) live.current.spawn();
    let last = performance.now();
    const id = window.setInterval(() => {
      const now = performance.now();
      const dt = now - last;
      last = now;
      const x = g.current;
      if (menuOpen.current || waiting.current || x.ended) return;
      x.activeMs += dt;
      x.sinceSpawn += dt;
      if (cfg.mode === "time") {
        x.timeLeft = Math.max(0, TIME_LIMIT - x.activeMs / 1000);
        setHud((h) => ({ ...h, timeLeft: x.timeLeft }));
        if (x.timeLeft <= 0) return live.current.finish();
      }
      const falling = dropsRef.current.filter((d) => d.status === "falling");
      const newest = falling[falling.length - 1];
      // Keep the rain coming. Landing times are spaced out in spawn(), so more in the sky isn't harder.
      const gap = newest ? Math.min(4500, Math.max(1800, timeFor(newest.target.char, cfg, x.hits) * 0.3)) : 0;
      if (falling.length < 3 && x.sinceSpawn >= gap) live.current.spawn();
    }, 100);
    return () => window.clearInterval(id);
  }, [ready, cfg]);

  useEffect(
    () => () => {
      timers.current.forEach((id) => window.clearTimeout(id));
      anims.current.forEach((a) => a.cancel());
      writer.current?.cancelQuiz();
    },
    []
  );

  // A fresh writing quiz whenever the drop to write changes.
  const activeId = active?.id ?? null;
  useEffect(() => {
    const box = writerBox.current;
    const d = dropsRef.current.find((x) => x.id === activeId);
    if (!box) return;
    writer.current?.cancelQuiz();
    writer.current = null;
    box.innerHTML = "";
    g.current.mistakes = 0;
    g.current.hinted = false;
    setHud((h) => ({ ...h, mistakes: 0 }));
    if (!d || g.current.ended) return;
    let cancelled = false;
    // Guide lines: clear the first time, faint the second, then none.
    const writes = chars.current[d.target.char] ?? 0;
    const guided = cfg.outline && writes < 2;
    loadHanziWriter().then((HW) => {
      if (cancelled) return;
      const w = HW.create(box, d.target.char, {
        width: padSize,
        height: padSize,
        padding: 10,
        showCharacter: false,
        showOutline: guided,
        showHintAfterMisses: 2,
        highlightOnComplete: true,
        drawingWidth: Math.round(padSize / 11),
        drawingFadeDuration: 250,
        strokeColor: "#1b1410",
        drawingColor: "#1b1410",
        outlineColor: writes === 0 || !guided ? "#dccaa6" : "#ebdec4",
        highlightColor: "#c8372d",
        radicalColor: null,
        charDataLoader,
        onLoadCharDataError: () => {
          // No stroke data: let it pass without penalty.
          if (!cancelled) live.current.onWritten(d.id, 0, true);
        },
      });
      writer.current = w;
      w.quiz({
        onMistake: (s) => {
          g.current.mistakes = s.totalMistakes;
          if (s.mistakesOnStroke >= 2) g.current.hinted = true;
          setHud((h) => ({ ...h, mistakes: s.totalMistakes }));
        },
        onComplete: ({ totalMistakes }) => !cancelled && live.current.onWritten(d.id, totalMistakes, guided),
      });
    });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeId, padSize]);

  const pause = () => {
    if (menuOpen.current || g.current.ended) return;
    menuOpen.current = true;
    setPaused(true);
    stopRain();
  };
  const resume = () => {
    menuOpen.current = false;
    setPaused(false);
    resumeRain();
  };
  const hint = () => {
    if (!active) return;
    g.current.hinted = true;
    void writer.current?.showOutline();
  };

  // Pause for the back button and when the app goes to the background (e.g. a phone notification).
  useEffect(() => {
    backRef.current = pause;
    const onVis = () => document.hidden && pause();
    document.addEventListener("visibilitychange", onVis);
    return () => {
      backRef.current = null;
      document.removeEventListener("visibilitychange", onVis);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const pill = "flex min-h-[36px] items-center gap-1.5 rounded-full border border-white/15 bg-black/40 px-3 text-sm font-bold";

  return (
    <div className="on-night fixed inset-0 z-40 mx-auto flex max-w-lg select-none flex-col overflow-hidden" style={{ background: SKY, touchAction: "none" }}>
      {/* Sky */}
      <div className="relative min-h-0 flex-1 overflow-hidden">
        <Stars />
        <Horizon flash={!!landed} key={landed?.id ?? 0} />

        {drops.map((d) => (
          <FallingDrop key={d.id} drop={d} show={cfg.show} active={d.id === activeId} register={register} onLand={landRef} />
        ))}

        {/* HUD */}
        <div className="absolute inset-x-0 top-0 z-30 flex items-center gap-2 px-3 pt-2 text-[#f4ead2]">
          <span className={cx(pill, "text-[#e3ae4c]")} aria-label={`คะแนน ${hud.score}`}>
            <Icon name="trophy" size={16} /> {hud.score}
          </span>
          {cfg.mode === "stage" ? (
            <span className={pill} aria-label={`เขียนได้ ${hud.done} จาก ${total} ตัว`}>
              <Icon name="flag" size={16} /> {hud.done}/{total}
            </span>
          ) : (
            <span className={cx(pill, "tabular-nums", hud.timeLeft <= 10 && "text-[#ff8a80]")} aria-label="เวลาที่เหลือ">
              <Icon name="clock" size={16} /> {Math.ceil(hud.timeLeft)}
            </span>
          )}
          {hud.combo >= 2 && (
            <span key={hud.combo} className="animate-pop rounded-full bg-[#e3ae4c] px-2.5 py-1 text-xs font-extrabold text-[#1b1726]">
              x{hud.combo}
            </span>
          )}
          {cfg.mode === "stage" && (
            <span className={cx(pill, "ml-auto gap-0.5 px-2.5")} role="img" aria-label={`เหลือ ${hud.lives} ชีวิต`}>
              {Array.from({ length: LIVES }, (_, k) => (
                <Icon key={k} name="heart" size={17} className={k < hud.lives ? "text-[#ff6b5e]" : "text-white/40"} fill={k < hud.lives ? "currentColor" : "none"} />
              ))}
            </span>
          )}
          <button onClick={pause} aria-label="หยุดชั่วคราว" className={cx("flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-white/15 bg-black/40", cfg.mode === "time" && "ml-auto")}>
            <span className="flex gap-1">
              <span className="h-3.5 w-1 rounded bg-current" />
              <span className="h-3.5 w-1 rounded bg-current" />
            </span>
          </button>
        </div>

        {landed && (
          <div role="alert" className="absolute inset-x-3 top-[58px] z-30 flex items-center gap-2 rounded-2xl border border-[#ff6b5e]/50 bg-[#1b1424]/95 py-1.5 pl-4 pr-1.5 text-[#f4ead2]">
            <p className="flex-1 text-sm leading-snug">
              <b>{lost ? "กำแพงแตกแล้ว" : "ถึงกำแพงแล้ว ฝนหยุดรอ"}</b>
              <span className="block text-white/85">{lost ? "ไปดูคำที่ควรทบทวนกัน" : "เขียนตามเส้นให้จบ แล้วตัวนี้จะกลับมาอีกครั้ง"}</span>
            </p>
            {!lost && (
              <button onClick={() => leaveLanded(landed.id)} className="min-h-[44px] rounded-xl px-3 text-sm font-semibold">
                ข้าม
              </button>
            )}
          </div>
        )}
      </div>

      {/* Writing paper */}
      <div className="on-paper flex h-[min(49dvh,calc(100vw+2.75rem))] shrink-0 flex-col bg-[#f1e6d0] text-[#3b2c22]">
        <div className="flex h-11 shrink-0 items-center gap-2 pl-4 pr-1 text-sm">
          <p className="min-w-0 flex-1 truncate" role="status">
            {lastHit ? (
              <span className="font-semibold text-[#17603f]">
                <span lang="zh-CN" className="font-han text-base">
                  {lastHit.char}
                </span>{" "}
                {lastHit.syllable} = <Meaning t={lastHit} />
              </span>
            ) : active && hud.mistakes > 0 ? (
              <span className="font-semibold text-[#9a3209]">ผิด {hud.mistakes} ครั้ง ผิดขีดเดิม 2 ครั้งจะมีขีดนำ</span>
            ) : active && (cfg.show === "both" || landed) ? (
              <>
                <b style={{ color: `var(--tone-${toneOf(active.target.syllable)})` }}>{active.target.syllable}</b> <Meaning t={active.target} />
              </>
            ) : active ? (
              cfg.show === "hanzi" ? "เขียนตัวที่มีกรอบสว่าง" : context(active.target)
            ) : (
              "รอตัวถัดไป"
            )}
          </p>
          <button onClick={hint} disabled={!active} className="flex min-h-[44px] shrink-0 items-center gap-1 px-3 font-semibold disabled:opacity-60">
            <Icon name="bulb" size={18} /> ขอเส้นนำ
          </button>
        </div>
        <div ref={pad} className="relative flex min-h-0 flex-1 items-start justify-center">
          <div
            onPointerDown={() => setTouched(true)}
            className={cx("relative rounded-lg border-[3px] bg-[#f7ecd6] transition-colors", lastHit ? "border-[#23805f]" : landed ? "border-[#c8372d]" : "border-[#b9a27e]")}
            style={{ width: padSize, height: padSize }}
          >
            {/* 米字格 grid */}
            <svg className="pointer-events-none absolute inset-0 h-full w-full" viewBox="0 0 100 100" aria-hidden>
              <g stroke="#d9c49e" strokeWidth=".5" strokeDasharray="2 2">
                <line x1="50" y1="0" x2="50" y2="100" />
                <line x1="0" y1="50" x2="100" y2="50" />
                <line x1="0" y1="0" x2="100" y2="100" />
                <line x1="100" y1="0" x2="0" y2="100" />
              </g>
            </svg>
            <div ref={writerBox} className="absolute inset-0" />
            {!touched && <span className="pointer-events-none absolute inset-x-0 bottom-2 text-center text-sm font-semibold text-[#6b5a52]">ใช้นิ้วเขียนตรงนี้</span>}
          </div>
        </div>
      </div>

      {/* Pause menu */}
      {paused && (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/70 p-6" role="dialog" aria-modal="true" aria-label="หยุดชั่วคราว">
          <div className="w-full max-w-xs rounded-3xl bg-[#262b3f] p-6 text-center text-[#f4ead2]">
            <p className="text-2xl font-bold">หยุดชั่วคราว</p>
            <p className="mt-1 text-white/80">คะแนน {hud.score}</p>
            <button autoFocus onClick={resume} className="mt-5 min-h-[48px] w-full rounded-2xl bg-[#c8372d] font-bold text-white">
              เล่นต่อ
            </button>
            <button onClick={finish} className="mt-2 min-h-[48px] w-full rounded-2xl bg-white/10 font-semibold">
              จบเกมและดูผล
            </button>
            <button onClick={onQuit} className="mt-2 min-h-[44px] w-full text-sm text-white/80">
              ออก (ไม่ได้ XP ของรอบนี้)
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
