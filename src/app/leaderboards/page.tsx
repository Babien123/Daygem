import type { Metadata } from "next";
import { LeaderboardsView } from "@/views/LeaderboardsView";

export const metadata: Metadata = { title: "Leaderboards" };

export default async function LeaderboardsPage({ searchParams }: { searchParams: Promise<{ board?: string; game?: string; variant?: string }> }) {
  const { board, game, variant } = await searchParams;
  return <LeaderboardsView board={board} game={game} variant={variant} />;
}
