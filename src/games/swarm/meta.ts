import type { GameMeta } from "@/platform/types";

export const swarmMeta: GameMeta = {
  id: "swarm",
  title: "Swarm",
  tagline: "A swarm of lights flies past. No time to count: how many were there?",
  category: "estimation",
  durationSec: 75,
  howToPlay: [
    "A swarm of lights shows for two seconds, then it's gone.",
    "Slide to your estimate (or use − and +) and lock it in.",
    "1000 points within 5%, nothing at half or double. Six swarms, from a handful to hundreds.",
  ],
};
