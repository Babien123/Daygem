/**
 * THE DAILY POOL. The only list that decides which games can appear in the Daily Set.
 * Every other live game stays playable in Explore (and can show up on a theme day).
 *
 * To change it: add or remove ids below. Keep at least two geography and two memory games,
 * because those two categories get a slot every day (SITE.dailyFeatured). Order doesn't matter.
 *
 * Suggested first pool (20 games, 2026-12-16): the quick, clear, replayable ones, leaning on what
 * playtests liked (grow-the-sequence memory, red-to-green reaction, hot/cold and true-size geography).
 * Sound games are left out of the daily for now because many people play with the sound off.
 */
export const DAILY_POOL: readonly string[] = [
  // Geography slot (one every day)
  "landmass",
  "warmer",
  "truescale",
  "outline",
  "borders",
  "continental",
  // Memory slot (one every day)
  "echo",
  "hue",
  "afterimage",
  "lastorders",
  // Third slot rotates through these
  "flinch",
  "sweetspot",
  "thread",
  "crowns",
  "blackout",
  "freehand",
  "bisect",
  "quartets",
  "linkword",
  "tint",
  "earlier",
  "quickfire",
  "stack",
  "split",
  "exactchange",
  "imposter",
];
