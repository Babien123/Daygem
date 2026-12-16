"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { unlockAudio } from "@/games/kit/audio";
import { sfx } from "@/platform/sfx";
import s from "./FxLayer.module.css";

const PRESSABLE = "button, a[href], [role=button], [role=tab], [data-cell], label, summary, select";

/**
 * Site-wide touch feedback: every press of something pressable gets a soft tick and a short
 * ring of light where the finger landed. Games add their own sounds on top for outcomes.
 * Inside a data-nofx area only the tick is skipped. Canvases (arcade games) draw their own effects.
 */
export function FxLayer() {
  const layer = useRef<HTMLDivElement>(null);
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onDown = (e: PointerEvent) => {
      void unlockAudio();
      const t = e.target as Element | null;
      if (!t || !(t instanceof Element) || t.closest("canvas")) return;
      const el = t.closest(PRESSABLE) as HTMLElement | null;
      if (!el || (el as HTMLButtonElement).disabled || el.getAttribute("aria-disabled") === "true") return;
      // data-nofx areas (music games) keep the light but skip the tick, so it never clashes with the beat.
      if (!el.closest("[data-nofx]")) sfx.tap();
      if (reduce.matches || !layer.current) return;
      const tint = getComputedStyle(el).getPropertyValue("--tint").trim() || "";
      const r = document.createElement("span");
      r.className = s.ring!;
      r.style.left = `${e.clientX}px`;
      r.style.top = `${e.clientY}px`;
      if (tint) r.style.setProperty("--ring", tint);
      layer.current.appendChild(r);
      window.setTimeout(() => r.remove(), 600);
    };
    const onKey = () => void unlockAudio();
    // Sliders tick as they move, higher toward the right end, at most every 45 ms.
    let lastSlide = 0;
    const onInput = (e: Event) => {
      const el = e.target as HTMLInputElement | null;
      if (!el || el.type !== "range" || el.closest("[data-nofx]")) return;
      const now = performance.now();
      if (now - lastSlide < 45) return;
      lastSlide = now;
      const min = Number(el.min || 0);
      const max = Number(el.max || 100);
      sfx.slide(max > min ? (Number(el.value) - min) / (max - min) : 0.5);
    };
    document.addEventListener("input", onInput, { capture: true, passive: true });
    document.addEventListener("pointerdown", onDown, { capture: true, passive: true });
    document.addEventListener("keydown", onKey, { capture: true });
    return () => {
      document.removeEventListener("pointerdown", onDown, { capture: true });
      document.removeEventListener("keydown", onKey, { capture: true });
      document.removeEventListener("input", onInput, { capture: true });
    };
  }, []);
  // Portalled to <body> so a blurred sticky header can't become its containing block.
  return mounted ? createPortal(<div ref={layer} className={s.layer} aria-hidden />, document.body) : null;
}
