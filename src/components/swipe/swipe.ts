/** The rules of the sideways page turn on phones. Pure, so they can be tested without a finger. */

/** The site's main pages from left to right. You is three pages: Profile, League and Ranks. */
export const PAGE_ORDER = ["/", "/explore", "/profile", "/leagues", "/leaderboards"] as const;
export type SwipePage = (typeof PAGE_ORDER)[number];

/** 1: towards the next page (the finger moves left). -1: back towards Home. */
export type Dir = 1 | -1;

export const isSwipePage = (path: string): path is SwipePage => (PAGE_ORDER as readonly string[]).includes(path);

export function neighbour(path: string, dir: Dir): SwipePage | null {
  if (!isSwipePage(path)) return null;
  return PAGE_ORDER[PAGE_ORDER.indexOf(path) + dir] ?? null;
}

/** Which way the pages move when going straight from one to another (a tapped tab). */
export function direction(from: string, to: string): Dir | null {
  if (!isSwipePage(from) || !isSwipePage(to) || from === to) return null;
  return PAGE_ORDER.indexOf(to) > PAGE_ORDER.indexOf(from) ? 1 : -1;
}

/** The page to draw in advance next: the nearest not drawn yet, the one to the right before the one to the left. */
export function nextToDraw(path: string, drawn: readonly string[]): SwipePage | null {
  if (!isSwipePage(path)) return null;
  const at = PAGE_ORDER.indexOf(path);
  // The open page itself comes last: it is needed once you have left it.
  const far = (p: SwipePage) => Math.abs(PAGE_ORDER.indexOf(p) - at) || 9;
  return PAGE_ORDER.filter((p) => !drawn.includes(p)).sort((a, b) => far(a) - far(b) || PAGE_ORDER.indexOf(b) - PAGE_ORDER.indexOf(a))[0] ?? null;
}

/** The place of a page's tab in the bottom bar: Home, Games, and You for its three pages. */
export const tabOf = (path: SwipePage) => Math.min(2, PAGE_ORDER.indexOf(path));

/** Is a finger that has moved this far turning the page, scrolling it, or not decided yet? */
export function intent(dx: number, dy: number): "turn" | "scroll" | null {
  if (Math.hypot(dx, dy) < 8) return null;
  return Math.abs(dx) > Math.abs(dy) * 1.25 ? "turn" : "scroll";
}

/** Let go: turn the page or fall back? `v` is the finger's speed in px/ms, same sign as `dx`. */
export function turns(dx: number, v: number, width: number): boolean {
  const dir = Math.sign(dx);
  // A flick back at the end means "never mind", however far the page had come.
  if (v * dir < -0.25) return false;
  return Math.abs(dx) > width * 0.33 || (Math.abs(dx) > 16 && v * dir > 0.3);
}

/** At the first and last page there is nothing to turn to: the page gives a little, then holds. */
export function rubber(dx: number, width: number): number {
  const max = width * 0.16;
  return Math.sign(dx) * max * (1 - Math.exp(-Math.abs(dx) / (max * 2.4)));
}

/** How long the rest of the way takes, following on from the finger's speed. */
export function settleMs(left: number, v: number): number {
  return Math.round(Math.min(340, Math.max(190, (Math.abs(left) / Math.max(Math.abs(v), 0.9)) * 1.1)));
}
