import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CATALOG, gameById } from "@/games/registry";
import { gameJsonLd, gameMetadata } from "@/platform/seo";
import { PlayRoute } from "./PlayRoute";

export function generateStaticParams() {
  return CATALOG.filter((g) => g.status === "live").map((g) => ({ gameId: g.id }));
}

export async function generateMetadata({ params }: { params: Promise<{ gameId: string }> }): Promise<Metadata> {
  const { gameId } = await params;
  const game = gameById(gameId);
  return game ? gameMetadata(game) : {};
}

/** Static per game; the mode comes from the URL in the browser (see PlayRoute). */
export default async function PlayPage({ params }: { params: Promise<{ gameId: string }> }) {
  const { gameId } = await params;
  const game = gameById(gameId);
  if (!game || game.status !== "live") notFound();
  const jsonLd = gameJsonLd(game);
  return (
    <div className="page">
      {jsonLd && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd }} />}
      <PlayRoute gameId={game.id} />
    </div>
  );
}
