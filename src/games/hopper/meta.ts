import type { GameMeta } from "@/platform/types";

export const hopperMeta: GameMeta = {
  id: "hopper",
  title: "Hopper",
  tagline: "A runner that never stops. Hold to jump higher, double-jump the gaps, dodge spikes and saws.",
  category: "arcade",
  durationSec: 75,
  howToPlay: [
    "Your runner runs by itself. Tap, or press Space, to jump. Hold for a higher jump, let go early for a short hop. Tap again in mid-air for a second jump.",
    "Gaps, spikes, spinning saws and the sides of higher ground end the run. A shield bubble saves you once. It keeps getting faster.",
    "1 point per 10 metres, 10 per coin, 50 per gem and 5 for every close shave over a spike. Today's course is the same for everyone.",
  ],
};
