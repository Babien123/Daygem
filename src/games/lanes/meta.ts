import type { GameMeta } from "@/platform/types";

export const lanesMeta: GameMeta = {
  id: "lanes",
  title: "Lanes",
  tagline: "A real rhythm game. Notes slide down to the beat; hit each lane as it lands and play the tune.",
  category: "sound",
  durationSec: 60,
  howToPlay: [
    "A groove plays and notes slide down the lanes. Tap a lane the moment its note crosses the line (or D F J K / the arrows). Play with sound on.",
    "Each hit plays its melody note. Perfect (within 50 ms) scores 20, Good scores 10. A missed note or a tap on an empty lane breaks the combo.",
    "Every 8 notes in a row raises the combo, up to ×1.5. The song gets busier: eighth notes, then off-beats and two-lane chords.",
  ],
  difficulties: [
    { id: "easy", label: "Easy", blurb: "Three lanes, a slower song, no chords." },
    { id: "normal", label: "Normal", blurb: "Four lanes, three sections." },
    { id: "hard", label: "Hard", blurb: "Faster, busier from the first bar." },
  ],
};
