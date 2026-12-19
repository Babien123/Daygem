import type { GameMeta } from "@/platform/types";

export const landlockedMeta: GameMeta = {
  id: "landlocked",
  title: "Landlocked",
  tagline: "40 seconds. Coastline or landlocked? Watch out for the sneaky ones.",
  category: "geography",
  durationSec: 50,
  howToPlay: [
    "Countries flash up one by one. Does it touch the sea, or is it landlocked? Answer as many as you can in 40 seconds.",
    "Some have the tiniest coastline (DR Congo, Bosnia, Jordan) and some lost theirs long ago (Bolivia). A wrong call shows you the map and costs a second.",
    "100 per right call plus a speed bonus, with a combo for streaks. Countries on the Caspian Sea are left out, since it is a lake.",
  ],
};
