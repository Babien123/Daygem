"use client";

import { useEffect, useRef, useState } from "react";
import type { Gem } from "@/platform/gem-list";
import type { Forge } from "./engine";
import { GemImage } from "./GemImage";
import s from "./GemForge.module.css";

/**
 * The 3D Daygem, live: spins in the air, and the newest shard spirals in and locks into place.
 * With the third shard the gem fuses (flash, ring, sparkles). three.js is loaded only here, on demand.
 * Falls back to the still image without WebGL or with reduced motion.
 */
export function GemForge({
  gem,
  shards,
  animateLast = true,
  size = 300,
  background = "#0c0b11",
  onForged,
  onLock,
  label,
  delayMs = 0,
  paused = false,
}: {
  gem: Gem;
  shards: number;
  animateLast?: boolean;
  size?: number;
  background?: string;
  onForged?: () => void;
  onLock?: (index: number) => void;
  label: string;
  /** Wait this long before starting the 3D (the still image shows meanwhile). */
  delayMs?: number;
  /** Pause drawing, e.g. while a dialog is open over it. */
  paused?: boolean;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [mode, setMode] = useState<"loading" | "live" | "still">("loading");
  const forgeRef = useRef<Forge | null>(null);
  const pausedRef = useRef(paused);
  pausedRef.current = paused;
  useEffect(() => forgeRef.current?.setPaused(paused), [paused]);
  const cbs = useRef({ onForged, onLock });
  cbs.current = { onForged, onLock };

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (reduce) {
      setMode("still");
      if (shards === 3 && animateLast) cbs.current.onForged?.();
      return;
    }
    let forge: Forge | null = null;
    let ro: ResizeObserver | null = null;
    let cancelled = false;
    // Start after the score has counted up: the score gets its moment, then the gem, and a slow
    // device isn't rendering 3D while the numbers run.
    const ready = new Promise((r) => window.setTimeout(r, delayMs));
    Promise.all([import("./engine"), ready])
      .then(([{ createForge }]) => {
        if (cancelled) return;
        forge = createForge({
          canvas,
          gem: gem.id,
          shards,
          animateLast,
          bloom: true,
          zoom: 1.25,
          pixelRatio: Math.min(window.devicePixelRatio || 1, window.innerWidth < 700 ? 1.5 : 2),
          background,
          onForged: () => cbs.current.onForged?.(),
          onLock: (i) => cbs.current.onLock?.(i),
          onSlow: () => {
            forge?.dispose();
            forge = null;
            setMode("still");
            if (shards === 3 && animateLast) cbs.current.onForged?.();
          },
        });
        forgeRef.current = forge;
        forge.setPaused(pausedRef.current);
        ro = new ResizeObserver(() => forge?.resize());
        ro.observe(canvas);
        setMode("live");
      })
      .catch(() => {
        if (cancelled) return;
        setMode("still");
        if (shards === 3 && animateLast) cbs.current.onForged?.();
      });
    return () => {
      cancelled = true;
      ro?.disconnect();
      forge?.dispose();
      forgeRef.current = null;
    };
  }, [gem.id, shards, animateLast, background, delayMs]);

  return (
    <div className={s.stage} style={{ width: size, maxWidth: "100%" }} role="img" aria-label={label} data-testid="gem-forge" data-mode={mode}>
      <canvas ref={ref} className={s.canvas} data-on={mode === "live" || undefined} aria-hidden />
      {mode !== "live" && (
        <div className={s.still}>
          <GemImage gem={gem} shards={mode === "loading" && animateLast ? Math.max(0, shards - 1) : shards} size={Math.round(size * 0.78)} />
        </div>
      )}
    </div>
  );
}
