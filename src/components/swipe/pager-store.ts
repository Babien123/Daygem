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

/** Set inside the page that is being pulled in: its own path. Null on the real page. */
export const PanePath = createContext<string | null>(null);

/** True inside the page being pulled in, which only ever shows its first screen. */
export const useInPane = () => useContext(PanePath) !== null;

/** The path of the page this component is shown on. */
export function useShownPath(): string {
  const path = usePathname();
  const pane = useContext(PanePath);
  const turned = useSyncExternalStore(subscribe, () => shown, () => null);
  return pane ?? turned ?? path;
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
