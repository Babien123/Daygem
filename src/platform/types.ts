import type { ComponentType } from "react";

export type CategoryId =
  | "geography"
  | "estimation"
  | "memory"
  | "reaction"
  | "logic"
  | "knowledge"
  | "observation"
  | "strategy"
  | "arcade"
  | "spatial"
  | "words"
  | "numbers"
  | "sound";

/** "ghost": a replay of an earlier Daily puzzle against someone's run. Never counts as a daily. */
export type PlayMode = "daily" | "practice" | "ghost";

export type DifficultyId = "easy" | "normal" | "hard";

/** A content pack a game can be played with in free play, e.g. "Flags of Europe". */
export interface GameTheme {
  id: string;
  label: string;
  /** A few words under the label. */
  blurb?: string;
}

export interface Difficulty {
  id: DifficultyId;
  label: string;
  /** One short line on what changes. */
  blurb: string;
}

/*
 * Scores are open-ended per game, so mastery shows. Combined daily rankings
 * (stage 3) compare players by placement within each game, never by adding raw
 * points across games with different scales.
 */

export interface RoundOutcome {
  /** 0..1 quality of this round, used for the share pattern. */
  quality: number;
  points: number;
}

export interface GameResult {
  gameId: string;
  mode: PlayMode;
  seed: string;
  /** Daily puzzle number, when mode is "daily". */
  puzzle?: number;
  score: number;
  rounds: RoundOutcome[];
  durationMs: number;
  finishedAt: string;
  /** Free-play difficulty. Missing means "normal" (dailies are always normal). */
  difficulty?: DifficultyId;
  /** Free-play theme, for games with `themes`. Missing means the first (default) theme. */
  theme?: string;
  /** Ghost duels: who was raced, their score and how their run went (for the replay). */
  ghost?: { name: string; score: number; puzzle: number; timeline?: [number, number][]; /** Raced from a friend's challenge link. */ challenge?: true };
  /** A daily played from a friend's challenge link: who sent it and their score (the run still counts as usual). */
  challenge?: { name: string; score: number };
  /** Score over time, [ms, score], compacted. Missing for games that don't report a live score. */
  timeline?: [number, number][];
  /** The game reported a run without a single miss (3+ rounds). Only games that track misses set it. */
  perfect?: true;
}

export interface GameViewProps {
  seed: string;
  mode: PlayMode;
  /** Only for games with `difficulties`; always "normal" in a daily. */
  difficulty?: DifficultyId;
  /** Only for games with `themes`; always the first theme in a daily or ghost duel. */
  theme?: string;
  /** Called once with the final outcome. The platform shows results. */
  /** `perfect`: the game says this run had no misses at all; the platform then shows a short "Perfect round!" moment before the results. */
  onFinish: (outcome: { score: number; rounds: RoundOutcome[]; durationMs: number; perfect?: boolean }) => void;
}

export interface GameMeta {
  id: string;
  title: string;
  tagline: string;
  category: CategoryId;
  /** Typical play time, in seconds. */
  durationSec: number;
  howToPlay: string[];
  /** Free-play difficulty levels, easiest first. Dailies always use "normal". */
  difficulties?: readonly Difficulty[];
  /** Free-play themes (which content to draw from), default first. Dailies always use the first. */
  themes?: readonly GameTheme[];
}

export interface PlayableGame extends GameMeta {
  status: "live";
  View: ComponentType<GameViewProps>;
  /** Card art that shows the game itself. */
  Cover?: ComponentType;
  /** Eligible for the Daily Set. Others stay playable in Explore. */
  daily?: boolean;
}

export interface ConceptGame extends GameMeta {
  status: "in-development";
}

export type CatalogGame = PlayableGame | ConceptGame;
