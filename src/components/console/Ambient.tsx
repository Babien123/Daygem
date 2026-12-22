"use client";

import { useEffect, useRef, useState } from "react";
import { posterSrc } from "./Poster";
import { useAmbientGame } from "./ambient";
import s from "./Ambient.module.css";

/**
 * The fixed backdrop. Two layers so a change of game cross-fades. The poster is drawn tiny and
 * scaled up before it is blurred: the same soft wash for a fraction of the phone's work.
 */
export function Ambient() {
  const game = useAmbientGame();
  const [layers, setLayers] = useState<[string | null, string | null]>([null, null]);
  const top = useRef(0);
  useEffect(() => {
    setLayers((prev) => {
      if (prev[top.current] === game) return prev;
      top.current = top.current === 0 ? 1 : 0;
      const next: [string | null, string | null] = [prev[0], prev[1]];
      next[top.current] = game;
      return next;
    });
  }, [game]);
  return (
    <div className={s.ambient} aria-hidden>
      <div className={s.base} />
      {layers.map((id, i) => (
        <div key={i} className={s.layer} data-on={(i === top.current && !!id) || undefined}>
          {/* eslint-disable-next-line @next/next/no-img-element -- a static SVG used as a blurred light */}
          {id && <img src={posterSrc(id)} alt="" decoding="async" draggable={false} />}
        </div>
      ))}
      <div className={s.shade} />
    </div>
  );
}
