import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { GameRunner } from "@/components/platform/GameRunner";
import { CATALOG, gameById } from "@/games/registry";
import type { PlayMode } from "@/platform/types";

export function generateStaticParams() {
  return CATALOG.filter((g) => g.status === "live").map((g) => ({ gameId: g.id }));
}

export async function generateMetadata({ params }: { params: Promise<{ gameId: string }> }): Promise<Metadata> {
  const { gameId } = await params;
  const game = gameById(gameId);
  return game ? { title: game.title, description: game.tagline } : {};
}

export default async function PlayPage({
  params,
  searchParams,
}: {
  params: Promise<{ gameId: string }>;
  searchParams: Promise<{ mode?: string; puzzle?: string }>;
}) {
  const { gameId } = await params;
  const { mode, puzzle } = await searchParams;
  const game = gameById(gameId);
  if (!game || game.status !== "live") notFound();
  // GameRunner checks the request against the schedule (theme days include non-pool games).
  const playMode: PlayMode = mode === "daily" ? "daily" : mode === "ghost" ? "ghost" : "practice";
  const p = Number(puzzle);
  return (
    <div className="page">
      {/* key: switching mode starts a fresh run */}
      <GameRunner key={`${playMode}:${puzzle ?? ""}`} gameId={game.id} mode={playMode} puzzle={Number.isInteger(p) ? p : undefined} />
    </div>
  );
}
