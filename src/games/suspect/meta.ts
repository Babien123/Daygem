import type { GameMeta } from "@/platform/types";

export const suspectMeta: GameMeta = {
  id: "suspect",
  title: "Suspect",
  tagline: "Red coat, top hat, no glasses. A busy crowd, one person fits the description. Find them.",
  category: "observation",
  durationSec: 100,
  howToPlay: [
    "A witness describes someone: their coat, their hat, glasses, a bag.",
    "Exactly one person in the crowd fits every word of it. Lots of others fit all but one.",
    "Tap the suspect. 100 for the right person, plus a speed bonus and a combo for streaks.",
    "Eight crowds, each bigger, with longer descriptions and the odd \"no\".",
  ],
};
