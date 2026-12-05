"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type HanziWriter from "hanzi-writer";
import { GAME_MAP, pickWords } from "@/lib/games";
import { charDataLoader, loadHanziWriter } from "@/lib/hanziWriter";
import { toneOf } from "@/lib/pinyin";
import { playCorrect, playFinish, playWrong } from "@/lib/sound";
import { speak } from "@/lib/speech";
import { useStore, type AppState } from "@/lib/store";
import { cx, shuffle } from "@/lib/utils";
import { byLevel, type Word } from "@/lib/words";
import { Icon } from "../../icons";
import { Results } from "../Results";
import type { GameResult } from "../types";
import { Horizon, SKY, Stars, WALL_HEIGHT } from "./Scene";

type Mode = "stage" | "time";
type Show = "both" | "hanzi" | "pinyin" | "meaning";

interface Config {
  level: 1 | 2;
  mode: Mode;
  show: Show;
  outline: boolean;
  count: number;
}

interface Target {
  char: string;
  syllable: string;
  word: Word;
}

const CONFIG_KEY = "learnii-storm";
const DEFAULT_CONFIG: Config = { level: 1, mode: "stage", show: "both", outline: false, count: 15 };
const TIME_LIMIT = 60;
const LIVES = 3;
const META = GAME_MAP.get("storm")!;

const SHOW_LABEL: Record<Show, string> = { both: "汉 + pīn", hanzi: "汉", pinyin: "pīn", meaning: "ความหมาย" };
const SHOW_HINT: Record<Show, string> = {
  both: "เห็นตัวอักษรและพินอิน — เขียนตามให้ทัน",
  hanzi: "เห็นแค่ตัวอักษร",
  pinyin: "เห็นพินอินกับความหมาย — ต้องจำตัวอักษรเอง",
  meaning: "เห็นแค่ความหมาย — ยากที่สุด",
};

