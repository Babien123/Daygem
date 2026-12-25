"use client";

import { useSyncExternalStore } from "react";

/** The same limit the games' style sheets use for "a phone with little height". */
const QUERY = "(max-width: 640px) and (max-height: 760px)";

function subscribe(onChange: () => void) {
  const mq = window.matchMedia(QUERY);
  mq.addEventListener("change", onChange);
  return () => mq.removeEventListener("change", onChange);
}

/** True on a small phone, for the few games that must show less there, not only show it smaller. */
export function useShortPhone(): boolean {
  return useSyncExternalStore(subscribe, () => window.matchMedia(QUERY).matches, () => false);
}
