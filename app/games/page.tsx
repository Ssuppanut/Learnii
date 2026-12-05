"use client";

import { GameCard } from "@/components/GameCard";
import { StormBanner } from "@/components/games/storm/StormBanner";
import { PageHeader } from "@/components/PageHeader";
import { GAMES } from "@/lib/games";
import { useStore } from "@/lib/store";

export default function GamesPage() {
  const { state } = useStore();
  return (
    <div>
      <PageHeader title="เกมฝึกคำศัพท์" zh="游戏" />
      <p className="-mt-1 px-4 text-sm text-ink-soft">เลือกเกม แล้วเลือกชุดคำ (HSK 1, HSK 2, สมุดคำ หรือคำที่ต้องทบทวน)</p>
      <div className="mt-4 px-4">
        <StormBanner best={state.best.storm} />
      </div>
      <div className="mt-3 grid grid-cols-2 gap-3 px-4">
        {GAMES.filter((g) => !g.standalone).map((g) => (
          <GameCard key={g.id} game={g} best={state.best[g.id]} />
        ))}
      </div>
    </div>
  );
}
