"use client";

import { Avatar } from "@/components/ui/Avatar";
import Link from "next/link";
import { useMemo } from "react";
import { GhostIcon } from "@/components/ui/Glyphs";
import { gameById } from "@/games/registry";
import { usePlayer, useResults, useToday } from "@/platform/hooks";
import { bestGhost } from "@/platform/league";
import { displayName } from "@/platform/player";
import { setForPuzzle } from "@/platform/schedule";
import { fmt } from "@/platform/share";
import type { PlayableGame } from "@/platform/types";
import { GameArt } from "./GameArt";
import s from "./GhostDuels.module.css";

/** Yesterday's three puzzles, each against the best run anyone in your circle made on it. */
export function GhostDuels() {
  const today = useToday();
  const results = useResults();
  const player = usePlayer();
  const y = today ? today.puzzle - 1 : 0;
  const duels = useMemo(() => {
    if (!today || y < 1) return [];
    return setForPuzzle(y).slots.flatMap((slot) => {
      const game = slot.gameId ? (gameById(slot.gameId) as PlayableGame | undefined) : undefined;
      if (!game || game.status !== "live") return [];
      const ghost = bestGhost(results, displayName(player), player.friends, y, today.puzzle, game.id);
      const duelRuns = results.filter((r) => r.mode === "ghost" && r.puzzle === y && r.gameId === game.id);
      const won = duelRuns.some((r) => r.ghost && r.score > r.ghost.score);
      const best = duelRuns.length ? Math.max(...duelRuns.map((r) => r.score)) : null;
      return [{ game, ghost, won, best, tries: duelRuns.length }];
    });
  }, [today, y, results, player]);

  if (!today) return <div className={`skeleton ${s.sk}`} />;
  if (y < 1) return <p className={s.empty}>Ghost duels start tomorrow: you&apos;ll race the best runs on today&apos;s puzzles.</p>;

  return (
    <div className={s.grid}>
      {duels.map(({ game, ghost, won, best, tries }) => (
        <Link key={game.id} href={`/play/${game.id}?mode=ghost&puzzle=${y}`} className={s.card} data-won={won || undefined} data-testid={`duel-${game.id}`}>
          <div className={s.art}>
            <GameArt id={game.id} category={game.category} Cover={game.Cover} />
            <span className={s.ghostChip}>
              <GhostIcon size={14} /> {won ? "Beaten" : "Ghost"}
            </span>
          </div>
          <div className={s.body}>
            <h3 className={s.title}>{game.title}</h3>
            {ghost ? (
              <p className={s.line}>
                <Avatar name={ghost.kind === "you" ? "You" : ghost.name} persona={ghost.persona} kind={ghost.kind} size={20} />
                Race <b>{ghost.kind === "you" ? "your own run" : ghost.name}</b>
                <span className={s.kind}>{ghost.kind === "rival" ? "rival" : ghost.kind === "friend" ? "friend" : "you"}</span>
                <span className={`${s.score} num`}>{fmt(ghost.score)}</span>
              </p>
            ) : (
              <p className={s.line}>No runs to race yet</p>
            )}
            <p className={s.sub}>{best !== null ? `Your best duel: ${fmt(best)} · ${tries} ${tries === 1 ? "try" : "tries"}` : "Yesterday's puzzle, same for everyone"}</p>
          </div>
          <span className={s.cta}>{won ? "Rematch" : tries ? "Try again" : "Duel"} →</span>
        </Link>
      ))}
    </div>
  );
}
