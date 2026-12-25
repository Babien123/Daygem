import type { Metadata } from "next";
import { canonical } from "@/platform/seo";
import { LeaguesView } from "@/views/LeaguesView";

export const metadata: Metadata = {
  title: "Weekly Leagues",
  description: "Play the daily challenges, collect points and climb the weekly Daygem leagues. The table settles every Monday.",
  ...canonical("/leagues"),
};

export default async function LeaguesPage({ searchParams }: { searchParams?: Promise<{ tab?: string }> }) {
  const { tab } = (await searchParams) ?? {};
  return <LeaguesView tab={tab} />;
}
