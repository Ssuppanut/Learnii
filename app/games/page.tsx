"use client";

import { GameRow } from "@/components/GameCard";
import { StormBanner } from "@/components/games/storm/StormBanner";
import { PageHeader } from "@/components/PageHeader";
import { GAMES, SKILLS, bestOf } from "@/lib/games";
import { useStore } from "@/lib/store";

export default function GamesPage() {
  const { state } = useStore();
  return (
    <div className="pb-6">
      <PageHeader title="เกมฝึกคำศัพท์" />
      <div className="space-y-7 px-4">
        {SKILLS.map((s) => (
          <section key={s.id}>
            <h2 className="border-b border-line pb-2 font-bold">{s.title}</h2>
            {s.id === "write" && (
              <div className="mt-3">
                <StormBanner best={bestOf("storm", state)} />
              </div>
            )}
            <ul className="mt-1 divide-y divide-line">
              {GAMES.filter((g) => !g.standalone && g.skill === s.id).map((g) => (
                <GameRow key={g.id} game={g} best={bestOf(g.id, state)} />
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}