/** Single characters to write, unmastered words first. Meaning mode uses one-character words only. */
function buildTargets(cfg: Config, state: AppState): Target[] {
  const words = byLevel(cfg.level).filter((w) => cfg.show !== "meaning" || w.hanzi.length === 1);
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

function loadConfig(): Config {
  try {
    return { ...DEFAULT_CONFIG, ...JSON.parse(localStorage.getItem(CONFIG_KEY) ?? "{}") };
  } catch {
    return DEFAULT_CONFIG;
  }
}

export function InkStorm() {
  const { state, ready, finishGame } = useStore();
  const [cfg, setCfg] = useState<Config>(DEFAULT_CONFIG);
  const [phase, setPhase] = useState<"setup" | "play" | "done">("setup");
  const [targets, setTargets] = useState<Target[]>([]);
  const [result, setResult] = useState<GameResult | null>(null);
  const [round, setRound] = useState(0);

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

  const start = () => {
    setTargets(buildTargets(cfg, state));
    setResult(null);
    setRound((r) => r + 1);
    setPhase("play");
  };

  const end = useCallback(
    (r: GameResult) => {
      finishGame("storm", r.xp, r.score);
      playFinish(state.settings.sound);
      setResult(r);
      setPhase("done");
    },
    [finishGame, state.settings.sound]
  );

  if (phase === "done" && result) {
    return <Results game={META} result={result} onAgain={start} onSetup={() => setPhase("setup")} />;
  }
  if (phase === "play") {
    return <StormPlay key={round} cfg={cfg} targets={targets} onEnd={end} onQuit={() => setPhase("setup")} />;
  }

  return (
    <div className="relative flex min-h-dvh flex-col overflow-hidden text-[#f4ead2]" style={{ background: SKY }}>
      <Stars />
      <div className="relative z-10 flex items-center justify-between px-4 py-3">
        <Link href="/games" aria-label="กลับ" className="flex h-11 w-11 items-center justify-center rounded-full bg-white/10">
          <Icon name="x" />
        </Link>
        {state.best.storm > 0 && (
          <span className="flex items-center gap-1 rounded-full border border-[#e3ae4c]/50 bg-black/20 px-3 py-1.5 text-sm font-semibold text-[#e3ae4c]">
            <Icon name="trophy" size={16} /> {state.best.storm}
          </span>
        )}
      </div>

      <div className="relative z-10 px-5 pt-4">
        <p className="font-hanserif text-6xl font-bold text-[#ff6b5e] drop-shadow-[0_0_18px_rgba(255,107,94,.45)]">字雨</p>
        <h1 className="mt-1 text-3xl font-bold">ฝนอักษร</h1>
        <p className="mt-1 max-w-xs text-[#f4ead2]/75">ตัวอักษรกำลังตกใส่กำแพงเมือง! เขียนให้ถูกตามลำดับขีดเพื่อทำลายก่อนถึงกำแพง</p>
        <div className="mt-3 flex gap-2 text-xs">
          <span className="rounded-full border border-[#e3ae4c]/60 px-3 py-1 text-[#e3ae4c]">ฝึกลำดับขีด</span>
          <span className="rounded-full border border-[#e3ae4c]/60 px-3 py-1 text-[#e3ae4c]">เขียนด้วยนิ้ว</span>
        </div>
      </div>

      {/* falling preview */}
      <div className="storm-float pointer-events-none absolute right-6 top-20 z-0">
        <Talisman char="雨" syllable="yǔ" show="both" />
      </div>
      <div className="flex-1" />
      <div className="relative h-[136px]">
        <Horizon />
      </div>

      <div className="relative z-10 -mt-2 rounded-t-3xl bg-[#262b3f] px-4 pb-6 pt-5 shadow-[0_-10px_30px_rgba(0,0,0,.35)]">
        <div className="flex gap-2">
          {([1, 2] as const).map((lv) => (
            <button key={lv} onClick={() => update({ level: lv })} className={cx("rounded-full border px-4 py-2 text-sm font-semibold", cfg.level === lv ? "border-[#f4ead2] bg-[#f4ead2] text-[#1b1726]" : "border-white/20 text-white/70")}>
              HSK {lv}
            </button>
          ))}
        </div>

        <Segment
          value={cfg.mode}
          onChange={(mode) => update({ mode })}
          options={[
            { v: "stage", l: "🚩 ผ่านด่าน" },
            { v: "time", l: "⏱ 60 วินาที" },
          ]}
        />
        {cfg.mode === "stage" && (
          <div className="mt-2 flex items-center gap-2 text-sm text-white/70">
            <span>จำนวนตัว</span>
            {[10, 15, 20].map((n) => (
              <button key={n} onClick={() => update({ count: n })} className={cx("rounded-full px-3 py-1 font-semibold", cfg.count === n ? "bg-white/20 text-white" : "text-white/60")}>
                {n}
              </button>
            ))}
            <span className="ml-auto">❤️ × {LIVES}</span>
          </div>
        )}

        <Segment value={cfg.show} onChange={(show) => update({ show })} options={(Object.keys(SHOW_LABEL) as Show[]).map((v) => ({ v, l: SHOW_LABEL[v] }))} />
        <p className="mt-1.5 text-xs text-white/55">{SHOW_HINT[cfg.show]}</p>

        <button onClick={() => update({ outline: !cfg.outline })} className="mt-3 flex w-full items-center justify-between rounded-2xl bg-white/5 px-4 py-3 text-left" role="switch" aria-checked={cfg.outline}>
          <span>
            <span className="block text-sm font-semibold">แสดงเส้นนำ</span>
            <span className="text-xs text-white/55">เห็นเงาตัวอักษรบนกระดาษ (เหมาะสำหรับมือใหม่)</span>
          </span>
          <span className={cx("relative h-7 w-12 shrink-0 rounded-full transition", cfg.outline ? "bg-[#4cc497]" : "bg-white/20")}>
            <span className={cx("absolute top-1 h-5 w-5 rounded-full bg-white transition-all", cfg.outline ? "left-6" : "left-1")} />
          </span>
        </button>

        <button onClick={start} disabled={!ready} className="mt-4 w-full rounded-2xl bg-[#d23a2e] py-4 text-lg font-bold text-white shadow-[0_4px_0_#8f2119] active:translate-y-0.5 active:shadow-none disabled:opacity-50">
          เริ่มป้องกันกำแพง
        </button>
      </div>
    </div>
  );
}

function Segment<T extends string>({ value, onChange, options }: { value: T; onChange: (v: T) => void; options: { v: T; l: string }[] }) {
  return (
    <div className="mt-3 flex rounded-2xl bg-black/25 p-1">
      {options.map((o) => (
        <button key={o.v} onClick={() => onChange(o.v)} className={cx("flex-1 rounded-xl py-2.5 text-sm font-semibold transition", value === o.v ? "bg-[#f4ead2] text-[#1b1726]" : "text-white/70")}>
          {o.l}
        </button>
      ))}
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
          "relative flex min-w-[76px] max-w-[170px] flex-col items-center rounded-xl border-2 border-[#c8372d] bg-[#f7ecd6] px-3 pb-2 pt-1.5 text-[#1b1410] transition-all duration-300",
          active ? "shadow-[0_0_0_3px_#e3ae4c,0_0_34px_8px_rgba(227,174,76,.7)]" : "shadow-[0_0_24px_rgba(255,190,120,.35)]",
          waiting && "scale-[.82] opacity-80"
        )}
      >
        {showPy && (
          <span className="text-sm font-semibold" style={{ color: `var(--tone-${tone})`, filter: "saturate(1.2) brightness(.85)" }}>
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
        {(show === "pinyin" || show === "meaning") && meaning && <span className="mt-0.5 text-center text-xs leading-tight text-[#5b4636]">{meaning}</span>}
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
  status: "falling" | "hit" | "miss";
  gain?: number;
}

const TOP = 64; // px below the HUD where drops appear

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
    const dist = Math.max(80, sky.clientHeight - WALL_HEIGHT - node.offsetHeight - TOP + 6);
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
    <div ref={el} className={cx("absolute", active ? "z-20" : "z-10")} style={{ left: `${drop.x}%`, top: TOP, transform: "translate(-50%, 0)" }}>
      <div className={cx(drop.status === "hit" && "storm-burst", drop.status === "miss" && "storm-miss opacity-60")}>
        <Talisman char={drop.target.char} syllable={drop.target.syllable} meaning={context(drop.target)} show={show} active={active} waiting={!active && drop.status === "falling"} />
      </div>
      {drop.status === "hit" && (
        <>
          {PARTICLES.map((p, k) => (
            <span key={k} className="storm-particle absolute left-1/2 top-1/2 h-2.5 w-2.5 rounded-full" style={{ background: p.c, ["--dx" as string]: p.dx, ["--dy" as string]: p.dy }} />
          ))}
          <span className="animate-pop absolute -top-6 left-1/2 -translate-x-1/2 whitespace-nowrap text-lg font-extrabold text-[#e3ae4c] drop-shadow">+{drop.gain}</span>
        </>
      )}
    </div>
  );
}

