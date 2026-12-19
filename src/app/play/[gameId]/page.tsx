import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CATALOG, gameById } from "@/games/registry";
import { PlayRoute } from "./PlayRoute";

export function generateStaticParams() {
  return CATALOG.filter((g) => g.status === "live").map((g) => ({ gameId: g.id }));
}

export async function generateMetadata({ params }: { params: Promise<{ gameId: string }> }): Promise<Metadata> {
  const { gameId } = await params;
  const game = gameById(gameId);
  return game ? { title: game.title, description: game.tagline } : {};
}

/** Static per game; the mode comes from the URL in the browser (see PlayRoute). */
export default async function PlayPage({ params }: { params: Promise<{ gameId: string }> }) {
  const { gameId } = await params;
  const game = gameById(gameId);
  if (!game || game.status !== "live") notFound();
  return (
    <div className="page">
      <PlayRoute gameId={game.id} />
    </div>
  );
}
