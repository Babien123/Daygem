import type { GameMeta } from "@/platform/types";

export const dropoutMeta: GameMeta = {
  id: "dropout",
  title: "Dropout",
  tagline: "A groove plays with everything in. Then one instrument quietly leaves. Which one?",
  category: "sound",
  durationSec: 120,
  howToPlay: [
    "Two bars play with every instrument, each card lighting up as it plays. Then two more bars with one instrument gone. Tap the one you can't hear any more. Play with sound on.",
    "100 per right answer (more for busier grooves) plus up to 100 for speed, with a combo for streaks. Three wrong answers end the game.",
    "Ten grooves. They start with three instruments and grow to six, with look-alikes like snare and clap side by side.",
  ],
  difficulties: [
    { id: "easy", label: "Easy", blurb: "Three or four instruments, a relaxed tempo." },
    { id: "normal", label: "Normal", blurb: "Three instruments growing to six." },
    { id: "hard", label: "Hard", blurb: "Up to seven, faster grooves." },
  ],
};
