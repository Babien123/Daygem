"use client";

import { useEffect, useState } from "react";
import { glowSrc } from "./Poster";
import { lightOf, useAmbientGame } from "./ambient";
import s from "./Ambient.module.css";

/**
 * The fixed backdrop. Two layers so a change of game cross-fades. Each shows the poster's tiny "glow"
 * picture, scaled up and blurred: a soft wash that costs the phone next to nothing.
 * On Games the layer is instead the chosen category's own light (useAmbientLight).
 */
export function Ambient() {
  const game = useAmbientGame();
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
      <div className={s.you} />
      {layers.map((id, i) => {
        const light = id ? lightOf(id) : null;
        return (
          <div key={i} className={s.layer} data-on={(i === top && !!id) || undefined} data-light={light ? id!.slice(6) : undefined}>
            {light ? (
              <div className={s.light} style={{ ["--la" as string]: light[0], ["--lb" as string]: light[1] }} />
            ) : (
              /* eslint-disable-next-line @next/next/no-img-element -- a tiny static picture used as a blurred light */
              id && <img src={glowSrc(id)} alt="" decoding="async" draggable={false} onError={(e) => (e.currentTarget.style.display = "none")} />
            )}
          </div>
        );
      })}
      <div className={s.shade} />
    </div>
  );
}
