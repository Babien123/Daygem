"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { GameHud, scrollGameIntoView } from "@/games/kit/GameHud";
import { sfx } from "@/platform/sfx";
import type { GameViewProps } from "@/platform/types";
import { BUCKET_MS, createCourse, drain, DURATION_MS, gain, MAX_MULT, multOf, orbAt, radiusAt, tellAt, toRounds } from "./logic";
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

export function TetherGame({ seed, onFinish }: GameViewProps) {
  const course = useMemo(() => createCourse(seed), [seed]);
  const [score, setScore] = useState(0);
  const [mult, setMult] = useState(1);
  const [onSec, setOnSec] = useState(0);
  const [over, setOver] = useState(false);
  const [pct, setPct] = useState(0);
  const rootRef = useRef<HTMLDivElement>(null);
  const arenaRef = useRef<HTMLDivElement>(null);
  const orbRef = useRef<HTMLSpanElement>(null);
  const ringRef = useRef<HTMLSpanElement>(null);
  const reticleRef = useRef<HTMLSpanElement>(null);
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
      const k = e.key.toLowerCase();
      if (!KEY_DIR[k] || e.metaKey || e.ctrlKey || e.altKey) return;
      e.preventDefault();
      if (e.type === "keydown") keys.current.add(k);
      else keys.current.delete(k);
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
      for (const k of keys.current) {
        kx += KEY_DIR[k]![0];
        ky += KEY_DIR[k]![1];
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

      // Draw straight into the DOM: no React render per frame.
      const orbEl = orbRef.current;
      if (orbEl) {
        orbEl.style.left = `${orb.x}%`;
        orbEl.style.top = `${orb.y}%`;
      }
      const ringEl = ringRef.current;
      if (ringEl) {
        ringEl.style.left = `${orb.x}%`;
        ringEl.style.top = `${orb.y}%`;
        ringEl.style.width = `${r * 2}%`;
      }
      const ret = reticleRef.current;
      if (ret) {
        ret.style.left = `${clampView(c.x)}%`;
        ret.style.top = `${clampView(c.y)}%`;
      }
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
      if (!on && wasOn && el > 1000 && !ended && lock > 600) sfx.tap();
      wasOn = on;
      if (m >= MAX_MULT && !maxed) {
        maxed = true;
        sfx.sparkle();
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
        const score = rounds.reduce((a, x) => a + x.points, 0);
        window.setTimeout(() => onFinishRef.current({ score, rounds: rounds.map(({ points, quality }) => ({ points, quality })), durationMs: DURATION_MS }), 1500);
        return;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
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
      <div
        className={s.arena}
        ref={arenaRef}
        data-testid="tether-arena"
        data-over={over || undefined}
        data-on="1"
        data-tell="0"
        onPointerDown={(e) => {
          if (over) return;
          if (e.pointerType === "touch") {
            e.preventDefault();
            drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY };
          }
        }}
      >
        <span className={s.grid} aria-hidden />
        <span ref={ringRef} className={s.ring} aria-hidden />
        <span ref={orbRef} className={s.orb} aria-hidden />
        <span ref={reticleRef} className={s.reticle} aria-hidden />
        {over && (
          <div className={s.banner}>
            Time!
            <small>{pct}% of the time locked on</small>
          </div>
        )}
      </div>
      <p className={s.hint}>
        <span className={s.mouseHint}>Follow the orb with your mouse, or steer with the arrow keys.</span>
        <span className={s.touchHint}>Drag anywhere in the box: the dot follows your finger.</span>
      </p>
    </div>
  );
}
