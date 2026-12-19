import type { GameMeta } from "@/platform/types";

export const signsMeta: GameMeta = {
  id: "signs",
  title: "Signs",
  tagline: "6 ? 3 ? 2 = 20. The numbers are there, the signs are missing. Put them back.",
  category: "numbers",
  durationSec: 75,
  howToPlay: [
    "Fill each gap with +, −, × or ÷ so the sum makes the target. × and ÷ come before + and −, like on a calculator.",
    "There is always exactly one way. A wrong guess shows what it makes instead, then you try again.",
    "First-try solves score 100 or more plus speed, with a combo. Second tries score half. Two gaps at first, then three. 75 seconds.",
  ],
  difficulties: [
    { id: "easy", label: "Easy", blurb: "90 seconds, small numbers, two gaps for longer" },
    { id: "normal", label: "Normal", blurb: "75 seconds, the daily game" },
    { id: "hard", label: "Hard", blurb: "75 seconds, bigger numbers, up to four gaps" },
  ],
};
