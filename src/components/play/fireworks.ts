import { onFx } from "@/platform/fx";
import { sfx } from "@/platform/sfx";
import s from "./fireworks.module.css";

/*
 * Fireworks: in the light behind the game on New Year's Eve (new-year.ts says when; Fog.tsx fetches this file only then).
 * A right answer sends up two, a streak more, a solved puzzle a whole salvo. They burst behind the board, where
 * the room is open, and never lie over anything you read or press. The same shells greet the new year at midnight
 * (components/app/NewYearMoment.tsx).
 *
 * Each shell has a small canvas of its own, so a frame costs its box and not the whole screen. Sparks never fade, they
 * shrink: half a colour over the room's is grey or brown (docs/play-view.md).
 */

/** Tail and head of a shell's rings. Light enough to stand out in every room. */
const COLOURS = [
  ["#ffc21f", "#fff3c4"],
  ["#ff7ac0", "#ffe0f0"],
  ["#6fdcff", "#e2f8ff"],
  ["#d0a8ff", "#f0e8ff"],
  ["#8df0a8", "#e6ffec"],
  ["#ff9a6b", "#ffe6d6"],
] as const;

/** Where they burst, in parts of the window: in the open round the board. Taken in turn, so two in a row are never on top of each other. */
const TALL = [[0.26, 0.16], [0.76, 0.2], [0.5, 0.12], [0.1, 0.27], [0.9, 0.11], [0.62, 0.24], [0.36, 0.25]] as const;
const WIDE = [[0.82, 0.2], [0.17, 0.17], [0.64, 0.13], [0.93, 0.5], [0.05, 0.42], [0.38, 0.12], [0.75, 0.82]] as const;

const SECONDS = 1.35;
const FLIGHT = 340;
/** No more than this many at once in a game, however fast the answers come. */
const MOST = 7;

interface Shell {
  canvas: HTMLCanvasElement;
  g: CanvasRenderingContext2D;
  born: number;
  /** Half the canvas's side, in CSS pixels. */
  half: number;
  sparks: { x: number; y: number; reach: number; width: number; tail: string; head: string; blink: number }[];
}

