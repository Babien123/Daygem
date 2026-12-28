"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { gameById, LIVE_GAMES } from "@/games/registry";
import { CATEGORIES } from "@/platform/categories";
import { gamesForPuzzle } from "@/platform/schedule";
import type { DifficultyId } from "@/platform/types";
import { isVariant, variantLabel, variantOf } from "@/platform/variant";
import { GameBoard } from "./GameBoard";
import { NameForm } from "./NameForm";
import s from "./LeaderboardPreview.module.css";

/** The "By game" tab: any game's boards, with today's three one tap away. */
export function GameBoards({ puzzle, game: asked, variant: askedVariant }: { puzzle: number; game?: string; variant?: string }) {
  const today = gamesForPuzzle(puzzle);
  const [gameId, setGameId] = useState(asked && gameById(asked) ? asked : today[0]!);
  const game = LIVE_GAMES.find((g) => g.id === gameId) ?? LIVE_GAMES[0]!;
  const [variant, setVariant] = useState(askedVariant && isVariant(game, askedVariant) ? askedVariant : "");
  const pick = (id: string) => {
    setGameId(id);
    setVariant("");
  };
  const themes: (string | undefined)[] = game.themes?.map((t) => t.id) ?? [undefined];
  const levels: (DifficultyId | undefined)[] = game.difficulties?.map((d) => d.id) ?? [undefined];
  const variants = ["", ...themes.flatMap((theme) => levels.map((difficulty) => variantOf(game, { theme, difficulty }) ?? "")).filter(Boolean)];
  const standard = [game.difficulties?.find((d) => d.id === "normal")?.label, game.themes?.[0]?.label].filter(Boolean).join(" · ");
  return (
    <div className={s.board} data-testid="live-board">
      <div className={s.controls}>
        <div className={s.gamePicks} role="group" aria-label="Today's games">
          {today.map((id) => (
            <button key={id} type="button" className={s.seg} aria-pressed={id === game.id} onClick={() => pick(id)}>
              {gameById(id)?.title ?? id}
            </button>
          ))}
        </div>
        <select className={s.select} aria-label="Game" value={game.id} onChange={(e) => pick(e.target.value)} data-testid="board-game">
          {CATEGORIES.map((c) => (
            <optgroup key={c.id} label={c.label}>
              {LIVE_GAMES.filter((g) => g.category === c.id).map((g) => (
                <option key={g.id} value={g.id}>
                  {g.title}
                </option>
              ))}
            </optgroup>
          ))}
        </select>
        {variants.length > 1 && (
          <select className={s.select} aria-label="Difficulty and theme" value={variant} onChange={(e) => setVariant(e.target.value)} data-testid="board-variant">
            {variants.map((v) => (
              <option key={v} value={v}>
                {variantLabel(game, v) ?? standard}
              </option>
            ))}
          </select>
        )}
      </div>
      <GameBoard gameId={game.id} puzzle={puzzle} variant={variant} />
      <div className={s.cta}>
        <span>Play {game.title} as often as you like. Your best score is the one on the board.</span>
        <Button href={`/play/${game.id}?mode=${today.includes(game.id) && !variant ? "daily" : "practice"}`} variant="accent" size="sm">
          Play {game.title}
        </Button>
      </div>
      <NameForm />
    </div>
  );
}
