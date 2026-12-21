import type { GameMeta } from "@/platform/types";

export const gearsMeta: GameMeta = {
  id: "gears",
  title: "Gears",
  tagline: "The motor turns. Which way does the gold gear go? Or does the whole thing jam?",
  category: "spatial",
  durationSec: 150,
  howToPlay: [
    "A motor turns the purple gear. Follow the train to the gold gear and say what it does.",
    "Meshing gears turn opposite ways. An open belt keeps the direction, a crossed belt flips it. A ring with an odd number of gears jams solid, and a gear that doesn't touch stays still.",
    "Some trains also ask: faster or slower than the motor? Fewer teeth spin faster. Ten trains, 100 for a right answer plus up to 150 for speed, with a combo for streaks.",
  ],
  difficulties: [
    { id: "easy", label: "Easy", blurb: "Short trains of three to five gears" },
    { id: "normal", label: "Normal", blurb: "Belts, jams and loose gears, the daily mix" },
    { id: "hard", label: "Hard", blurb: "Long, winding trains of up to ten gears" },
  ],
};
