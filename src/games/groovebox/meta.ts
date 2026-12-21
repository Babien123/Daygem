import type { GameMeta } from "@/platform/types";

export const grooveboxMeta: GameMeta = {
  id: "groovebox",
  title: "Groovebox",
  tagline: "Hear a drum loop, then build it yourself on an empty step grid, by ear.",
  category: "sound",
  durationSec: 180,
  howToPlay: [
    "Play their loop and watch the playhead move across the eight steps. Then tap cells on the grid to rebuild it, and play your loop to compare. Your loop keeps playing as you edit. Tap a drum's name to hear it alone. Play with sound on.",
    "Check when they sound the same: up to 100 for accuracy (missed and extra hits both count against you), 25 for an exact copy and up to 25 more for a quick one.",
    "Six loops. The first is a kick drum alone; snare and hi-hats join in, and the off-beats get trickier.",
  ],
  difficulties: [
    { id: "easy", label: "Easy", blurb: "Kick and snare, a slower tempo." },
    { id: "normal", label: "Normal", blurb: "Kick, then snare, then hi-hats." },
    { id: "hard", label: "Hard", blurb: "Busier loops with a clap as well." },
  ],
};
