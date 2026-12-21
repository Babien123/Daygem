import type { GameMeta } from "@/platform/types";

export const grappleMeta: GameMeta = {
  id: "grapple",
  title: "Grapple",
  tagline: "Tether to a crystal, get yanked up, let go and fly. Climb the shaft before the mist catches you.",
  category: "arcade",
  durationSec: 100,
  howToPlay: [
    "Hold (or hold Space) to fire a tether at the ringed crystal above you. It reels you in fast and lets go when you reach it, so you fly on past.",
    "Let go early to fling yourself sideways. Amber crystals crack under you, green ones sway. Red shards and the rising mist at the bottom cost a life; you have three.",
    "Every 3 metres climbed is a point, gems add 15, gold 40. Today's shaft is the same for everyone.",
  ],
};
