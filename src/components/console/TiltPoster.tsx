"use client";

import { useEffect, useRef } from "react";
import { useCoversMove } from "@/platform/motion";
import { glowSrc, Poster } from "./Poster";
import s from "./TiltPoster.module.css";

/**
 * The cover on a game's start screen, as a card with depth: it leans towards the pointer on a computer
 * and with the phone as you tilt it. The art slides a little inside its frame, a band of foil light
 * crosses the glass, and the glow behind moves the other way, so the picture seems to float in front of
 * its background. Only two CSS variables change per frame; with covers set to stand still (motion.ts) it does.
 */
export function TiltPoster({ id }: { id: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const moves = useCoversMove();
  useEffect(() => {
    const el = ref.current;
    if (!el || !moves) return;
    let tx = 0;
    let ty = 0;
    let x = 0;
    let y = 0;
    let frame = 0;
    const step = () => {
      x += (tx - x) * 0.12;
      y += (ty - y) * 0.12;
      el.style.setProperty("--tx", x.toFixed(3));
      el.style.setProperty("--ty", y.toFixed(3));
      frame = Math.abs(tx - x) + Math.abs(ty - y) > 0.002 ? requestAnimationFrame(step) : 0;
    };
    const aim = (nx: number, ny: number) => {
      tx = Math.max(-1, Math.min(1, nx));
      ty = Math.max(-1, Math.min(1, ny));
      el.dataset.live = "";
      if (!frame) frame = requestAnimationFrame(step);
    };
    // A computer: where the pointer is on the screen, from the card's middle.
    const onMove = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      const r = el.getBoundingClientRect();
      aim((e.clientX - (r.left + r.width / 2)) / (window.innerWidth / 2), (e.clientY - (r.top + r.height / 2)) / (window.innerHeight / 2));
    };
    // A phone: how it is held, from the angle it had when the page opened.
    let base: { b: number; g: number } | null = null;
    const onTilt = (e: DeviceOrientationEvent) => {
      if (e.beta === null || e.gamma === null) return;
      base ??= { b: e.beta, g: e.gamma };
      aim((e.gamma - base.g) / 24, (e.beta - base.b) / 24);
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("deviceorientation", onTilt, { passive: true });
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("deviceorientation", onTilt);
      if (frame) cancelAnimationFrame(frame);
      el.style.removeProperty("--tx");
      el.style.removeProperty("--ty");
      delete el.dataset.live;
    };
  }, [moves]);
  return (
    <div className={s.scene} ref={ref} aria-hidden>
      <span className={s.halo} style={{ backgroundImage: `url(${glowSrc(id)})` }} />
      <div className={s.card}>
        <div className={s.art}>
          <Poster id={id} fill eager large />
        </div>
        <span className={s.foil} />
        <span className={s.glare} />
      </div>
    </div>
  );
}
