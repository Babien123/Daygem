"use client";

import { useEffect, useLayoutEffect, useRef } from "react";
import { type FxKind, onFx } from "@/platform/fx";
import { lastPress } from "@/platform/press";
import { isNewYearsEve } from "./new-year";
import s from "./Fog.module.css";

/** How each kind of event lights the room: the colour of its bloom, how strong, how long. */
const BLOOM: Record<FxKind, { tone: string; peak: number; ms: number } | null> = {
  good: { tone: "good", peak: 0.85, ms: 1000 },
  win: { tone: "win", peak: 1, ms: 1500 },
  near: { tone: "near", peak: 0.6, ms: 800 },
  hit: { tone: "hit", peak: 0.5, ms: 460 },
  count: { tone: "hit", peak: 0.75, ms: 900 },
  bad: null,
  tick: null,
};

/** How many times a second the clouds and the dust move. They are too soft and too slow for anyone to see the steps. */
const BEAT = 12;
/** Each speck of dust: where it rises, how big it is, how many seconds it takes, how far up it is from the start, how it sways. */
const SPECKS = Array.from({ length: 14 }, (_, i) => ({ left: `${(i * 37 + 5) % 100}%`, size: 4 + ((i * 7) % 5), seconds: 20 + ((i * 5) % 9) * 2, ahead: ((i * 11) % 23) / 23, sway: ((i * 13) % 9) * 4 - 16 }));
/** From 0 to 1 and back again, gently, `seconds` each way. */
const tide = (t: number, seconds: number) => (1 - Math.cos((t / seconds) * Math.PI)) / 2;

/**
 * The room a game is played in: coloured light in the game's own hues that never stands still, and that
 * answers what you do. A right answer blooms, a miss flushes the edges red, a streak heats the whole room.
 *
 * Everything that moves is a transform or an opacity on a layer drawn once (see Fog.module.css). Events come from platform/fx.ts, sent by the sound effects.
 *
 * What always moves does so on a clock of its own, a few times a second, all of it in the same frame. In the frames
 * between only what the game itself changed is drawn again. (A stylesheet animation with steps() should do the same,
 * but in a game that moves something in every frame the browser then has the whole screen laid together every time.)
 */
export function Fog({ quiet = false }: { /** The game is made of sound: nothing here may make any. */ quiet?: boolean }) {
  const dawn = useRef<HTMLSpanElement>(null);
  const bloom = useRef<HTMLSpanElement>(null);
  const rim = useRef<HTMLSpanElement>(null);
  const heat = useRef<HTMLSpanElement>(null);
  const cloudA = useRef<HTMLSpanElement>(null);
  const cloudB = useRef<HTMLSpanElement>(null);
  const dust = useRef<HTMLSpanElement>(null);
  const sky = useRef<HTMLSpanElement>(null);
  // The first light grows out of the button that was pressed until it reaches the farthest corner.
  useLayoutEffect(() => {
    const { innerWidth: w, innerHeight: h } = window;
    const { x, y } = lastPress() ?? { x: w / 2, y: h * 0.6 };
    dawn.current!.style.cssText = `left: ${x}px; top: ${y}px; --reach: ${Math.hypot(Math.max(x, w - x), Math.max(y, h - y)) / 108}`;
  }, []);
  useLayoutEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const specks = [...dust.current!.children] as HTMLElement[];
    const start = performance.now();
    const move = () => {
      // "Moving covers" off in the settings: the light rests, but still answers what you do.
      if (document.documentElement.hasAttribute("data-still")) return;
      const t = (performance.now() - start) / 1000;
      const [a, b] = [tide(t, 21), tide(t, 17)];
      cloudA.current!.style.transform = `translate(${46 * a}vw, ${34 * a}vh) scale(${1 + 0.15 * a})`;
      cloudB.current!.style.transform = `translate(${-42 * b}vw, ${-38 * b}vh) scale(${1 - 0.1 * b})`;
      specks.forEach((el, i) => {
        const { seconds, ahead, sway } = SPECKS[i]!;
        const up = (t / seconds + ahead) % 1;
        el.style.transform = `translate(${sway * Math.sin(up * 9)}px, ${-104 * up}vh)`;
      });
    };
    move();
    const beat = window.setInterval(move, 1000 / BEAT);
    return () => window.clearInterval(beat);
  }, []);
  useEffect(() => {
    let last = 0;
    let warmth = 0;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
    const warm = (to: number) => {
      warmth = Math.max(0, Math.min(5, to));
      if (heat.current) heat.current.style.opacity = String(warmth * 0.17);
    };
    return onFx((kind, level) => {
      if (kind === "good") warm(Math.max(warmth + 1, level));
      if (kind === "bad") warm(0);
      if (calm.matches) return;
      if (kind === "bad" || kind === "tick") {
        const peak = kind === "bad" ? 0.95 : 0.4 + level * 0.25;
        // It comes in from the edges and leaves the same way. Fading it out would lay half a red over the room, and over green that is brown.
        rim.current?.animate(
          [
            { opacity: 0, transform: "scale(1.5)" },
            { opacity: peak, transform: "scale(1)", offset: 0.14 },
            { opacity: peak, transform: "scale(1)", offset: 0.3 },
            { opacity: peak, transform: "scale(2.3)" },
          ],
          { duration: kind === "bad" ? 760 : 620, easing: "ease-out" },
        );
        return;
      }
      const b = BLOOM[kind];
      const el = bloom.current;
      const now = performance.now();
      // Fast games land many hits a second; the light follows every one it has time for.
      if (!b || !el || (kind === "hit" && now - last < 120)) return;
      last = now;
      el.dataset.tone = b.tone;
      const size = 1 + Math.min(5, level) * 0.07;
      el.animate(
        [
          { opacity: 0, transform: `scale(${0.55 * size})` },
          { opacity: b.peak, transform: `scale(${0.95 * size})`, offset: 0.2 },
          { opacity: 0, transform: `scale(${1.3 * size})` },
        ],
        { duration: b.ms, easing: "cubic-bezier(0.22, 1, 0.36, 1)" },
      );
    });
  }, []);
  // One night a year right answers send up fireworks (fireworks.ts).
  useEffect(() => {
    if (!isNewYearsEve(new Date())) return;
    let stop: (() => void) | undefined;
    let gone = false;
    import("./fireworks").then(
      ({ startFireworks }) => {
        if (!gone && sky.current) stop = startFireworks(sky.current, quiet);
      },
      () => {}, // the connection dropped: the game goes on without them
    );
    return () => {
      gone = true;
      stop?.();
    };
  }, [quiet]);
  return (
    <>
      <span ref={dawn} className={s.dawn} aria-hidden />
      <div
        className={s.fog}
        aria-hidden
        onAnimationEnd={(e) => {
          // The room is lit: the first light behind it would only cost a layer from here on.
          if (e.target === e.currentTarget && dawn.current) dawn.current.style.display = "none";
        }}
      >
        <span ref={cloudA} className={s.cloudA} />
        <span ref={cloudB} className={s.cloudB} />
        <span ref={heat} className={s.heat} />
        <span ref={bloom} className={s.bloom} />
        <span ref={rim} className={s.rim} />
        <span ref={sky} className={s.sky} data-testid="fireworks" />
        <span ref={dust} className={s.dust}>
          {SPECKS.map(({ left, size }) => (
            <i key={left} className={s.speck} style={{ left, width: size, height: size }} />
          ))}
        </span>
      </div>
    </>
  );
}
