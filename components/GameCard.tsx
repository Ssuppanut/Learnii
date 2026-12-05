import Link from "next/link";
import type { GameMeta } from "@/lib/games";
import { cx } from "@/lib/utils";
import { Icon } from "./icons";

const TINT: Record<GameMeta["color"], string> = {
  brand: "bg-brand-tint text-brand",
  gold: "bg-gold-tint text-gold",
  jade: "bg-jade-tint text-jade",
  sky: "bg-sky-tint text-sky",
};

export function GameCard({ game, best, compact }: { game: GameMeta; best?: number; compact?: boolean }) {
  return (
    <Link href={`/games/${game.id}`} className="card group flex flex-col gap-2 p-3.5 transition hover:-translate-y-0.5 hover:shadow-sm active:scale-[.98]">
      <div className="flex items-start justify-between">
        <span className={cx("flex h-11 w-11 items-center justify-center rounded-xl", TINT[game.color])}>
          <Icon name={game.icon} size={22} />
        </span>
        <span className="font-han text-sm text-ink-faint">{game.zh}</span>
      </div>
      <div>
        <p className="font-semibold">{game.title}</p>
        {!compact && <p className="mt-0.5 text-xs leading-snug text-ink-soft">{game.desc}</p>}
      </div>
      {best !== undefined && best > 0 && (
        <p className="mt-auto flex items-center gap-1 text-xs font-medium text-gold">
          <Icon name="trophy" size={13} /> สถิติ {best}
        </p>
      )}
    </Link>
  );
}

export function ProgressBar({ value, className, color = "bg-brand" }: { value: number; className?: string; color?: string }) {
  return (
    <div className={cx("h-2.5 overflow-hidden rounded-full bg-surface-2", className)}>
      <div className={cx("h-full rounded-full transition-[width] duration-500", color)} style={{ width: `${Math.max(0, Math.min(100, value * 100))}%` }} />
    </div>
  );
}
