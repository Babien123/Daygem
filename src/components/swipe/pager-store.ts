"use client";

import { usePathname } from "next/navigation";
import { createContext, useContext, useSyncExternalStore } from "react";

/**
 * What the page turn tells the rest of the site. While a page is being turned (and until the router has
 * caught up) the page on screen is not the one in the address bar; the tabs follow the one on screen.
 */
let shown: string | null = null;
const listeners = new Set<() => void>();

export function setShownPage(path: string | null) {
  if (shown === path) return;
  shown = path;
  for (const l of listeners) l();
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

/** Where you were on a page: what it was showing ("?category=words") and how far down. */
export interface Spot {
  search: string;
  y: number;
}
export const TOP: Spot = { search: "", y: 0 };

/** Set inside the pages that lie ready beside the real one: which page, and the spot it opens at. Null on the real page. */
export const PaneContext = createContext<{ path: string; spot: Spot } | null>(null);
export const usePane = () => useContext(PaneContext);

/** The spot a page being swiped to is about to open at, so a long page can draw that far at once. */
let arriving: { path: string; spot: Spot } | null = null;
export const setArriving = (a: typeof arriving) => void (arriving = a);
export const arrivingAt = (path: string) => (arriving?.path === path ? arriving.spot.y : 0);

/**
 * "plain" in localStorage (the browser tests): one page in the document at a time, whole. No pages in
 * advance, no hint, and no long page drawn piece by piece.
 */
export function plainPages(): boolean {
  try {
    return window.localStorage.getItem("daygem:page-swipe") === "plain";
  } catch {
    return false;
  }
}

/** The path of the page this component is shown on. */
export function useShownPath(): string {
  const path = usePathname();
  const pane = useContext(PaneContext);
  const turned = useSyncExternalStore(subscribe, () => shown, () => null);
  return pane?.path ?? turned ?? path;
}

/** The bottom bar's light slides with the finger. `tabs` is how far, in tabs; null when the finger lets go. */
type DragListener = (tabs: number | null) => void;
const dragListeners = new Set<DragListener>();
export const onPageDrag = (l: DragListener) => {
  dragListeners.add(l);
  return () => void dragListeners.delete(l);
};
export const tellPageDrag: DragListener = (tabs) => {
  for (const l of dragListeners) l(tabs);
};
