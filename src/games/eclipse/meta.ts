import type { GameMeta } from "@/platform/types";

export const eclipseMeta: GameMeta = {
  id: "eclipse",
  title: "Eclipse",
  tagline: "The ball rolls behind a wall. Tap the instant it crosses the line you can't see.",
  category: "estimation",
  durationSec: 60,
  howToPlay: [
    "Watch the ball roll in and judge its speed before it slips behind the wall.",
    "Tap anywhere the moment it reaches the gold line. Tap when it would cross, not when it comes out.",
    "Later balls slow down, speed up, or bounce off a post and you tap when they come back out.",
    "200 points for within 25 ms, nothing at a third of a second off. Combo for staying close.",
  ],
};
