import type { GameMeta } from "@/platform/types";

export const fencesMeta: GameMeta = {
  id: "fences",
  title: "Fences",
  tagline: "Take turns building fences. Close a plot's fourth side to claim it, and never hand one over cheaply.",
  category: "strategy",
  durationSec: 180,
  howToPlay: [
    "Tap between two posts to build a fence. Close the fourth side of a plot to claim it, and then you build again.",
    "A fence that leaves a plot with three sides is a gift to the computer. Late in the game every fence is a gift, so give away the smallest one.",
    "50 points per plot you claim, plus 400 for winning or 200 for a draw. Today's starting fences are the same for everyone.",
  ],
};
