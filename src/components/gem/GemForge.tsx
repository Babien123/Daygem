"use client";

import { type PointerEvent as ReactPointerEvent, useEffect, useRef, useState } from "react";
import type { Gem } from "@/platform/gem-list";
import { GEMS } from "@/platform/gem-list";
import { buzz, sfx } from "@/platform/sfx";
import type { Forge, ForgePhase } from "./engine";
import { GemImage } from "./GemImage";
import s from "./GemForge.module.css";

/** Set localStorage "daygem:gem-software" to "1" to allow software rendering (recordings, tests). */
const softwareOk = () => {
  try {
    return window.localStorage.getItem("daygem:gem-software") === "1";
  } catch {
    return false;
  }
};

/** Devices that asked to save data or are nearly out of battery get the still image instead of 3D. */
async function shouldSpare(): Promise<boolean> {
  const nav = navigator as Navigator & { connection?: { saveData?: boolean }; getBattery?: () => Promise<{ level: number; charging: boolean }> };
  if (nav.connection?.saveData) return true;
  try {
    const b = await Promise.race([nav.getBattery?.(), new Promise<undefined>((r) => window.setTimeout(() => r(undefined), 150))]);
    return !!b && !b.charging && b.level <= 0.15;
  } catch {
    return false;
  }
}

/**
 * The 3D Daygem, live. It turns slowly, and plays one of two moments with the newest shard:
 *   "shard"  the shard condenses out of light, flies in on an arc and locks into place
 *   "fuse"   the third arrives, all three drift apart, charge and close into one stone
 * three.js is loaded only when this scrolls into view. Without WebGL, with reduced motion, on data
 * saver or a nearly empty battery it shows the still image instead, with a short slide and a glint.
 */
