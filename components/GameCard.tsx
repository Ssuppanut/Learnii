import Link from "next/link";
import type { ReactNode } from "react";
import type { GameId, GameMeta } from "@/lib/games";
import { cx } from "@/lib/utils";
import { Icon } from "./icons";
import { ToneLine } from "./ToneLine";

const Zh = ({ children, className }: { children: ReactNode; className?: string }) => (
  <span lang="zh-CN" className={cx("font-hanserif font-bold leading-none text-ink", className)}>
    {children}
  </span>
);

/** 人 from the stroke data: first stroke written, second still to write. */
const REN = [
  "M 475 485 Q 547 653 563 683 Q 573 695 565 708 Q 558 721 519 742 Q 491 757 480 754 Q 462 750 465 730 Q 484 537 292 308 Q 280 296 269 284 Q 212 217 68 102 Q 58 92 66 89 Q 76 86 90 92 Q 190 138 274 210 Q 380 294 462 456 L 475 485 Z",
  "M 462 456 Q 480 423 575 292 Q 666 171 733 101 Q 764 67 793 69 Q 881 75 958 79 Q 991 80 992 89 Q 993 98 956 112 Q 772 178 740 205 Q 617 304 490 466 Q 481 476 475 485 C 457 509 447 482 462 456 Z",
];

/** What you do in each game, shown with real content instead of an icon (drawn for a 64px square). */
const SAMPLES: Record<GameId, ReactNode> = {
  storm: <Zh className="text-4xl">雨</Zh>,
  meaning: (
    <span className="flex flex-col items-center gap-2">
      <Zh className="text-[1.7rem]">水</Zh>
      <span className="text-[11px] font-semibold leading-none text-brand">น้ำ</span>
    </span>
  ),
  reverse: (
    <span className="flex flex-col items-center gap-1">
      <span className="text-sm font-semibold leading-none text-ink">น้ำ</span>
      <span className="flex gap-1">
        <Zh className="text-lg text-ink-faint">火</Zh>
        <Zh className="text-lg text-brand">水</Zh>
      </span>
    </span>
  ),
  flashcards: (
    <span className="relative block h-11 w-9">
      <span className="absolute inset-0 translate-x-1.5 translate-y-1 rotate-6 rounded border border-line bg-surface-2" />
      <span className="absolute inset-0 flex items-center justify-center rounded border border-ink-faint bg-surface">
        <Zh className="text-2xl">茶</Zh>
      </span>
    </span>
  ),
  match: (
    <svg width="54" height="46" viewBox="0 0 54 46">
      <path d="M17 11 35 35M17 35 35 11" stroke="var(--brand)" strokeWidth="1.8" strokeLinecap="round" />
      <g fill="var(--ink)" fontSize="14" fontWeight="700">
        <text x="1" y="16" lang="zh-CN">人</text>
        <text x="1" y="40" lang="zh-CN">水</text>
      </g>
      <g fill="var(--ink-soft)" fontSize="10">
        <text x="38" y="15">น้ำ</text>
        <text x="38" y="39">คน</text>
      </g>
    </svg>
  ),
  listening: (
    <span className="flex items-center gap-0.5 text-sky">
      {[8, 18, 30, 14, 24, 10].map((h, i) => (
        <span key={i} className="w-1 rounded-full bg-current" style={{ height: h }} />
      ))}
    </span>
  ),
  pinyin: (
    <span className="flex flex-col items-center gap-0.5">
      <ToneLine tone={2} width={34} />
      <ToneLine tone={4} width={34} />
    </span>
  ),
  writing: (
    <svg width="50" height="50" viewBox="0 0 1024 1024">
      <g transform="translate(0 900) scale(1 -1)">
        <path d={REN[1]} fill="var(--line)" />
        <path d={REN[0]} fill="var(--ink)" />
      </g>
    </svg>
  ),
  sentence: (
    <span className="flex gap-0.5">
      {["我", "喝", "茶"].map((c, i) => (
        <span key={c} className={cx("rounded-sm border border-ink-faint bg-surface px-px py-0.5", i === 1 && "-translate-y-1.5 border-brand")}>
          <Zh className="text-base">{c}</Zh>
        </span>
      ))}
    </span>
  ),
};

const ON_GRID: GameId[] = ["meaning", "writing"];

export function GameSample({ id, size = "md" }: { id: GameId; size?: "md" | "lg" }) {
  return (
    <span aria-hidden className={cx("flex shrink-0 items-center justify-center rounded-lg", size === "lg" ? "h-24 w-24" : "h-16 w-16", ON_GRID.includes(id) ? "mizige" : "bg-surface-2")}>
      <span className={size === "lg" ? "scale-[1.4]" : undefined}>{SAMPLES[id]}</span>
    </span>
  );
}

export function GameRow({ game, best }: { game: GameMeta; best?: number }) {
  return (
    <li>
      <Link href={`/games/${game.id}`} className="flex items-center gap-4 py-2.5">
        <GameSample id={game.id} />
        <span className="min-w-0 flex-1">
          <span className="block font-semibold">{game.title}</span>
          <span className="block text-sm leading-snug text-ink-soft">{game.desc}</span>
          {!!best && <span className="block text-xs text-gold">สถิติ {best}</span>}
        </span>
        <Icon name="right" size={18} className="text-ink-faint" />
      </Link>
    </li>
  );
}

export function ProgressBar({ value, className, color = "bg-brand" }: { value: number; className?: string; color?: string }) {
  return (
    <div className={cx("h-2 overflow-hidden rounded-full bg-surface-2", className)}>
      <div className={cx("h-full origin-left rounded-full transition-transform duration-200", color)} style={{ transform: `scaleX(${Math.max(0, Math.min(1, value || 0))})` }} />
    </div>
  );
}
