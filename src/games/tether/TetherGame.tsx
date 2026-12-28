"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { HUES } from "@/components/play/palette";
import { fitCanvas, glow, orb as ball, Particles, sunglow } from "@/games/kit/arcade";
import a from "@/games/kit/ArcadeField.module.css";
import { GameHud, scrollGameIntoView } from "@/games/kit/GameHud";
import k from "@/games/kit/Stage.module.css";
import { sfx } from "@/platform/sfx";
import type { GameViewProps } from "@/platform/types";
import { BUCKET_MS, createCourse, drain, DURATION_MS, gain, MAX_MULT, multOf, orbAt, radiusAt, tellAt, toRounds } from "./logic";
import { Cabin, Wall } from "./Cabin";
import s from "./Tether.module.css";

/** Keyboard cursor speed, arena units per second. */
const KEY_SPEED = 95;
const KEY_DIR: Record<string, [number, number]> = {
  arrowup: [0, -1],
  w: [0, -1],
  arrowdown: [0, 1],
  s: [0, 1],
  arrowleft: [-1, 0],
  a: [-1, 0],
  arrowright: [1, 0],
  d: [1, 0],
};
const clampView = (v: number) => Math.max(0, Math.min(100, v));
const TEAL = HUES.teal;
const GOLD = HUES.gold;
const RED = HUES.ruby;
/** The orb's streak from its thin end to the orb. Solid colours, since gold half seen over teal is olive. */
const STREAK = ["#e0489f", "#ff5f7e", "#ff7d52", "#ff9a3c", "#ffb52e"];

interface View {
  orb: { x: number; y: number };
  r: number;
  cur: { x: number; y: number };
  on: boolean;
  tell: boolean;
  /** 0..1: how full the multiplier is */
  charge: number;
  now: number;
}

