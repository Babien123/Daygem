import type { GameMeta } from "@/platform/types";

export const daylightMeta: GameMeta = {
  id: "daylight",
  title: "Daylight",
  tagline: "The real night side, drawn on the map. Is the sun up in Lagos right now?",
  category: "geography",
  durationSec: 55,
  howToPlay: [
    "The map shows the real day and night of one moment. A city comes up: is the sun up there right now? The city isn't marked, so you have to know where it is.",
    "The clock runs, so the shadow slides west as you play, and every few seconds the world jumps to a new date. Near midsummer the far north never gets dark; near midwinter it barely gets light.",
    "100 per right call plus a speed bonus, with a combo for streaks. 45 seconds. Every city is well clear of the line, so it never comes down to a few kilometres.",
  ],
};
