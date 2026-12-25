import { preload } from "react-dom";
import { ConsoleHome } from "@/components/console/ConsoleHome";
import { posterSrc } from "@/components/console/Poster";
import { dateKeyOf, puzzleNumberFor } from "@/platform/daily";
import { gamesForPuzzle } from "@/platform/schedule";

/** Rebuilt every hour, so the hint below follows the day. */
export const revalidate = 3600;

export default function HomePage() {
  // The home screen is drawn in the browser (the day and what you played live there), so the browser would
  // only learn which cover to show once the scripts have run. Today's first game is nearly always the one
  // in focus: its cover is fetched and shown at once. A wrong guess (played already, or a visitor on the
  // other side of midnight) costs one small picture, replaced when the real screen comes in.
  const first = gamesForPuzzle(puzzleNumberFor(dateKeyOf(new Date())))[0];
  if (first) preload(posterSrc(first, true), { as: "image", fetchPriority: "high" });
  return <ConsoleHome guess={first} />;
}
