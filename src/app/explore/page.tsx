import type { Metadata } from "next";
import { canonical } from "@/platform/seo";
import { ExploreView } from "@/views/ExploreView";

export const metadata: Metadata = {
  title: "All Games: Free Online Mini Games",
  description: "Browse every game on Daygem: geography, memory, reaction, logic, words, numbers, music and more. Free in your browser, no sign-up.",
  ...canonical("/explore"),
};

export default async function ExplorePage({ searchParams }: { searchParams: Promise<{ category?: string }> }) {
  const { category } = await searchParams;
  return <ExploreView category={category} />;
}
