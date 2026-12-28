/** Boxes on the way down from the floor to the board: the game itself, its board beside its answers, a column. */
const DEEP = 3;

/**
 * How many pixels of a game don't fit in the height it was given (see .floor in PlayShell.module.css), or 0: a part that
 * ends below the box it stands in, or that lies over the part under it.
 *
 * It asks where the boxes lie in the layout and leaves scrollHeight alone, which also counts a button that is just on its
 * way in from below. In Safari that made a game that fits look too tall.
 */
export function missingHeight(floor: HTMLElement): number {
  let most = 0;
  const look = (box: HTMLElement, deep: number) => {
    const seen: { left: number; right: number; top: number; end: number }[] = [];
    const parts = [...box.children];
    for (const part of parts) {
      if (!(part instanceof HTMLElement)) continue;
      const { display, position, overflowY } = getComputedStyle(part);
      if (display === "contents") parts.push(...part.children); // stands in this box itself
      if (!part.offsetHeight || position === "absolute" || position === "fixed") continue;
      const inside = part.offsetParent === box;
      const left = part.offsetLeft;
      const top = part.offsetTop - (inside ? 0 : box.offsetTop);
      const it = { left, right: left + part.offsetWidth, top, end: top + part.offsetHeight };
      most = Math.max(most, it.end - (inside ? box.clientHeight : box.offsetHeight));
      // Among many small ones (the squares of a board) none lies over another.
      if (parts.length < 13) {
        for (const other of seen) {
          const [upper, lower] = other.top < top ? [other, it] : [it, other];
          if (upper.top < lower.top && upper.left < lower.right && upper.right > lower.left) most = Math.max(most, upper.end - lower.top);
        }
      }
      seen.push(it);
      if (deep < DEEP && overflowY === "visible") look(part, deep + 1);
    }
  };
  look(floor, 0);
  return most;
}
