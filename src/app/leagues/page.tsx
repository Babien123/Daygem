import type { Metadata } from "next";
import { canonical } from "@/platform/seo";
import { LeaguesPageView } from "@/views/LeaguesPageView";

export const metadata: Metadata = {
  title: "Weekly Leagues",
  description: "Play the daily challenges, collect points and climb the weekly Daygem leagues. The table settles every Monday.",
  ...canonical("/leagues"),
};

/** Static: the address is read in the browser, so the page is there at once (see fromQuery). */
export default function LeaguesPage() {
  return <LeaguesPageView />;
}
