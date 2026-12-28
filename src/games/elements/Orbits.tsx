"use client";

import { useEffect, useRef } from "react";
import { fitCanvas } from "@/games/kit/arcade";
import { roundRect, runLoop } from "@/games/kit/arcade-loop";
import { shells } from "./periodic";

/**
 * The element's own electrons, whirling round its tile: one tilted ring per shell with the right number of
 * electrons on it. One canvas lies on top of the tile, and whatever passes behind is simply not drawn there.
 * The inner shells pass behind it at every angle; only the outermost goes round in front, below the name.
 */

type State = "ask" | "right" | "wrong";
/** The slant of the shells behind the tile, in the order they are used. */
const SLANT = [-0.5, 0.5, 1.08, -1.08, 0.06, 1.52];
const COLOR: Record<State, string> = { ask: "#a8fff0", right: "#ffd84a", wrong: "#ffb0c0" };

/** A glowing dot, drawn once and stamped: far cheaper than a blur on every electron. */
function dot(color: string): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const x = c.getContext("2d")!;
  const g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, "#fff");
  g.addColorStop(0.3, "#fff");
  g.addColorStop(0.36, color);
  g.addColorStop(0.44, `${color}88`);
  g.addColorStop(1, `${color}00`);
  x.fillStyle = g;
  x.fillRect(0, 0, 64, 64);
  return c;
}

export function Orbits({ number, state, className }: { number: number; state: State; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const want = useRef({ number, state });
  want.current = { number, state };

  useEffect(() => {
    const canvas = ref.current!;
    const ctx = canvas.getContext("2d")!;
    const dots = { ask: dot(COLOR.ask), right: dot(COLOR.right), wrong: dot(COLOR.wrong) };
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches || document.documentElement.hasAttribute("data-still");
    let shown = 0;
    let rings: number[] = [];
    let turn = 0;
    let speed = 1;
    let born = 0;
    let last: State = "ask";

    const draw = (now: number) => {
      const w = canvas.width;
      const h = canvas.height;
      const cx = w / 2;
      const cy = h * 0.54;
      ctx.clearRect(0, 0, w, h);
      // The same measures as the tile in the stylesheet.
      const tall = Math.min(h * 0.7, w * 0.46);
      const wide = tall * 0.868;
      const scale = tall / 170;
      const sprite = dots[last];
      ctx.strokeStyle = COLOR[last];
      const ring = (i: number, front: boolean) => {
        const n = rings[i]!;
        const grown = calm ? 1 : Math.min(1, Math.max(0, (now - born) / 420 - i * 0.12));
        if (grown <= 0) return;
        const ease = 1 - (1 - grown) ** 3;
        const outer = i === rings.length - 1;
        const tilt = outer ? -0.1 : SLANT[i % SLANT.length]!;
        // As long as the board allows at this slant.
        const room = Math.min((w * 0.475) / Math.abs(Math.cos(tilt)), (h * 0.44) / Math.abs(Math.sin(tilt)));
        const a = Math.min(room, tall * (outer ? 1.18 : 0.98 + 0.05 * i)) * (0.5 + 0.5 * ease);
        const b = outer ? tall * 0.2 * ease : a * 0.27;
        const y0 = outer ? cy + tall * 0.33 : cy;
        ctx.globalAlpha = ease * (front ? 0.95 : 0.6);
        ctx.lineWidth = (outer ? 3 : 1.8) * scale;
        ctx.beginPath();
        ctx.ellipse(cx, y0, a, b, tilt, front ? 0 : Math.PI, front ? Math.PI : Math.PI * 2);
        ctx.stroke();
        const size = (n <= 2 ? 32 : n <= 8 ? 27 : n <= 18 ? 19 : 14) * scale;
        const way = i % 2 ? -1 : 1;
        ctx.globalAlpha = ease * (front ? 1 : 0.8);
        for (let j = 0; j < n; j++) {
          const t = way * turn * (1.5 - i * 0.12) + (j / n) * Math.PI * 2 + i * 1.1;
          const s = Math.sin(t);
          if (s >= 0 !== front) continue;
          const x = Math.cos(t) * a;
          const y = s * b;
          const near = size * (1 + s * 0.22);
          ctx.drawImage(sprite, cx + x * Math.cos(tilt) - y * Math.sin(tilt) - near / 2, y0 + x * Math.sin(tilt) + y * Math.cos(tilt) - near / 2, near, near);
        }
      };
      // Behind the tile: everything outside its edge.
      ctx.save();
      roundRect(ctx, cx - wide / 2, cy - tall / 2, wide, tall * 1.03, tall * 0.11);
      ctx.rect(0, 0, w, h);
      ctx.clip("evenodd");
      rings.forEach((_, i) => (ring(i, false), i < rings.length - 1 && ring(i, true)));
      ctx.restore();
      if (rings.length) ring(rings.length - 1, true);
      ctx.globalAlpha = 1;
    };

    const step = (dt: number, now: number) => {
      const { number: z, state: st } = want.current;
      if (z !== shown) {
        shown = z;
        rings = shells(z);
        born = now;
      }
      if (st !== last) {
        // A right answer whips them round, a miss nearly stops them.
        if (st === "right") speed = 9;
        last = st;
      }
      const goal = st === "wrong" ? 0.18 : 1;
      speed += (goal - speed) * Math.min(1, dt * 2.4);
      turn += dt * speed;
      draw(now);
    };
    const unfit = fitCanvas(canvas, () => draw(performance.now()));
    if (calm) {
      // Standing still: only redrawn when something changes.
      let seen = "";
      const stop = runLoop((_, now) => {
        const key = `${want.current.number}${want.current.state}`;
        if (key !== seen) step(0, now);
        seen = key;
      });
      return () => (stop(), unfit());
    }
    const stop = runLoop(step);
    return () => (stop(), unfit());
  }, []);

  return <canvas ref={ref} className={className} aria-hidden />;
}
