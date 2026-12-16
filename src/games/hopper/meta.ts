import type { GameMeta } from "@/platform/types";

export const hopperMeta: GameMeta = {
  id: "hopper",
  title: "Hopper",
  tagline: "A runner that never stops. Jump the gaps, dodge the spikes, grab the coins.",
  category: "arcade",
  durationSec: 60,
  howToPlay: [
    "Your runner runs by itself. Tap, or press Space, to jump. Tap again in mid-air for a second jump.",
    "Falling into a gap or touching a red spike ends the run. It speeds up the further you get.",
    "1 point for every 10 metres, plus 10 per coin. Today's course is the same for everyone.",
  ],
};
