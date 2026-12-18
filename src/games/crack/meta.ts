import type { GameMeta } from "@/platform/types";

export const crackMeta: GameMeta = {
  id: "crack",
  title: "Crack",
  tagline: "Crack the hidden five-letter word in six tries. Then the next. Three in a row for the combo.",
  category: "words",
  durationSec: 240,
  howToPlay: [
    "Type any five-letter word. Each letter turns into a gem: emerald is in the right spot, amber is in the word but somewhere else, grey isn't in it.",
    "Use what you learn to crack the word in six tries or fewer. Then a second and a third, a little rarer each time.",
    "100 per word cracked, up to 300 more for few tries, up to 100 for speed. Crack them back to back for a combo.",
  ],
};
