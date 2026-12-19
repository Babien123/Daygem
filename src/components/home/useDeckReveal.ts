"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { hasSeen, markSeenOnce, seenList } from "@/platform/seen";
import { buzz, sfx } from "@/platform/sfx";
import type { useDaily } from "@/platform/useDaily";
import type { DeckReveal } from "./DailyDeck";
import { pendingReveal } from "./deck";

type Daily = NonNullable<ReturnType<typeof useDaily>>;

/**
 * Coming back to Today after a game. Once per game:
 *   0 ms     the card you just played is on top, face up
 *   250 ms   it turns over: score and place
 *   900 ms   its shard lifts off the corner and arcs down into the gem's socket (700 ms)
 *   1700 ms  the card slides to the back and the next one rises
 * A tap anywhere jumps to the end. With reduced motion nothing plays: you just see the end state.
 *
 * `shards` is how many shards the socket should show right now (the new one only once it has landed).
 */
export function useDeckReveal(daily: Daily | null, gemGlow: string): { reveal: DeckReveal | null; shards: number; landed: number } {
  const [reveal, setReveal] = useState<DeckReveal | null>(null);
  const [held, setHeld] = useState(0);
  const [landed, setLanded] = useState(0);
  const timers = useRef<number[]>([]);
  const flier = useRef<HTMLElement | null>(null);
  const started = useRef<number | null>(null);

  const finish = useCallback(() => {
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current = [];
    flier.current?.remove();
    flier.current = null;
    setReveal(null);
    setHeld(0);
  }, []);

  const puzzle = daily?.puzzle;
  useEffect(() => {
    if (!daily || puzzle === undefined || started.current === puzzle) return;
    started.current = puzzle;
    const done = daily.slots.filter((x) => x.state === "done" && x.game && x.result).map((x) => ({ id: x.game!.id, finishedAt: x.result!.finishedAt }));
    const seen = seenList(puzzle).filter((m) => m.startsWith("card:")).map((m) => m.slice(5));
    const id = pendingReveal(done, seen);
    for (const d of done) if (!hasSeen(puzzle, "card", d.id)) markSeenOnce(puzzle, "card", d.id);
    if (!id || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const nth = daily.completed;
    setReveal({ gameId: id, phase: "front" });
    setHeld(1);
    const at = (ms: number, fn: () => void) => timers.current.push(window.setTimeout(fn, ms));
    at(250, () => {
      sfx.flip();
      setReveal({ gameId: id, phase: "back" });
    });
    at(900, () => {
      const from = document.querySelector<HTMLElement>(`[data-shard-from="${id}"]`)?.getBoundingClientRect();
      const to = document.querySelector<HTMLElement>(`[data-shard-slot="${nth}"]`)?.getBoundingClientRect();
      if (!from || !to || !to.width) return;
      // Two nested boxes: the outer one travels sideways, the inner one falls. Different easings make the arc.
      const outer = document.createElement("div");
      const inner = document.createElement("div");
      outer.style.cssText = `position:fixed;left:${from.left + from.width / 2 - 9}px;top:${from.top + from.height / 2 - 9}px;width:18px;height:18px;z-index:400;pointer-events:none;will-change:transform`;
      inner.style.cssText = `width:18px;height:18px;border-radius:4px;background:linear-gradient(135deg,#fff,${gemGlow} 46%,color-mix(in srgb,${gemGlow} 55%,#000));box-shadow:0 0 18px ${gemGlow},0 0 4px #fff;will-change:transform`;
      outer.appendChild(inner);
      document.body.appendChild(outer);
      flier.current = outer;
      const dx = to.left + to.width / 2 - (from.left + from.width / 2);
      const dy = to.top + to.height / 2 - (from.top + from.height / 2);
      outer.animate([{ transform: "translateX(0)" }, { transform: `translateX(${dx}px)` }], { duration: 700, easing: "cubic-bezier(.45,0,.4,1)", fill: "forwards" });
      inner.animate(
        [
          { transform: "translateY(0) rotate(45deg) scale(1)", offset: 0 },
          { transform: `translateY(${Math.min(-46, dy * 0.18 - 40)}px) rotate(160deg) scale(1.5)`, offset: 0.34, easing: "cubic-bezier(.5,0,.9,.6)" },
          { transform: `translateY(${dy}px) rotate(405deg) scale(0.9)`, offset: 1 },
        ],
        { duration: 700, easing: "cubic-bezier(.2,.7,.4,1)", fill: "forwards" },
      );
    });
    at(1600, () => {
      flier.current?.remove();
      flier.current = null;
      setHeld(0);
      setLanded(nth);
      sfx.place();
      buzz(15);
    });
    at(1700, () => setReveal(null));
    at(2600, () => setLanded(0));
    return undefined;
    // The set is read once per day; later changes (another tab) simply show their end state.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [puzzle, daily === null]);

  // A tap anywhere skips to the end.
  useEffect(() => {
    if (!reveal) return;
    const skip = () => finish();
    window.addEventListener("pointerdown", skip, { capture: true, once: true });
    window.addEventListener("keydown", skip, { capture: true, once: true });
    return () => {
      window.removeEventListener("pointerdown", skip, { capture: true });
      window.removeEventListener("keydown", skip, { capture: true });
    };
  }, [reveal, finish]);
  // Leaving the page mid-flight: take the shard with us. (Timers are left alone: they only set state,
  // and in development React runs this cleanup once right after mounting.)
  useEffect(() => () => flier.current?.remove(), []);

  return { reveal, shards: Math.max(0, Math.min(3, (daily?.completed ?? 0) - held)), landed };
}
