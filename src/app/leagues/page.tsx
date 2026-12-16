import type { Metadata } from "next";
import { LeaguesView } from "@/views/LeaguesView";

export const metadata: Metadata = { title: "Leagues" };

export default async function LeaguesPage({ searchParams }: { searchParams?: Promise<{ tab?: string }> }) {
  const { tab } = (await searchParams) ?? {};
  return <LeaguesView tab={tab} />;
}
