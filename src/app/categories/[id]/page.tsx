import type { Metadata } from "next";
import { CATEGORIES } from "@/platform/categories";
import { CategoryView } from "@/views/CategoryView";

export function generateStaticParams() {
  return CATEGORIES.map((c) => ({ id: c.id }));
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const c = CATEGORIES.find((x) => x.id === id);
  return { title: c ? `${c.label} games` : "Category", description: c?.tagline };
}

export default async function CategoryPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <CategoryView id={id} />;
}
