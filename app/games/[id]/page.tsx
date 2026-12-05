import { notFound } from "next/navigation";
import { GameRunner } from "@/components/games/GameRunner";
import { GAMES, GAME_MAP, type GameId } from "@/lib/games";

export function generateStaticParams() {
  return GAMES.map((g) => ({ id: g.id }));
}

export default function GamePage({ params }: { params: { id: string } }) {
  if (!GAME_MAP.has(params.id as GameId)) notFound();
  return <GameRunner id={params.id as GameId} />;
}
