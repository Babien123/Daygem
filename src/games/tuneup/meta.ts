import type { GameMeta } from "@/platform/types";

export const tuneUpMeta: GameMeta = {
  id: "tuneup",
  title: "Tune Up",
  tagline: "A note plays. Turn the dial until yours sounds exactly the same.",
  category: "sound",
  durationSec: 120,
  howToPlay: [
    "Sound on. You hear a reference note, then your own note joins it, out of tune.",
    "Turn the dial until the two match. Close to the target you hear a slow wobble: the slower it gets, the closer you are. Lock in when it's gone.",
    "Six notes, 30 seconds each, and the last three use a different sound for the reference. Up to 300 points for accuracy plus a speed bonus when you're within 15 cents.",
  ],
};
