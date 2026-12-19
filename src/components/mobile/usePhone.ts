"use client";

import { useSyncExternalStore } from "react";

/** The phone layout: same breakpoint as the bottom tab bar. */
export const PHONE_QUERY = "(max-width: 760px)";

const subscribe = (cb: () => void) => {
  const mq = window.matchMedia(PHONE_QUERY);
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
};

/** True on phones. Always false on the server, so only use it for client-only views. */
export function usePhone() {
  return useSyncExternalStore(subscribe, () => window.matchMedia(PHONE_QUERY).matches, () => false);
}
