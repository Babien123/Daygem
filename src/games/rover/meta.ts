import type { GameMeta } from "@/platform/types";

export const roverMeta: GameMeta = {
  id: "rover",
  title: "Rover",
  tagline: "Forward two, turn left, forward three. Its left, not yours. Where does the rover stop?",
  category: "spatial",
  durationSec: 150,
  howToPlay: [
    "The rover follows its orders in turn. Every turn is the rover's own left or right, from the way it is facing at that moment.",
    "Tap the square where it stops. In the last rounds it runs backwards: you see where it stopped and which way it faced, so tap where it started.",
    "Eight routes. 100 for the right square plus up to 120 for speed, with a combo for streaks. One square off still earns 30.",
  ],
  difficulties: [
    { id: "easy", label: "Easy", blurb: "Short routes on a 5×5 field" },
    { id: "normal", label: "Normal", blurb: "Longer routes, three run backwards" },
    { id: "hard", label: "Hard", blurb: "7×7, long routes, half backwards" },
  ],
};
