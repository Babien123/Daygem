import type { Metadata } from "next";
import { canonical } from "@/platform/seo";
import { LeaderboardsView } from "@/views/LeaderboardsView";

export const metadata: Metadata = {
  title: "Leaderboards",
  description: "See the best scores in every Daygem game: today, this week, this month and of all time. Play a round to get your own place.",
  ...canonical("/leaderboards"),
};

export default async function LeaderboardsPage({ searchParams }: { searchParams: Promise<{ board?: string; game?: string; variant?: string }> }) {
  const { board, game, variant } = await searchParams;
  return <LeaderboardsView board={board} game={game} variant={variant} />;
}
