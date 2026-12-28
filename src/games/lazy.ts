import { type ComponentType, createElement, lazy, useState } from "react";

/**
 * Code-split a game part (its play view or its cover). The registry stays tiny, so pages
 * only download the games they actually show. `preload()` starts the download early,
 * for example while the intro screen is up, so pressing Play never waits on the network.
 *
 * The part is a plain function component (not the lazy object itself): server pages render
 * covers through the "use client" boundary in parts.ts, and client references must be functions.
 * Render it inside a <Suspense> boundary.
 */
export function lazyPart<M, K extends keyof M>(load: () => Promise<M>, name: K) {
  let pending: Promise<M> | undefined;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let loaded: ComponentType<any> | undefined;
  const get = () =>
    (pending ??= load().then((m) => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      loaded = m[name] as ComponentType<any>;
      return m;
    }));
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const Lazy = lazy(() => get().then((m) => ({ default: m[name] as ComponentType<any> })));
  // Once the download is in, the part is drawn at once: React.lazy would still show the fallback first, and React keeps
  // a fallback up for 300 ms. Chosen when it mounts and then kept, so a part never starts over in the middle of a game.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const Part = (props: any) => {
    const [Type] = useState(() => loaded ?? Lazy);
    return createElement(Type, props);
  };
  Part.displayName = `Lazy(${String(name)})`;
  return Object.assign(Part, { preload: get });
}

/** Start downloading a lazily loaded part, if it is one. */
export function preloadPart(part: unknown) {
  const p = part as { preload?: () => Promise<unknown> } | undefined;
  p?.preload?.().catch(() => {});
}
