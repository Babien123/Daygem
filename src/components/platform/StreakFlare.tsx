"use client";

import { useEffect, useRef, useState } from "react";
import { LiveFlame } from "@/components/fire/LiveFlame";
import type { FlameLevel } from "@/components/fire/flame-gl";
import { throwSparks } from "@/components/fire/sparks";
import { sfx } from "@/platform/sfx";
import { flameLevel, flameStrength } from "@/platform/streak";
import s from "./StreakFlare.module.css";

/** The top bar's flame leaps as the sparks reach it. */
function catchFire(bar: Element | null, first: boolean) {
  const flame = bar?.querySelector('[data-testid="streak-flame"]');
  if (!bar || !flame) return;
  if (!first) {
    flame.animate([{ filter: "brightness(1.7)" }, { filter: "none" }], { duration: 160 });
    return;
  }
  flame.animate([{ transform: "scale(0.6)" }, { transform: "scale(2.1) translateY(-8%)", filter: "brightness(1.6)", offset: 0.3 }, { transform: "scale(0.94)", offset: 0.65 }, { transform: "none" }], { duration: 720, easing: "cubic-bezier(.2,.8,.3,1)" });
  bar.animate([{ boxShadow: "0 0 24px 2px rgba(255,140,40,.6), inset 0 0 16px rgba(255,150,50,.5)" }, { boxShadow: "0 0 30px 6px rgba(255,140,40,0), inset 0 0 16px rgba(255,150,50,0)" }], { duration: 1100, easing: "ease-out" });
}

/**
 * The streak catching fire on the results screen. A new day gives a short flare around a small flame, a
 * rescued streak a tall blaze. Sparks then fly to the flame in the top bar: `onLand` is when the first arrives.
 */
export function StreakFlare({ days, big = false, delayMs, skip = false, paused = false, onLit, onLand }: { days: number; big?: boolean; delayMs: number; skip?: boolean; paused?: boolean; onLit?: () => void; onLand?: () => void }) {
  const [lit, setLit] = useState(false);
  const root = useRef<HTMLElement>(null);
  const latest = useRef({ days, onLit, onLand });
  latest.current = { days, onLit, onLand };
  // A tap that skips the reveal lights it at once.
  useEffect(() => {
    if (lit) return;
    const id = window.setTimeout(() => setLit(true), skip ? 0 : delayMs);
    return () => window.clearTimeout(id);
  }, [skip, delayMs, lit]);
  useEffect(() => {
    if (!lit) return;
    latest.current.onLit?.();
    sfx.flare(big);
    if (!root.current || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      latest.current.onLand?.();
      return;
    }
    const bar = document.querySelector('[data-testid="header-streak"]');
    return throwSparks({
      from: root.current,
      to: bar?.querySelector('[data-testid="streak-flame"]') ?? null,
      big,
      level: flameLevel(Math.max(1, latest.current.days)) as FlameLevel,
      strength: flameStrength(latest.current.days),
      onLand: (first) => {
        catchFire(bar, first);
        if (!first) return;
        latest.current.onLand?.();
        sfx.flareCaught();
      },
    });
  }, [lit, big]);
  return (
    <i ref={root} className={s.flare} data-big={big || undefined} data-lit={lit || undefined} data-testid="streak-flare" aria-hidden>
      {big && <i className={s.ring} />}
      <LiveFlame days={days} big={big} lit={lit} paused={paused} />
    </i>
  );
}
