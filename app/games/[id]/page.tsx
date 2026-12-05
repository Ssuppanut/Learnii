import { notFound } from "next/navigation";
import { GameRunner } from "@/components/games/GameRunner";
import { GAMES, GAME_MAP, type GameId } from "@/lib/games";

export function generateStaticParams() {
  return GAMES.filter((g) => !g.standalone).map((g) => ({ id: g.id }));
}

export default function GamePage({ params }: { params: { id: string } }) {
  const game = GAME_MAP.get(params.id as GameId);
  if (!game || game.standalone) notFound();
  return <GameRunner id={params.id as GameId} />;
}
