import type { GameMeta } from "@/platform/types";

export const blackoutMeta: GameMeta = {
  id: "blackout",
  title: "Blackout",
  tagline: "Every tap flips a light and its neighbours. Switch the whole board off in as few taps as you can.",
  category: "logic",
  durationSec: 240,
  howToPlay: [
    "Tapping a light flips it and the four lights next to it: on turns off, off turns on.",
    "Turn every light off. Each board can be done in its par number of taps, and doing it in par scores best.",
    "200 per board, up to 100 for matching par, up to 100 for speed. A hint shows one good tap for −50. Five boards, each harder than the last.",
  ],
  difficulties: [
    { id: "easy", label: "Easy", blurb: "3×3 board, short solutions" },
    { id: "normal", label: "Normal", blurb: "4×4 board, the daily size" },
    { id: "hard", label: "Hard", blurb: "5×5 board, up to nine taps" },
  ],
};
