/**
 * The order of today's cards in the deck. Pure, so it's easy to test.
 *
 * The first game you haven't played is on top. Finished cards go to the bottom of the pile (oldest
 * finish lowest is not needed: they keep their place in the set). When every playable card is done the
 * deck is laid out as a fan instead.
 */
export type DeckState = "open" | "done" | "locked";

export interface DeckLayout {
  /** Slot indices, top card first. */
  order: number[];
  /** Every playable card is finished: lay them out side by side. */
  fan: boolean;
}

export function deckOrder(slots: readonly { index: number; state: DeckState }[]): DeckLayout {
  const open = slots.filter((s) => s.state === "open").map((s) => s.index);
  const done = slots.filter((s) => s.state === "done").map((s) => s.index);
  const locked = slots.filter((s) => s.state === "locked").map((s) => s.index);
  return { order: [...open, ...done, ...locked], fan: open.length === 0 && done.length > 0 };
}

/** The same deck with one card brought to the top (a tap on a card behind), the rest keeping their order. */
export function bringToTop(order: readonly number[], index: number): number[] {
  return order.includes(index) ? [index, ...order.filter((i) => i !== index)] : [...order];
}

/** The top card sent to the back (a swipe), or the back card pulled to the top (`dir` -1). */
export function cycle(order: readonly number[], dir: 1 | -1 = 1): number[] {
  if (order.length < 2) return [...order];
  return dir === 1 ? [...order.slice(1), order[0]!] : [order[order.length - 1]!, ...order.slice(0, -1)];
}

/**
 * Which finished game should get its "welcome back" moment: the most recently finished one that hasn't
 * had it yet. Everything else unseen is marked seen without a show (e.g. played on another device).
 */
export function pendingReveal(done: readonly { id: string; finishedAt: string }[], seen: readonly string[], now = Date.now(), freshMs = 10 * 60_000): string | null {
  const fresh = done.filter((d) => !seen.includes(d.id) && now - Date.parse(d.finishedAt) < freshMs).sort((a, b) => Date.parse(b.finishedAt) - Date.parse(a.finishedAt));
  return fresh[0]?.id ?? null;
}