/** A place to send shells up from. `quiet`: without the bangs. */
export function launchPad(sky: HTMLElement, quiet: boolean) {
  const shells = new Set<Shell>();
  const waiting = new Set<number>();
  let raf = 0;

  const draw = (now: number) => {
    raf = 0;
    for (const shell of shells) {
      const t = Math.max(0, now - shell.born) / 1000;
      if (t >= SECONDS) {
        shell.canvas.remove();
        shells.delete(shell);
        continue;
      }
      const { g, half } = shell;
      g.clearRect(-half, -half, half * 2, half * 2);
      // The flash: a ball of light that lights the room round it, and shrinks back into nothing.
      if (t < 0.45) {
        const size = half * 0.8 * (1 - t / 0.45) ** 0.7;
        const light = g.createRadialGradient(0, 0, 0, 0, 0, size);
        light.addColorStop(0, "#ffffff");
        light.addColorStop(0.16, `${shell.sparks[0]!.head}cc`);
        light.addColorStop(0.45, `${shell.sparks[0]!.head}40`);
        light.addColorStop(1, `${shell.sparks[0]!.head}00`);
        g.fillStyle = light;
        g.fillRect(-size, -size, size * 2, size * 2);
      }
      const u = t / SECONDS;
      // Out fast, held by the air, then falling.
      const out = (at: number) => 1 - Math.exp(-4.2 * Math.max(0, at));
      const fall = (at: number) => half * 0.2 * Math.max(0, at) ** 2;
      const before = t - 0.16 - 0.1 * u;
      for (const p of shell.sparks) {
        const glint = u > 0.55 && Math.sin(t * 38 + p.blink) > 0.35 ? 1.5 : 1;
        const width = p.width * (1 - u ** 3) * glint;
        const [x, y] = [p.x * p.reach * out(t), p.y * p.reach * out(t) + fall(t)];
        g.strokeStyle = p.tail;
        g.lineWidth = width;
        g.beginPath();
        g.moveTo(p.x * p.reach * out(before), p.y * p.reach * out(before) + fall(before));
        g.lineTo(x, y);
        g.stroke();
        g.fillStyle = p.head;
        g.beginPath();
        g.arc(x, y, width * 0.8, 0, Math.PI * 2);
        g.fill();
      }
    }
    if (shells.size) raf = requestAnimationFrame(draw);
  };

  const burst = (x: number, y: number, radius: number, pick: number) => {
    const half = Math.ceil(radius * 1.45);
    const sharp = Math.min(2, window.devicePixelRatio || 1);
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = half * 2 * sharp;
    canvas.style.cssText = `left: ${x - half}px; top: ${y - half}px; width: ${half * 2}px; height: ${half * 2}px`;
    canvas.className = s.shell!;
    const g = canvas.getContext("2d");
    if (!g) return;
    g.setTransform(sharp, 0, 0, sharp, half * sharp, half * sharp);
    g.lineCap = "round";
    const sparks: Shell["sparks"] = [];
    const ring = (n: number, reach: number, width: number, [tail, head]: readonly [string, string]) => {
      const lean = Math.random() * Math.PI;
      for (let i = 0; i < n; i++) {
        const a = lean + ((i + Math.random() * 0.35) / n) * Math.PI * 2;
        sparks.push({ x: Math.cos(a), y: Math.sin(a), reach: reach * (0.9 + Math.random() * 0.2), width, tail, head, blink: Math.random() * 6 });
      }
    };
    const w = Math.max(3, radius / 30);
    const [outer, inner] = [COLOURS[pick % COLOURS.length]!, COLOURS[(pick + 1 + (pick % 3)) % COLOURS.length]!];
    ring(28, radius, w, outer);
    ring(20, radius * 0.7, w * 0.8, outer);
    ring(13, radius * 0.42, w * 0.9, inner);
    if (!quiet) sfx.bang();
    sky.append(canvas);
    shells.add({ canvas, g, born: performance.now(), half, sparks });
    raf ||= requestAnimationFrame(draw);
  };

  /** One shell at a spot given in parts of the window: at once, or after `wait` ms and a rocket that carries it up. */
  const send = ([px, py]: readonly [number, number], wait: number, scale: number, pick: number) => {
    const { innerWidth: w, innerHeight: h } = window;
    const x = w * px + (Math.random() - 0.5) * 24;
    const y = h * py + (Math.random() - 0.5) * 24;
    const radius = Math.max(100, Math.min(220, Math.min(w, h) * 0.34)) * scale;
    if (!wait) return burst(x, y, radius, pick);
    const later = (ms: number, act: () => void) => {
      const id = window.setTimeout(() => {
        waiting.delete(id);
        act();
      }, ms);
      waiting.add(id);
    };
    later(wait, () => {
      const rocket = document.createElement("i");
      rocket.className = s.rocket!;
      rocket.style.cssText = `left: ${x}px; top: ${y}px; background: linear-gradient(${COLOURS[pick % COLOURS.length]![0]}, transparent)`;
      sky.append(rocket);
      rocket.animate([{ transform: `translateY(${h * 0.5}px)` }, { transform: "none" }], { duration: FLIGHT, easing: "cubic-bezier(0.2, 0.7, 0.4, 1)" });
      later(FLIGHT, () => {
        rocket.remove();
        burst(x, y, radius, pick);
      });
    });
  };

  return {
    send,
    /** How many are in the air or on their way. */
    busy: () => shells.size + waiting.size,
    stop: () => {
      cancelAnimationFrame(raf);
      waiting.forEach((id) => window.clearTimeout(id));
      sky.replaceChildren();
    },
  };
}

/** Behind a game: right answers send them up. */
export function startFireworks(sky: HTMLElement, quiet: boolean): () => void {
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
  const pad = launchPad(sky, quiet);
  let turn = Math.floor(Math.random() * 40);
  let last = -Infinity;
  const off = onFx((kind, level) => {
    if (calm.matches || (kind !== "good" && kind !== "win" && kind !== "hit")) return;
    const now = performance.now();
    // Fast games land many hits a second: those get a small one now and then.
    if (now - last < (kind === "hit" ? 900 : 220)) return;
    last = now;
    const spots = window.innerWidth > window.innerHeight ? WIDE : TALL;
    const many = kind === "win" ? 5 : kind === "hit" ? 1 : level >= 4 ? 4 : level >= 2 ? 3 : 2;
    const room = MOST - pad.busy();
    for (let i = 0; i < Math.min(many, room); i++, turn++) pad.send(spots[turn % spots.length]!, i * 130, kind === "hit" ? 0.7 : i % 2 ? 0.8 : 1, turn);
  });
  return () => {
    off();
    pad.stop();
  };
}

/** Over the whole window: a salvo to begin with, more for about nine seconds, and a last big one. */
export function newYearSalvo(sky: HTMLElement): () => void {
  const pad = launchPad(sky, false);
  const times = [0, 90, 200, 330, 700, 1000, 1350, 1800, 2150, 2500, 3000, 3300, 3700, 4200, 4500, 4900, 5400, 5700, 6100, 6500, 7600, 7680, 7760, 7860, 7960, 8080, 8200];
  // Spread by the golden ratio: each one lands far from the ones just before it.
  times.forEach((at, i) => pad.send([0.08 + 0.84 * ((0.5 + i * 0.618) % 1), 0.1 + 0.62 * ((0.2 + i * 0.382) % 1)], at, i % 3 === 1 ? 0.8 : 1.15, i));
  return pad.stop;
}
