import type { GameMeta } from "@/platform/types";

export const liarsMeta: GameMeta = {
  id: "liars",
  title: "Liars",
  tagline: "Some always tell the truth, the rest always lie. Everyone makes one claim. Who is lying?",
  category: "logic",
  durationSec: 240,
  howToPlay: [
    "Each person is either honest (everything they say is true) or a liar (everything they say is false).",
    "Read what everyone says and mark each one Honest or Liar. Exactly one way of marking them makes every claim fit.",
    "Three cases, each with more people. 200 per case, up to 300 for speed. A wrong verdict costs 80, so be sure before you check.",
  ],
  difficulties: [
    { id: "easy", label: "Easy", blurb: "Three or four people per case" },
    { id: "normal", label: "Normal", blurb: "Four or five people, the daily" },
    { id: "hard", label: "Hard", blurb: "Five or six, with trickier claims" },
  ],
};