/** What is in the arena: the ring to stay in, the orb in the middle of it, your sight, and the light between them. In 100 x 100 units. */
function paint(ctx: CanvasRenderingContext2D, v: View, orbTrail: { x: number; y: number }[], sightTrail: { x: number; y: number }[], fx: Particles) {
  const { orb, r, cur, on, tell, charge, now } = v;
  const circle = (x: number, y: number, radius: number) => {
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
  };
  // Where the ring was a moment ago.
  ctx.strokeStyle = TEAL.a;
  for (const [back, alpha] of [[9, 0.34], [17, 0.18]] as const) {
    const p = orbTrail[orbTrail.length - 1 - back];
    if (!p) continue;
    ctx.globalAlpha = alpha;
    ctx.lineWidth = 0.7;
    circle(p.x, p.y, r);
    ctx.stroke();
  }
  // The dots your sight leaves behind it.
  ctx.fillStyle = "#d4fffb";
  sightTrail.forEach((p, i) => {
    if (i % 3) return;
    ctx.globalAlpha = (i / sightTrail.length) * 0.75;
    circle(p.x, p.y, 0.55);
    ctx.fill();
  });
  ctx.globalAlpha = 1;

  // The ring: lit while you are inside it, red when you are not, flickering gold just before the orb darts off.
  const flick = tell && Math.floor(now / 50) % 2 === 0;
  const edge = tell ? (flick ? "#fff4c4" : GOLD.a) : on ? "#8ff6f0" : "#ff8fa2";
  if (tell) sunglow(ctx, orb.x, orb.y, r * 1.9, GOLD.a, 0.85);
  else glow(ctx, orb.x, orb.y, r * 1.75, on ? TEAL.a : "#8f6bff", on ? 0.85 : 0.75);
  // Red that lets the teal through is grey, so the lens is a solid rose while you are outside it.
  ctx.globalAlpha = tell ? 0.55 : on ? 0.42 : 0.95;
  ctx.fillStyle = tell ? "#ffb52e" : on ? "#22cfcd" : "#c2387f";
  circle(orb.x, orb.y, r);
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.lineWidth = 2;
  ctx.strokeStyle = on ? TEAL.b : RED.b;
  circle(orb.x, orb.y + 0.45, r);
  ctx.stroke();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = edge;
  circle(orb.x, orb.y, r);
  ctx.stroke();
  ctx.lineWidth = 0.6;
  ctx.lineCap = "round";
  ctx.strokeStyle = "#ffffff";
  ctx.beginPath();
  ctx.arc(orb.x, orb.y, r + 0.25, -2.7, -1.5);
  ctx.stroke();
  ctx.save();
  ctx.translate(orb.x, orb.y);
  ctx.rotate(now / 900);
  ctx.setLineDash([1.1, 1.3]);
  ctx.lineWidth = 0.4;
  ctx.globalAlpha = 0.85;
  ctx.strokeStyle = edge;
  circle(0, 0, r * 0.84);
  ctx.stroke();
  ctx.restore();

  // The orb and the streak behind it.
  for (let i = 0; i < orbTrail.length; i += 2) {
    const p = orbTrail[i]!;
    const f = i / orbTrail.length;
    ctx.fillStyle = STREAK[Math.floor(f * STREAK.length)]!;
    circle(p.x, p.y, r * 0.38 * (0.1 + f * 0.9));
    ctx.fill();
  }

  // The tether: a live wire from your sight to the orb. It thickens as the multiplier grows.
  if (on) {
    const dx = orb.x - cur.x;
    const dy = orb.y - cur.y;
    const sway = Math.sin(now / 55) * 0.22;
    const wire = (color: string, width: number, alpha: number, bend: number) => {
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.beginPath();
      ctx.moveTo(cur.x, cur.y);
      ctx.quadraticCurveTo((cur.x + orb.x) / 2 - dy * bend, (cur.y + orb.y) / 2 + dx * bend, orb.x, orb.y);
      ctx.stroke();
    };
    ctx.lineCap = "round";
    wire(charge > 0.98 ? GOLD.a : "#5ff5ee", 1.5 + charge * 1.9, 0.55, sway);
    wire("#ffffff", 0.7 + charge * 0.5, 0.95, sway * 0.6);
    ctx.globalAlpha = 1;
  }
  const beat = tell ? 1 + 0.16 * Math.sin(now / 28) : 1;
  glow(ctx, orb.x, orb.y, r * 1.2 * beat, "#fffbe6", 0.6 + charge * 0.3);
  ball(ctx, orb.x, orb.y, r * 0.46 * beat, GOLD);

  fx.draw(ctx);

  // Your sight, with an edge so it shows on everything.
  const x = clampView(cur.x);
  const y = clampView(cur.y);
  const cross = () => {
    ctx.beginPath();
    ctx.arc(x, y, 2.5, 0, Math.PI * 2);
    for (const [ux, uy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
      ctx.moveTo(x + ux * 1.5, y + uy * 1.5);
      ctx.lineTo(x + ux * 4.4, y + uy * 4.4);
    }
    ctx.stroke();
  };
  ctx.lineCap = "round";
  ctx.strokeStyle = on ? TEAL.lo : RED.lo;
  ctx.lineWidth = 1.7;
  cross();
  ctx.strokeStyle = on ? "#ffffff" : "#ffd0d8";
  ctx.lineWidth = 0.75;
  cross();
  ctx.fillStyle = on ? "#ffffff" : RED.a;
  circle(x, y, 0.75);
  ctx.fill();
}

export function TetherGame({ seed, onFinish }: GameViewProps) {
  const course = useMemo(() => createCourse(seed), [seed]);
  const [score, setScore] = useState(0);
  const [mult, setMult] = useState(1);
  const [onSec, setOnSec] = useState(0);
  const [over, setOver] = useState(false);
  const [pct, setPct] = useState(0);
  const rootRef = useRef<HTMLDivElement>(null);
  const arenaRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const lockRef = useRef<HTMLSpanElement>(null);
  /** Cursor in arena units (may sit outside 0..100 with a mouse). */
  const cursor = useRef({ x: 50, y: 50 });
  const keys = useRef(new Set<string>());
  const drag = useRef<{ id: number; x: number; y: number } | null>(null);
  const onFinishRef = useRef(onFinish);
  onFinishRef.current = onFinish;

  // Input: a mouse follows absolutely, a finger drags the reticle (relative), keys steer it.
  useEffect(() => {
    const toArena = (cx: number, cy: number) => {
      const r = arenaRef.current?.getBoundingClientRect();
      if (!r || !r.width) return null;
      return { x: ((cx - r.left) / r.width) * 100, y: ((cy - r.top) / r.height) * 100 };
    };
    const onMove = (e: PointerEvent) => {
      if (e.pointerType === "touch") {
        const d = drag.current;
        const r = arenaRef.current?.getBoundingClientRect();
        if (!d || d.id !== e.pointerId || !r?.width) return;
        cursor.current = {
          x: clampView(cursor.current.x + ((e.clientX - d.x) / r.width) * 100),
          y: clampView(cursor.current.y + ((e.clientY - d.y) / r.height) * 100),
        };
        d.x = e.clientX;
        d.y = e.clientY;
        return;
      }
      const p = toArena(e.clientX, e.clientY);
      if (p) cursor.current = p;
    };
    const onUp = (e: PointerEvent) => {
      if (drag.current?.id === e.pointerId) drag.current = null;
    };
    const onKey = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      if (!KEY_DIR[key] || e.metaKey || e.ctrlKey || e.altKey) return;
      e.preventDefault();
      if (e.type === "keydown") keys.current.add(key);
      else keys.current.delete(key);
    };
    const onBlur = () => keys.current.clear();
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
    window.addEventListener("keydown", onKey);
    window.addEventListener("keyup", onKey);
    window.addEventListener("blur", onBlur);
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("keyup", onKey);
      window.removeEventListener("blur", onBlur);
    };
  }, []);

  // The clock: move the orb by elapsed time, score time on target (dt-based), drain the lock off it.
  useEffect(() => {
    scrollGameIntoView(rootRef.current);
    const canvas = canvasRef.current!;
    const ctx = canvas.getContext("2d")!;
    const stopFit = fitCanvas(canvas);
    const fx = new Particles();
    const orbTrail: { x: number; y: number }[] = [];
    const sightTrail: { x: number; y: number }[] = [];
    let trailAt = 0;
    const start = performance.now();
    let last = start;
    let lock = 0;
    let total = 0;
    let onMs = 0;
    let shownMult = 1;
    let shownScore = 0;
    let wasTell = false;
    let wasOn = true;
    let maxed = false;
    const buckets: { points: number; onMs: number }[] = [];
    let raf = 0;
    let done = false;
    const tick = () => {
      const now = performance.now();
      const el = Math.max(0, now - start);
      const dt = Math.min(100, Math.max(0, now - last));
      last = now;
      const ended = el >= DURATION_MS;
      const t = Math.min(el, DURATION_MS);

      // Keyboard steering.
      let kx = 0;
      let ky = 0;
      for (const key of keys.current) {
        kx += KEY_DIR[key]![0];
        ky += KEY_DIR[key]![1];
      }
      if (kx || ky) {
        const n = Math.hypot(kx, ky);
        cursor.current = {
          x: clampView(cursor.current.x + (kx / n) * KEY_SPEED * (dt / 1000)),
          y: clampView(cursor.current.y + (ky / n) * KEY_SPEED * (dt / 1000)),
        };
      }

      const orb = orbAt(course, t);
      const r = radiusAt(t);
      const c = cursor.current;
      const on = Math.hypot(c.x - orb.x, c.y - orb.y) <= r;
      const tell = tellAt(course, t);
      if (!ended && dt > 0) {
        const bi = Math.min(Math.floor(t / BUCKET_MS), Math.ceil(DURATION_MS / BUCKET_MS) - 1);
        const b = (buckets[bi] ??= { points: 0, onMs: 0 });
        if (on) {
          const g = gain(dt, lock);
          total += g;
          b.points += g;
          b.onMs += dt;
          onMs += dt;
          lock += dt;
        } else lock = drain(lock, dt);
      }
      const m = multOf(lock);

      const sight = { x: clampView(c.x), y: clampView(c.y) };
      // The trails keep a point every 16 ms, whatever the screen's own speed is.
      for (trailAt = Math.max(trailAt, now - 200); trailAt <= now; trailAt += 16) {
        orbTrail.push(orb);
        sightTrail.push(sight);
      }
      while (orbTrail.length > 22) orbTrail.shift();
      while (sightTrail.length > 34) sightTrail.shift();
      if (on && !ended && Math.random() < dt / 90) fx.burst(orb.x, orb.y, 2, [GOLD.a, "#ffffff"], { speed: 22, size: 0.6, decay: 2.2 });
      fx.update(dt / 1000);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.setTransform(canvas.width / 100, 0, 0, canvas.height / 100, 0, 0);
      paint(ctx, { orb, r, cur: c, on, tell, charge: (m - 1) / (MAX_MULT - 1), now }, orbTrail, sightTrail, fx);
      if (lockRef.current) lockRef.current.style.transform = `scaleX(${((m - 1) / (MAX_MULT - 1)).toFixed(3)})`;
      const arena = arenaRef.current;
      if (arena) {
        const ds = arena.dataset;
        ds.orbX = orb.x.toFixed(2);
        ds.orbY = orb.y.toFixed(2);
        ds.radius = r.toFixed(2);
        ds.cursorX = c.x.toFixed(2);
        ds.cursorY = c.y.toFixed(2);
        const onS = on ? "1" : "0";
        if (ds.on !== onS) ds.on = onS;
        const tellS = tell ? "1" : "0";
        if (ds.tell !== tellS) ds.tell = tellS;
      }
      if (tell && !wasTell) sfx.blip(0.9);
      wasTell = tell;
      if (!on && wasOn && el > 1000 && !ended && lock > 600) {
        sfx.tap();
        fx.burst(sight.x, sight.y, 12, [RED.a, "#ffffff"], { speed: 34, size: 0.8, shape: 1, decay: 2 });
      }
      wasOn = on;
      if (m >= MAX_MULT && !maxed) {
        maxed = true;
        sfx.sparkle();
        fx.ring(orb.x, orb.y, 26, GOLD.a, 58, 1.1);
        fx.burst(orb.x, orb.y, 22, [GOLD.a, "#ffffff"], { speed: 48, size: 1.1, shape: 1 });
      }
      if (m < MAX_MULT - 0.5) maxed = false;

      const rm = Math.round(m * 10) / 10;
      if (rm !== shownMult) {
        shownMult = rm;
        setMult(rm);
      }
      const rs = Math.round(total);
      if (rs !== shownScore) {
        shownScore = rs;
        setScore(rs);
        setOnSec(Math.floor(onMs / 1000));
      }

      if (ended) {
        if (done) return;
        done = true;
        setOver(true);
        setPct(Math.round((onMs / DURATION_MS) * 100));
        sfx.timeUp();
        const rounds = toRounds(buckets);
        const score = rounds.reduce((sum, x) => sum + x.points, 0);
        window.setTimeout(() => onFinishRef.current({ score, rounds: rounds.map(({ points, quality }) => ({ points, quality })), durationMs: DURATION_MS }), 1500);
        return;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      stopFit();
    };
  }, [course]);

  return (
    <div className={s.game} ref={rootRef} data-testid="tether">
      <GameHud
        round={onSec}
        label="Locked (s)"
        prompt={
          <span className={s.mult} data-max={mult >= MAX_MULT || undefined}>
            ×{mult.toFixed(1)}
            <span className={s.lockBar} aria-hidden>
              <span ref={lockRef} className={s.lockFill} />
            </span>
          </span>
        }
        score={score}
        timer={over ? null : { key: "tether", ms: DURATION_MS, tone: "accent" }}
      />
      <div className={a.room}>
        {/* A finger may pull anywhere in the cabin; the sight stays on the screen. */}
        <div
          className={`${k.stage} ${a.field} ${a.world} ${s.hull}`}
          data-over={over || undefined}
          onPointerDown={(e) => {
            if (over) return;
            if (e.pointerType === "touch") {
              e.preventDefault();
              drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY };
            }
          }}
        >
          <div className={`${a.inner} ${s.arena}`} ref={arenaRef} data-testid="tether-arena" data-over={over || undefined} data-on="1" data-tell="0">
            <Cabin />
            <canvas ref={canvasRef} className={a.canvas} aria-hidden />
            <span className={s.off} aria-hidden />
            {over && (
              <div className={s.banner}>
                Time!
                <small>{pct}% of the time locked on</small>
              </div>
            )}
          </div>
          {/* After the screen, whose plates run on under them. */}
          <Wall side="west" />
          <Wall side="east" />
        </div>
      </div>
      <p className={k.hint}>
        <span className={s.mouseHint}>Follow the orb with your mouse, or steer with the arrow keys.</span>
        <span className={s.touchHint}>Drag anywhere in the box: the sight follows your finger.</span>
      </p>
    </div>
  );
}
