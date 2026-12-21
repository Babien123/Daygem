import type { GameMeta } from "@/platform/types";

export const hunchMeta: GameMeta = {
  id: "hunch",
  title: "Hunch",
  tagline: "Eight famous names, five clues about one of them. The sooner you call it, the more it pays.",
  category: "knowledge",
  durationSec: 150,
  howToPlay: [
    "Eight names of one kind: scientists, planets, gods, sports. One of them is the mystery.",
    "Clues arrive from hardest to easiest. Call it after the first for 250 points, or take another clue for less: 180, 120, 70, 30.",
    "A wrong call costs 40 and opens the next clue. Six rounds; clean calls in a row build a combo.",
  ],
};
