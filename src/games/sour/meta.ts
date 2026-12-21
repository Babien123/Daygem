import type { GameMeta } from "@/platform/types";

export const sourMeta: GameMeta = {
  id: "sour",
  title: "Sour Note",
  tagline: "A little tune over soft chords, with one note that's just wrong. Tap it the moment it stings.",
  category: "sound",
  durationSec: 120,
  howToPlay: [
    "A short tune plays and each note lights up on the roll as it sounds. One of them is a semitone off and clashes with the chords. Tap that note, during the tune or after. Play with sound on.",
    "100 per sour note found plus up to 100 for tapping soon after it sounds, with a combo for streaks. Three wrong taps end the game. After each answer you hear the sour note and the right one side by side.",
    "Ten tunes. Early on only long notes go sour; later tunes are busier and the wrong note can be a quick one.",
  ],
  difficulties: [
    { id: "easy", label: "Easy", blurb: "Slow tunes, only long notes go sour." },
    { id: "normal", label: "Normal", blurb: "Tunes get busier as you go." },
    { id: "hard", label: "Hard", blurb: "Busy, quicker tunes from the start." },
  ],
};