export function GemForge({
  gem,
  shards,
  animate = null,
  hold = 0,
  skip = false,
  size,
  background = "#0c0b11",
  lit = false,
  onForged,
  onLock,
  onDone,
  label,
  delayMs = 0,
  paused = false,
  zoom = 0.94,
  grab = false,
}: {
  gem: Gem;
  shards: number;
  /** Which moment to play with the newest shard, if any. */
  animate?: "shard" | "fuse" | null;
  /** Draw this many of `shards` as not yet arrived (their moment plays somewhere else). */
  hold?: number;
  /** Jump the moment to its end state, silently. */
  skip?: boolean;
  /** Width in px. Left out, it fills its parent. */
  size?: number;
  background?: string;
  /** The bright stone, on whatever is behind it instead of `background`. For whole stones. */
  lit?: boolean;
  onForged?: () => void;
  onLock?: () => void;
  /** The moment has finished (or was skipped, or there was none to play). */
  onDone?: () => void;
  label: string;
  /** Wait this long before starting the 3D (the still image shows meanwhile). */
  delayMs?: number;
  /** Pause drawing, e.g. while a dialog is open over it. */
  paused?: boolean;
  zoom?: number;
  /** Let a finger or the mouse turn the gem; it coasts and settles back into its slow turn. */
  grab?: boolean;
}) {
  const wrap = useRef<HTMLDivElement>(null);
  const ref = useRef<HTMLCanvasElement>(null);
  const [mode, setMode] = useState<"loading" | "live" | "still">("loading");
  /** Still fallback: the new shard has slid in. */
  const [arrived, setArrived] = useState(false);
  const forgeRef = useRef<Forge | null>(null);
  const pausedRef = useRef(paused);
  pausedRef.current = paused;
  useEffect(() => forgeRef.current?.setPaused(paused), [paused]);
  const cbs = useRef({ onForged, onLock, onDone });
  cbs.current = { onForged, onLock, onDone };
  const skipRef = useRef(skip);
  skipRef.current = skip;
  useEffect(() => {
    if (skip) forgeRef.current?.skip();
  }, [skip]);

  const drawn = Math.max(0, shards - hold);
  const play = hold > 0 ? null : animate;

  useEffect(() => {
    const canvas = ref.current;
    const host = wrap.current;
    if (!canvas || !host) return;
    let forge: Forge | null = null;
    let ro: ResizeObserver | null = null;
    let io: IntersectionObserver | null = null;
    let cancelled = false;
    const timers: number[] = [];
    const key = GEMS.findIndex((g) => g.id === gem.id);

    /** No 3D: the still image, with the new shard sliding in and one glint across the stone. */
    const still = () => {
      if (cancelled) return;
      forge?.dispose();
      forge = null;
      forgeRef.current = null;
      setMode("still");
      const end = () => {
        setArrived(true);
        if (play) cbs.current.onLock?.();
        if (play === "fuse") cbs.current.onForged?.();
        cbs.current.onDone?.();
      };
      if (!play || skipRef.current) end();
      else timers.push(window.setTimeout(end, 350));
    };

    const onPhase = (ph: ForgePhase) => {
      if (ph === "born") sfx.gemBorn();
      else if (ph === "lock" && play === "shard") {
        sfx.gemLock(key);
        buzz(15);
      } else if (ph === "charge") sfx.gemCharge(key);
      else if (ph === "fuse") {
        sfx.gemFuse(key);
        buzz([20, 40, 30]);
      } else if (ph === "done") cbs.current.onDone?.();
    };

    const startLive = async () => {
      if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches || (await shouldSpare())) return still();
      // The 3D starts after `delayMs`, so the place and the score get their moment first and a slow
      // device isn't drawing a gem while the numbers run.
      const ready = new Promise((r) => timers.push(window.setTimeout(r, delayMs)));
      try {
        const [{ createForge }] = await Promise.all([import("./engine"), ready]);
        if (cancelled) return;
        const soft = softwareOk();
        forge = createForge({
          canvas,
          gem: gem.id,
          shards: drawn,
          animate: play,
          bloom: true,
          zoom,
          allowSoftware: soft,
          pixelRatio: Math.min(window.devicePixelRatio || 1, 2),
          background,
          lit,
          onForged: () => cbs.current.onForged?.(),
          onLock: () => cbs.current.onLock?.(),
          onPhase,
          onSlow: soft ? undefined : still,
        });
        forgeRef.current = forge;
        forge.setPaused(pausedRef.current);
        if (skipRef.current) forge.skip();
        if (!play) cbs.current.onDone?.();
        ro = new ResizeObserver(() => forge?.resize());
        ro.observe(canvas);
        setMode("live");
      } catch {
        still();
      }
    };

    // Nothing is downloaded or drawn until the gem is actually on screen.
    if ("IntersectionObserver" in window) {
      io = new IntersectionObserver(
        (entries) => {
          if (entries.some((e) => e.isIntersecting)) {
            io?.disconnect();
            io = null;
            void startLive();
          }
        },
        { rootMargin: "120px" },
      );
      io.observe(host);
    } else void startLive();

    return () => {
      cancelled = true;
      timers.forEach((t) => window.clearTimeout(t));
      io?.disconnect();
      ro?.disconnect();
      forge?.dispose();
      forgeRef.current = null;
    };
  }, [gem.id, drawn, play, background, lit, delayMs, zoom]);

  // Turning it by hand: a full swipe across the stage is about one turn.
  const drag = useRef<{ x: number; t: number; v: number } | null>(null);
  const onDown = (e: ReactPointerEvent) => {
    if (!grab || !forgeRef.current) return;
    drag.current = { x: e.clientX, t: performance.now(), v: 0 };
    (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
  };
  const onMove = (e: ReactPointerEvent) => {
    const d = drag.current;
    if (!d) return;
    const w = wrap.current?.clientWidth || 300;
    const now = performance.now();
    const rad = ((e.clientX - d.x) / w) * Math.PI * 1.6;
    const dt = Math.max(1, now - d.t) / 1000;
    d.v = d.v * 0.5 + (rad / dt) * 0.5;
    d.x = e.clientX;
    d.t = now;
    forgeRef.current?.turn(rad, 0);
  };
  const onUp = () => {
    const d = drag.current;
    drag.current = null;
    if (d && performance.now() - d.t < 120) forgeRef.current?.turn(0, d.v);
  };

  // Before the moment has played, the still shows the gem without its newest shard.
  const stillShards = play && !arrived ? Math.max(0, drawn - 1) : drawn;
  return (
    <div ref={wrap} className={s.stage} style={size ? { width: size, maxWidth: "100%" } : undefined} role="img" aria-label={label} data-testid="gem-forge" data-mode={mode} data-moment={play ?? undefined} data-grab={grab || undefined} onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}>
      <canvas ref={ref} className={s.canvas} data-on={mode === "live" || undefined} aria-hidden />
      {mode !== "live" && (
        <div className={s.still} data-arrived={(mode === "still" && arrived && !!play) || undefined} key={stillShards}>
          <GemImage gem={gem} shards={stillShards} size={320} className={s.stillImg} rendered={!lit} />
        </div>
      )}
    </div>
  );
}
