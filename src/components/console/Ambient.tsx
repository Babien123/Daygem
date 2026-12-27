"use client";

import { useEffect, useState } from "react";
import { washSrc } from "./Poster";
import { usePathname } from "next/navigation";
import { lightOf, useAmbientGame, useLitPane } from "./ambient";
import s from "./Ambient.module.css";

/** The pages lit in your league's colours. */
const YOU_PAGES = ["/profile", "/leagues", "/leaderboards"];

/**
 * The fixed backdrop. Two layers so a change of game cross-fades. Each shows the poster's tiny "wash"
 * picture (blurred when it was made), stretched over the screen: a soft wash that costs the phone next to nothing.
 * On Games the layer is instead the chosen category's own light (useAmbientLight).
 */
export function Ambient() {
  const game = useAmbientGame();
  // The page on screen: the one being swiped in, or the one in the address bar.
  const page = useLitPane();
  const path = usePathname();
  const you = YOU_PAGES.includes(page ?? path) || undefined;
  // Which layer is on top travels with the layers, so a change is one pure state update.
  const [{ layers, top }, setState] = useState<{ layers: [string | null, string | null]; top: 0 | 1 }>({ layers: [null, null], top: 0 });
  useEffect(() => {
    setState((prev) => {
      if (prev.layers[prev.top] === game) return prev;
      const top = prev.top === 0 ? 1 : 0;
      const layers: [string | null, string | null] = [prev.layers[0], prev.layers[1]];
      layers[top] = game;
      return { layers, top };
    });
  }, [game]);
  return (
    <div className={s.ambient} aria-hidden>
      <div className={s.base} />
      <div className={s.you} data-on={you} />
      {layers.map((id, i) => {
        const light = id ? lightOf(id) : null;
        return (
          <div key={i} className={s.layer} data-on={(i === top && !!id) || undefined} data-light={light ? id!.slice(6) : undefined}>
            {light ? (
              <div className={s.light} style={{ ["--la" as string]: light[0], ["--lb" as string]: light[1] }} />
            ) : (
              /* eslint-disable-next-line @next/next/no-img-element -- a tiny static picture used as a blurred light */
              id && <img src={washSrc(id)} alt="" decoding="async" draggable={false} onError={(e) => (e.currentTarget.style.display = "none")} />
            )}
          </div>
        );
      })}
      <div className={s.shade} data-you={you} />
    </div>
  );
}
