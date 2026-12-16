import type { Metadata } from "next";
import { ExploreView } from "@/views/ExploreView";

export const metadata: Metadata = { title: "Explore" };

export default async function ExplorePage({ searchParams }: { searchParams: Promise<{ category?: string }> }) {
  const { category } = await searchParams;
  return <ExploreView category={category} />;
}
