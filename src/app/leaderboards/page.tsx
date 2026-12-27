import type { Metadata } from "next";
import { canonical } from "@/platform/seo";
import { LeaderboardsPageView } from "@/views/LeaderboardsPageView";

export const metadata: Metadata = {
  title: "Leaderboards",
  description: "See the best scores in every Daygem game: today, this week, this month and of all time. Play a round to get your own place.",
  ...canonical("/leaderboards"),
};

/** Static: the address is read in the browser, so the page is there at once (see fromQuery). */
export default function LeaderboardsPage() {
  return <LeaderboardsPageView />;
}
