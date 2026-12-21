"use client";

import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { GameRunner } from "@/components/platform/GameRunner";
import { decodeChallenge } from "@/platform/challenge";
import type { PlayMode } from "@/platform/types";

/**
 * Reads ?mode= and ?puzzle= in the browser, so every game page can be a static file served
 * straight from the CDN (no server function, no cold start) for players landing from a link.
 * The prerendered HTML is the practice screen; a daily or ghost link swaps in its own mode as
 * the page starts. In-site navigation (the usual way to a daily) never sees the fallback.
 */
export function PlayRoute({ gameId }: { gameId: string }) {
  return (
    <Suspense fallback={<GameRunner key="practice:" gameId={gameId} mode="practice" />}>
      <FromQuery gameId={gameId} />
    </Suspense>
  );
}

function FromQuery({ gameId }: { gameId: string }) {
  const q = useSearchParams();
  const mode = q.get("mode");
  const puzzle = q.get("puzzle");
  // GameRunner checks the request against the schedule (theme days include non-pool games).
  const playMode: PlayMode = mode === "daily" ? "daily" : mode === "ghost" ? "ghost" : "practice";
  const p = Number(puzzle);
  // ?c= is a friend's challenge: GameRunner decides if it plays as your daily or as a duel.
  const code = q.get("c");
  const challenge = decodeChallenge(code);
  // key: switching mode starts a fresh run
  return <GameRunner key={`${playMode}:${puzzle ?? ""}:${code ?? ""}`} gameId={gameId} mode={playMode} puzzle={puzzle !== null && Number.isInteger(p) ? p : undefined} challenge={challenge} />;
}
