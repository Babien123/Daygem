"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { newYearSalvo } from "@/components/play/fireworks";
import { Button } from "@/components/ui/Button";
import { useFocusTrap } from "@/components/ui/useFocusTrap";
import s from "./NewYearMoment.module.css";

/** The whole screen: a night in violet, the new year in gold and a big salvo. A tap, Escape or the button closes it. */
export function NewYearMoment({ year, onGone }: { year: number; onGone: () => void }) {
  const root = useRef<HTMLDivElement>(null);
  const sky = useRef<HTMLDivElement>(null);
  const [leaving, setLeaving] = useState(false);
  useFocusTrap(root);
  const leave = useCallback(() => setLeaving(true), []);
  useEffect(() => {
    if (!leaving) return;
    const id = window.setTimeout(onGone, 300);
    return () => window.clearTimeout(id);
  }, [leaving, onGone]);
  useEffect(() => {
    root.current?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && leave();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [leave]);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    return newYearSalvo(sky.current!);
  }, []);
  return createPortal(
    <div ref={root} className={s.night} data-leaving={leaving || undefined} role="dialog" aria-modal="true" aria-label={`Happy New Year ${year}`} tabIndex={-1} onClick={leave} data-testid="new-year">
      <div ref={sky} className={s.sky} aria-hidden />
      <div className={s.inner}>
        <p className={s.wish}>Happy New Year</p>
        <p className={`${s.year} num`}>{year}</p>
        <div className={s.go}>
          <Button variant="primary" size="lg" onClick={leave}>
            Continue
          </Button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
