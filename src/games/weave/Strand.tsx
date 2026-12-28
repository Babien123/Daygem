"use client";

import { type CSSProperties, useLayoutEffect, useRef } from "react";
import { paint } from "@/components/play/palette";
import k from "@/games/kit/Stage.module.css";
import s from "./Weave.module.css";

/** The drawing is in tenths of a letter's width. */
const UNIT = 10;
/** Where one rope passes a letter on the other rope it keeps this share of the height, so the two wind round each other. */
const NEAR = 0.36;
/** The spring: how hard it pulls, and how fast it settles. */
const PULL = 230;
const DRAG = 15;

const ROPES = [
  { shade: "#0d4a92", mid: "#2f9be8", shine: "#c9f3ff" },
  { shade: "#a63c08", mid: "#ff9a2e", shine: "#fff0c4" },
];

/** A smooth line through the knots: flat at each letter, bending halfway to the next one. */
function curve(ys: ArrayLike<number>, n: number): string {
  const x = (j: number) => (j - 1 - (n - 1) / 2) * UNIT;
  const y = (j: number) => (ys[j]! * UNIT).toFixed(2);
  let d = `M${x(-6)} ${y(0)}H${x(0)}`;
  for (let j = 1; j < n + 2; j++) d += `C${x(j - 0.5)} ${y(j - 1)} ${x(j - 0.5)} ${y(j)} ${x(j)} ${y(j)}`;
  return `${d}H${x(n + 7)}`;
}

/**
 * Two ropes with the letters as beads on them: orange above, blue below. A lifted letter jumps up to the orange rope and
 * both ropes bend after it; `apart` pulls them straight, each with its own word. Heights are springs, moved outside React.
 */
export function Strand({ letters, lifted, apart, onTap }: { letters: string; lifted: ReadonlySet<number>; apart: boolean; onTap: (i: number) => void }) {
  const n = letters.length;
  const box = useRef<HTMLDivElement>(null);
  const beads = useRef<(HTMLButtonElement | null)[]>([]);
  const ropes = useRef<(SVGGElement | null)[]>([]);
  /** Row 0 is the letters, 1 the blue rope, 2 the orange one. The ropes have a knot before the first letter and one after the last. */
  const at = useRef([0, 1, 2].map(() => new Float32Array(n + 2).fill(-7)));
  const speed = useRef([0, 1, 2].map(() => new Float32Array(n + 2)));
  /** The rope falls into place from left to right. */
  const wait = useRef(Float32Array.from({ length: n + 2 }, (_, j) => j * 0.03));
  const goal = useRef([0, 1, 2].map(() => new Float32Array(n + 2)));
  const swing = useRef(1);

  useLayoutEffect(() => {
    const el = box.current!;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0;
    let before = 0;

    const aim = (kick: boolean) => {
      const h = swing.current;
      for (let j = 0; j < n + 2; j++) {
        const up = lifted.has(j - 1);
        const end = j === 0 || j === n + 1;
        const side = j === 0 ? 1 : -1;
        const blue = apart ? h : end ? NEAR * h * side : up ? -NEAR * h : h;
        const orange = apart ? -h : end ? -NEAR * h * side : up ? -h : NEAR * h;
        [up ? -h : h, blue, orange].forEach((to, row) => {
          const move = to - goal.current[row]![j]!;
          goal.current[row]![j] = to;
          // A letter that jumps shakes the rope beside it.
          if (kick && !apart && Math.abs(move) > 0.1) for (const [d, part] of [[1, 2.6], [2, 1.2]] as const) for (const q of [j - d, j + d]) if (q >= 0 && q < n + 2) for (const r of row ? [row] : [0]) speed.current[r]![q]! += move * part;
        });
      }
    };
    const draw = () => {
      for (let i = 0; i < n; i++) beads.current[i]?.style.setProperty("--y", at.current[0]![i + 1]!.toFixed(3));
      ropes.current.forEach((g, r) => {
        const d = curve(at.current[r + 1]!, n);
        g?.querySelectorAll("path").forEach((path) => path.setAttribute("d", d));
      });
    };
    const step = (now: number) => {
      // A slow computer draws fewer pictures of the same fall, never a slower one: the time between two is walked in small steps.
      const time = Math.min(0.3, Math.max(0, (now - before) / 1000));
      const turns = Math.max(1, Math.ceil(time / 0.016));
      const dt = time / turns;
      before = now;
      let moving = false;
      for (let turn = 0; turn < turns; turn++)
        for (let j = 0; j < n + 2; j++) {
          if (wait.current[j]! > 0) {
            wait.current[j]! -= dt;
            moving = true;
            continue;
          }
          for (let row = 0; row < 3; row++) {
            const y = at.current[row]!;
            const v = speed.current[row]!;
            v[j]! += ((goal.current[row]![j]! - y[j]!) * PULL - v[j]! * DRAG) * dt;
            y[j]! += v[j]! * dt;
            if (Math.abs(v[j]!) > 0.01 || Math.abs(goal.current[row]![j]! - y[j]!) > 0.002) moving = true;
          }
        }
      draw();
      raf = moving ? requestAnimationFrame(step) : 0;
    };
    const run = () => {
      if (calm) {
        goal.current.forEach((g, row) => at.current[row]!.set(g));
        return draw();
      }
      if (raf) return;
      before = performance.now();
      raf = requestAnimationFrame(step);
    };

    aim(true);
    draw();
    run();
    // On a tall board the ropes swing higher.
    const seen = new ResizeObserver(() => {
      const wide = beads.current[0]?.offsetWidth || 1;
      swing.current = Math.min(1.75, Math.max(0.78, (el.clientHeight / wide - 1.3) / 2));
      aim(false);
      run();
    });
    seen.observe(el);
    return () => {
      seen.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [n, lifted, apart]);

  return (
    <div className={s.strand} ref={box} style={{ "--n": n } as CSSProperties}>
      <svg className={s.ropes} viewBox="-100 -10 200 20" aria-hidden>
        {ROPES.map((c, r) => (
          <g
            key={c.mid}
            ref={(g) => {
              ropes.current[r] = g;
            }}
            fill="none"
          >
            <path stroke={c.shade} strokeWidth="3.1" transform="translate(0 0.75)" />
            <path stroke={c.mid} strokeWidth="2.9" />
            <path stroke={c.shade} strokeWidth="2.9" strokeDasharray="0.45 1.75" opacity="0.4" />
            <path stroke={c.shine} strokeWidth="0.6" transform="translate(0 -0.75)" />
          </g>
        ))}
      </svg>
      {[...letters].map((ch, i) => {
        const up = lifted.has(i);
        return (
          <button
            key={i}
            ref={(el) => {
              beads.current[i] = el;
            }}
            type="button"
            className={s.spot}
            data-up={up || undefined}
            data-testid="weave-tile"
            data-letter={ch}
            data-index={i}
            aria-pressed={up}
            aria-label={`${ch}, ${up ? "upper" : "lower"} thread`}
            style={{ "--i": i } as CSSProperties}
            onPointerDown={(e) => {
              if (e.pointerType === "mouse" && e.button !== 0) return;
              e.preventDefault();
              onTap(i);
            }}
            onClick={(e) => e.detail === 0 && onTap(i)}
            disabled={apart}
          >
            <span className={s.bead}>
              <span className={k.tile} style={paint("ice")} />
              <span className={k.tile} data-tone="hero" />
              <b>{ch}</b>
            </span>
          </button>
        );
      })}
    </div>
  );
}
