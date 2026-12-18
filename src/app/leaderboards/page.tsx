import type { Metadata } from "next";
import { LeaderboardsView } from "@/views/LeaderboardsView";

export const metadata: Metadata = { title: "Leaderboards" };

export default async function LeaderboardsPage({ searchParams }: { searchParams: Promise<{ board?: string; game?: string }> }) {
  const { board, game } = await searchParams;
  return <LeaderboardsView board={board} game={game} />;
}
