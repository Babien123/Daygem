/** Boxes on the way down from the floor to the board: the game itself, its board beside its answers, a column. */
const DEEP = 3;

/**
 * How many pixels of a game don't fit in the height it was given (see .floor in PlayShell.module.css), or 0.
 *
 * It adds up where the boxes lie in the layout and leaves scrollHeight alone, which also counts a button that is just on
 * its way in from below. In Safari that made a game that fits look too tall.
 */
export function missingHeight(floor: HTMLElement): number {
  let most = 0;
  /** below: how much further down `box` ends than the floor does. */
  const look = (parts: HTMLCollection, box: HTMLElement, below: number, deep: number) => {
    for (const part of parts) {
      if (!(part instanceof HTMLElement)) continue;
      const { display, position, overflowY } = getComputedStyle(part);
      if (display === "contents") look(part.children, box, below, deep);
      if (!part.offsetHeight || position === "absolute" || position === "fixed") continue;
      const out = below + part.offsetTop + part.offsetHeight - (part.offsetParent === box ? box.clientHeight : box.offsetTop + box.offsetHeight);
      most = Math.max(most, out);
      if (deep < DEEP && overflowY === "visible") look(part.children, part, out, deep + 1);
    }
  };
  look(floor.children, floor, 0, 0);
  return most;
}
