import { lazy, type ComponentType } from "react";

/**
 * Code-split a game part (its play view or its cover). The registry stays tiny, so pages
 * only download the games they actually show. `preload()` starts the download early,
 * for example while the intro screen is up, so pressing Play never waits on the network.
 */
export function lazyPart<M, K extends keyof M>(load: () => Promise<M>, name: K) {
  let pending: Promise<M> | undefined;
  const get = () => (pending ??= load());
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const Part = lazy(() => get().then((m) => ({ default: m[name] as ComponentType<any> })));
  return Object.assign(Part, { preload: get });
}

/** Start downloading a lazily loaded part, if it is one. */
export function preloadPart(part: unknown) {
  const p = part as { preload?: () => Promise<unknown> } | undefined;
  p?.preload?.().catch(() => {});
}
