import type { GameMeta } from "@/platform/types";

export const snareMeta: GameMeta = {
  id: "snare",
  title: "Snare",
  tagline: "Surround a stone of the computer's on every side to take it. First capture wins.",
  category: "strategy",
  durationSec: 150,
  howToPlay: [
    "Take turns placing stones on the crossings. Touching stones of one colour (up, down, left, right) form a group.",
    "A group is taken when every crossing next to it is filled by the other side. The first capture wins the game.",
    "A red ring means a group has one free crossing left: fill it to capture, or run if it's yours. Win for 600 plus a bonus for a quick win.",
  ],
};
