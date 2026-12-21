import type { GameMeta } from "@/platform/types";

export const stairsMeta: GameMeta = {
  id: "stairs",
  title: "Stairs",
  tagline: "Hidden notes on jumbled tiles. Drag them into a staircase that climbs from low to high.",
  category: "sound",
  durationSec: 150,
  howToPlay: [
    "Each tile hides a note. Tap a tile to hear it, drag it left or right (or use the arrow keys) until the notes climb from lowest to highest, then check. Play row plays them in your order. Play with sound on.",
    "Up to 100 for how many neighbours go up in pitch, 25 for a perfect staircase and up to 25 more for a quick one.",
    "Seven stairs, from three notes far apart to six close together. Later ones mix instruments, so a bright sound isn't always a high one.",
  ],
  difficulties: [
    { id: "easy", label: "Easy", blurb: "Three to five notes, well apart." },
    { id: "normal", label: "Normal", blurb: "Three notes growing to six, closer each time." },
    { id: "hard", label: "Hard", blurb: "Up to seven notes a semitone apart, mixed sounds." },
  ],
};
