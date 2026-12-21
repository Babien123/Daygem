import type { GameMeta } from "@/platform/types";

export const rollCallMeta: GameMeta = {
  id: "rollcall",
  title: "Roll Call",
  tagline: "The planets answer their names. So do the Beatles. Someone is always absent. No options: name them.",
  category: "knowledge",
  durationSec: 180,
  howToPlay: [
    "A complete set calls the register: the planets, Henry VIII's wives, the Seven Wonders. One member is absent.",
    "Type who's missing. There are no options to pick from, but small spelling slips are forgiven.",
    "100 points plus speed for each name. A hint shows the first letter for half points; a wrong guess costs 10. The last three rounds have two absentees.",
  ],
};