function StormPlay({ cfg, targets, onEnd, onQuit }: { cfg: Config; targets: Target[]; onEnd: (r: GameResult) => void; onQuit: () => void }) {
  const { state, answer } = useStore();
  const { sound, rate } = state.settings;
  const [drops, setDrops] = useState<Drop[]>([]);
  const [paused, setPaused] = useState(false);
  const [hud, setHud] = useState({ score: 0, combo: 0, lives: LIVES, timeLeft: TIME_LIMIT, mistakes: 0, spawned: 0, done: 0 });
  const [wallFlash, setWallFlash] = useState(0);
  const [missNote, setMissNote] = useState<Target | null>(null);
  const [padSize, setPadSize] = useState(240);
  const [ready, setReady] = useState(false);

  const pad = useRef<HTMLDivElement>(null);
  const writerBox = useRef<HTMLDivElement>(null);
  const writer = useRef<HanziWriter | null>(null);
  const anims = useRef(new Map<number, Animation>());
  const dropsRef = useRef<Drop[]>([]);
  const pausedRef = useRef(false);
  const timers = useRef<number[]>([]);
  const g = useRef({
    score: 0, combo: 0, bestCombo: 0, lives: LIVES, hits: 0, misses: 0, activeMs: 0, timeLeft: TIME_LIMIT,
    mistakes: 0, hinted: false, ended: false, missed: [] as Word[], spawned: 0, sinceSpawn: 0, nextId: 1,
  });

  const total = cfg.mode === "stage" ? Math.min(cfg.count, targets.length) : Infinity;
  const order = useMemo(() => (cfg.mode === "time" ? [...targets, ...shuffle(targets), ...shuffle(targets)] : targets), [cfg.mode, targets]);
  // Recall modes (pinyin / meaning) get more time.
  const recall = cfg.show === "both" || cfg.show === "hanzi" ? 1 : 1.35;

  const commit = (next: Drop[]) => {
    dropsRef.current = next;
    setDrops(next);
  };
  const sync = () => {
    const x = g.current;
    setHud((h) => ({ ...h, score: x.score, combo: x.combo, lives: x.lives, timeLeft: x.timeLeft, mistakes: x.mistakes, spawned: x.spawned, done: x.hits + x.misses }));
  };
  const later = (fn: () => void, ms: number) => timers.current.push(window.setTimeout(fn, ms));
  const remove = (id: number) => commit(dropsRef.current.filter((d) => d.id !== id));

  /** The drop to write is the one that will land first. */
  const active = drops.find((d) => d.status === "falling") ?? null;

  const finish = useCallback(() => {
    const x = g.current;
    if (x.ended) return;
    x.ended = true;
    anims.current.forEach((a) => a.pause());
    writer.current?.cancelQuiz();
    const minutes = Math.max(x.activeMs / 60000, 1 / 60);
    const cpm = Math.round((x.hits / minutes) * 10) / 10;
    const wrong = Array.from(new Map(x.missed.map((w) => [w.hanzi, w])).values());
    const defended = cfg.mode === "stage" && x.lives > 0 && x.hits + x.misses >= total;
    onEnd({
      correct: x.hits,
      total: x.hits + x.misses,
      xp: x.hits * 12 + (defended ? 20 : 0),
      score: x.score,
      wrong,
      note: `เขียนได้ ${cpm} ตัว/นาที · คอมโบสูงสุด ${x.bestCombo}${defended ? " · ป้องกันกำแพงสำเร็จ +20 XP" : ""}`,
    });
  }, [onEnd, cfg.mode, total]);

  const checkStageEnd = useCallback(() => {
    const x = g.current;
    if (cfg.mode !== "stage") return;
    if (x.lives <= 0 || x.hits + x.misses >= total) later(finish, 700);
  }, [cfg.mode, total, finish]);

  const spawn = useCallback(() => {
    const x = g.current;
    if (x.ended || x.spawned >= total) return;
    const target = order[x.spawned % order.length];
    const now = performance.now();
    // Base time to cross the sky shrinks as you get better.
    const base = (cfg.level === 1 ? 17000 : 15500) * recall * Math.max(0.55, 1 - x.hits * 0.022);
    // Never land before the drop ahead of it, so the lowest drop is always the one to write.
    const last = [...dropsRef.current].reverse().find((d) => d.status === "falling");
    const duration = Math.max(base, last ? last.landsAt - now + 2200 : 0);
    // Keep new drops away from the previous one horizontally.
    let xPos = 18 + Math.random() * 64;
    if (last && Math.abs(last.x - xPos) < 22) xPos = last.x < 50 ? 58 + Math.random() * 24 : 18 + Math.random() * 24;
    const drop: Drop = { id: x.nextId++, target, x: xPos, duration, landsAt: now + duration, status: "falling" };
    x.spawned++;
    x.sinceSpawn = 0;
    commit([...dropsRef.current, drop]);
    sync();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [order, total, cfg.level, recall]);

  const register = useCallback((id: number, a: Animation | null) => {
    if (a) {
      anims.current.set(id, a);
      if (pausedRef.current) a.pause();
    } else anims.current.delete(id);
  }, []);

  const onLand = useCallback(
    (id: number) => {
      const d = dropsRef.current.find((x) => x.id === id);
      const x = g.current;
      if (!d || d.status !== "falling" || x.ended) return;
      x.combo = 0;
      x.misses++;
      x.missed.push(d.target.word);
      if (cfg.mode === "stage") x.lives--;
      if (d.target.word.hanzi.length === 1) answer(d.target.word.hanzi, false);
      commit(dropsRef.current.map((y) => (y.id === id ? { ...y, status: "miss" } : y)));
      setWallFlash((n) => n + 1);
      setMissNote(d.target);
      later(() => setMissNote((m) => (m === d.target ? null : m)), 2200);
      later(() => remove(id), 500);
      sync();
      playWrong(sound);
      speak(d.target.char, rate);
      checkStageEnd();
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [cfg.mode, answer, sound, rate, checkStageEnd]
  );

  const onHit = useCallback(
    (id: number, mistakes: number) => {
      const d = dropsRef.current.find((x) => x.id === id);
      const x = g.current;
      if (!d || d.status !== "falling" || x.ended) return;
      const a = anims.current.get(id);
      const progress = a && a.currentTime !== null ? Number(a.currentTime) / d.duration : 1;
      a?.pause();
      x.combo++;
      x.bestCombo = Math.max(x.bestCombo, x.combo);
      x.hits++;
      const base = 10 + Math.round((1 - progress) * 10) + (mistakes === 0 && !x.hinted ? 5 : 0);
      const gain = Math.round(base * (1 + Math.min(x.combo - 1, 10) * 0.1));
      x.score += gain;
      if (d.target.word.hanzi.length === 1) answer(d.target.word.hanzi, mistakes <= 3);
      commit(dropsRef.current.map((y) => (y.id === id ? { ...y, status: "hit", gain } : y)));
      later(() => remove(id), 650);
      sync();
      playCorrect(sound);
      speak(d.target.char, rate);
      checkStageEnd();
      // Nothing left in the sky? Bring the next one right away.
      if (!dropsRef.current.some((y) => y.status === "falling")) spawn();
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [answer, sound, rate, checkStageEnd, spawn]
  );

  // Size the writing pad to the space available.
  useEffect(() => {
    const measure = () => {
      const el = pad.current;
      if (el) setPadSize(Math.floor(Math.min(el.clientWidth - 32, el.clientHeight - 20, 340)));
    };
    measure();
    setReady(true);
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, []);

  // Game clock: active time, 60-second countdown and the steady stream of new drops.
  useEffect(() => {
    if (!ready) return;
    spawn();
    let last = performance.now();
    const id = window.setInterval(() => {
      const now = performance.now();
      const dt = now - last;
      last = now;
      const x = g.current;
      if (pausedRef.current || x.ended) return;
      x.activeMs += dt;
      x.sinceSpawn += dt;
      if (cfg.mode === "time") {
        x.timeLeft = Math.max(0, TIME_LIMIT - x.activeMs / 1000);
        setHud((h) => ({ ...h, timeLeft: x.timeLeft }));
        if (x.timeLeft <= 0) return finish();
      }
      const falling = dropsRef.current.filter((d) => d.status === "falling").length;
      // New drop every few seconds (faster as you improve), at most 4 in the sky.
      const interval = Math.max(2600, (cfg.level === 1 ? 6500 : 6000) * recall * Math.max(0.45, 1 - x.hits * 0.03));
      if (falling === 0 || (falling < 4 && x.sinceSpawn >= interval)) spawn();
    }, 100);
    return () => window.clearInterval(id);
  }, [ready, cfg.mode, cfg.level, recall, spawn, finish]);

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
    loadHanziWriter().then((HW) => {
      if (cancelled) return;
      const w = HW.create(box, d.target.char, {
        width: padSize,
        height: padSize,
        padding: 10,
        showCharacter: false,
        showOutline: cfg.outline,
        showHintAfterMisses: 2,
        highlightOnComplete: true,
        drawingWidth: Math.round(padSize / 11),
        drawingFadeDuration: 250,
        strokeColor: "#1b1410",
        drawingColor: "#1b1410",
        outlineColor: "#e2d3b5",
        highlightColor: "#c8372d",
        radicalColor: null,
        charDataLoader,
        onLoadCharDataError: () => {
          // No stroke data: let it pass without penalty.
          if (!cancelled) onHit(d.id, 0);
        },
      });
      writer.current = w;
      w.quiz({
        onMistake: (s) => {
          g.current.mistakes = s.totalMistakes;
          setHud((h) => ({ ...h, mistakes: s.totalMistakes }));
        },
        onComplete: ({ totalMistakes }) => !cancelled && onHit(d.id, totalMistakes),
      });
    });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeId, padSize]);

  const pause = () => {
    if (pausedRef.current || g.current.ended) return;
    pausedRef.current = true;
    setPaused(true);
    anims.current.forEach((a) => a.pause());
  };
  const resume = () => {
    if (!pausedRef.current) return;
    pausedRef.current = false;
    setPaused(false);
    const now = performance.now();
    // Re-anchor landing times after the pause, then continue.
    dropsRef.current.forEach((d) => {
      const a = anims.current.get(d.id);
      if (a && d.status === "falling") {
        d.landsAt = now + (d.duration - Number(a.currentTime ?? 0));
        a.play();
      }
    });
  };
  const hint = () => {
    if (!active) return;
    g.current.hinted = true;
    writer.current?.showOutline();
  };

  // Pause when the app goes to the background (e.g. a phone notification).
  useEffect(() => {
    const onVis = () => document.hidden && pause();
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const done = hud.done;
  const padState = drops.some((d) => d.status === "hit") ? "hit" : missNote ? "miss" : "idle";

  return (
    <div className="fixed inset-0 z-40 mx-auto flex max-w-lg select-none flex-col overflow-hidden" style={{ background: SKY, touchAction: "none" }}>
      {/* Sky */}
      <div className="relative min-h-0 flex-1 overflow-hidden">
        <Stars />
        <Horizon flash={wallFlash > 0 && !!missNote} key={wallFlash} />

        {drops.map((d) => (
          <FallingDrop key={d.id} drop={d} show={cfg.show} active={d.id === activeId} register={register} onLand={onLand} />
        ))}

        {/* HUD */}
        <div className="absolute inset-x-0 top-0 z-30 flex items-center gap-2 px-3 pt-3 text-[#f4ead2]">
          <span className="flex items-center gap-1 rounded-full border border-white/15 bg-black/40 px-3 py-1.5 text-sm font-bold text-[#e3ae4c]">
            <Icon name="trophy" size={16} /> {hud.score}
          </span>
          {cfg.mode === "stage" ? (
            <span className="rounded-full border border-white/15 bg-black/40 px-3 py-1.5 text-sm font-bold">
              🚩 {done}/{total}
            </span>
          ) : (
            <span className={cx("rounded-full border border-white/15 bg-black/40 px-3 py-1.5 text-sm font-bold tabular-nums", hud.timeLeft <= 10 && "text-[#ff6b5e]")}>
              ⏱ {Math.ceil(hud.timeLeft)}
            </span>
          )}
          {hud.combo >= 2 && (
            <span key={hud.combo} className="animate-pop rounded-full bg-[#e3ae4c] px-2.5 py-1 text-xs font-extrabold text-[#1b1726]">
              x{hud.combo}
            </span>
          )}
          <span className="ml-auto flex gap-0.5 rounded-full border border-white/15 bg-black/40 px-2.5 py-1.5 text-sm">
            {cfg.mode === "stage" ? Array.from({ length: LIVES }, (_, k) => <span key={k} className={k < hud.lives ? "" : "opacity-25 grayscale"}>❤️</span>) : "∞"}
          </span>
          <button onClick={pause} aria-label="หยุดชั่วคราว" className="flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-black/40">
            <span className="flex gap-1">
              <span className="h-3.5 w-1 rounded bg-current" />
              <span className="h-3.5 w-1 rounded bg-current" />
            </span>
          </button>
        </div>
        {cfg.mode === "stage" && (
          <div className="absolute inset-x-3 top-[56px] z-30 h-1 overflow-hidden rounded-full bg-white/10">
            <div className="h-full bg-[#4cc497] transition-[width]" style={{ width: `${(done / total) * 100}%` }} />
          </div>
        )}

        {missNote && (
          <div key={missNote.char + done} className="animate-pop pointer-events-none absolute inset-x-8 top-[66px] z-30 rounded-2xl border border-[#ff6b5e]/40 bg-black/55 px-4 py-1.5 text-center text-[#f4ead2]">
            <span className="font-han text-2xl">{missNote.char}</span>{" "}
            <span style={{ color: `var(--tone-${toneOf(missNote.syllable)})` }}>{missNote.syllable}</span>
            <span className="block text-xs text-white/70">
              ตกถึงกำแพง! {missNote.word.hanzi.length > 1 ? `${missNote.word.hanzi} (${missNote.word.pinyin}) · ` : ""}
              {missNote.word.meaning}
            </span>
          </div>
        )}
      </div>

      {/* Writing paper */}
      <div ref={pad} className="relative flex h-[min(44dvh,100vw)] shrink-0 items-center justify-center bg-[#efe3cb]">
        <div
          className={cx("relative rounded-lg border-[3px] bg-[#f7ecd6] transition-colors", padState === "hit" ? "border-[#23805f]" : padState === "miss" ? "border-[#c8372d]" : "border-[#b9a27e]")}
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
        </div>
        <button
          onClick={hint}
          disabled={!active || cfg.outline}
          aria-label="ดูเส้นนำ"
          className="absolute bottom-3 left-3 flex h-11 w-11 items-center justify-center rounded-full border border-[#b9a27e] bg-[#f7ecd6] text-[#6b5a52] disabled:opacity-40"
        >
          <Icon name="bulb" size={20} />
        </button>
        {hud.mistakes > 0 && active && <span className="absolute bottom-4 right-4 text-xs font-semibold text-[#c2410c]">ผิด {hud.mistakes} ขีด</span>}
        {!active && !g.current.ended && <span className="absolute text-sm text-[#6b5a52]">รอตัวอักษร…</span>}
      </div>

      {/* Pause menu */}
      {paused && (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/60 p-6 backdrop-blur-sm">
          <div className="animate-pop w-full max-w-xs rounded-3xl bg-[#262b3f] p-6 text-center text-[#f4ead2]">
            <p className="font-hanserif text-4xl">暂停</p>
            <p className="mt-1 text-white/70">หยุดชั่วคราว · คะแนน {hud.score}</p>
            <button onClick={resume} className="mt-5 w-full rounded-2xl bg-[#d23a2e] py-3 font-bold text-white shadow-[0_3px_0_#8f2119]">
              เล่นต่อ
            </button>
            <button onClick={finish} className="mt-2 w-full rounded-2xl bg-white/10 py-3 font-semibold">
              จบเกมและดูผล
            </button>
            <button onClick={onQuit} className="mt-2 w-full py-2 text-sm text-white/60">
              ออก (ไม่บันทึก)
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
