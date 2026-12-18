import type { GameMeta } from "@/platform/types";

export const codebreakMeta: GameMeta = {
  id: "codebreak",
  title: "Codebreak",
  tagline: "Four hidden colours. Every guess tells you how close you are. Crack it in as few as you can.",
  category: "logic",
  durationSec: 200,
  howToPlay: [
    "Guess the hidden code of four coloured pegs. After each guess, a green dot means a right colour in the right place; a white ring, a right colour in the wrong place.",
    "The counter shows how many codes are still possible, so you can see your logic closing in. A guess that couldn't be right is flagged.",
    "Three codes, eight guesses each. 200 per code, 50 per guess left over, up to 300 for speed.",
  ],
  difficulties: [
    { id: "easy", label: "Easy", blurb: "Five colours, no repeats" },
    { id: "normal", label: "Normal", blurb: "Six colours, no repeats, the daily" },
    { id: "hard", label: "Hard", blurb: "Six colours, repeats allowed, nine guesses" },
  ],
};
