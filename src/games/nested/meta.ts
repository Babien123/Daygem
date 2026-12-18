import type { GameMeta } from "@/platform/types";

export const nestedMeta: GameMeta = {
  id: "nested",
  title: "Nested",
  tagline: "Noughts and crosses on nine boards. Your square sends the computer to its next board.",
  category: "strategy",
  durationSec: 180,
  howToPlay: [
    "Play in the glowing board. The square you pick decides which board the computer must play in next: the top-right square sends it to the top-right board.",
    "Three in a row wins a small board. Three small boards in a row wins the game. If a board you would be sent to is already decided, you may play anywhere.",
    "No line of boards? Most small boards wins. A win is 600 plus 40 per board of margin and 3 per empty square.",
  ],
};
