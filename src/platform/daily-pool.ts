/**
 * THE DAILY POOL: the games Gustav has approved as dailies (his list, 2026-12-28). The Daily Set, the
 * automatic rotation and the admin page's "Fill the coming week" only use these.
 * Every other live game stays playable in Games.
 *
 * To change it, edit this list and FIXED_DAILY.rotation (fixed-daily.ts), which holds the order; a unit
 * test checks that they name the same games. Keep at least two geography and two memory games,
 * because those two categories get a slot every day (SITE.dailyFeatured).
 */
export const DAILY_POOL: readonly string[] = [
  // Geography slot (one every day)
  "shaperush", "outline", "flags", "flagrush",
  // Memory slot (one every day)
  "afterimage", "echo", "retrace",
  // Third slot: reaction, spatial, estimation, arcade
  "pop", "flinch", "snap", "whack", "arrows", "fuse", "tether",
  "freehand", "bisect",
  "deadon", "angle", "tick",
  "stack", "stick", "drift", "orbit",
];
