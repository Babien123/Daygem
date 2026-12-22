import type { Metadata } from "next";
import { LIVE_GAMES } from "@/games/registry";
import { CATEGORIES } from "@/platform/categories";
import { categoryMetadata } from "@/platform/seo";
import { CategoryView } from "@/views/CategoryView";

export function generateStaticParams() {
  return CATEGORIES.map((c) => ({ id: c.id }));
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const c = CATEGORIES.find((x) => x.id === id);
  return c ? categoryMetadata(c.id, LIVE_GAMES.filter((g) => g.category === c.id).length) : { title: "Category" };
}

export default async function CategoryPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <CategoryView id={id} />;
}
