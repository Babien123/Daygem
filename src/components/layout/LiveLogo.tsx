"use client";

import { useEffect, useRef, useState } from "react";
import { useDaily } from "@/platform/useDaily";
import { type LogoState, Wordmark } from "./Logo";
import s from "./Logo.module.css";

const INTRO_KEY = "daygem:logo-intro";

/**
 * The site logo with its moments: the lozenge's facets fly together once per visit, and again with a
 * flash when today's set is completed. While the set is done, the lozenge keeps a soft glow.
 */
export function Logo({ height = 22 }: { height?: number }) {
  const daily = useDaily();
  const done = !!daily && daily.playableCount > 0 && daily.completed === daily.playableCount;
  const [state, setState] = useState<LogoState>("idle");
  const prevDone = useRef<boolean | null>(null);

  // Once per browser session: the facets assemble.
  useEffect(() => {
    try {
      if (sessionStorage.getItem(INTRO_KEY)) return;
      sessionStorage.setItem(INTRO_KEY, "1");
    } catch {
      return;
    }
    setState("intro");
  }, []);

  // The moment the last daily is finished (not on load when it was already done).
  useEffect(() => {
    if (!daily) return;
    if (prevDone.current === false && done) setState("forge");
    prevDone.current = done;
  }, [daily, done]);

  return (
    <span className={`brand-logo ${s.logo}`} onAnimationEnd={(e) => e.animationName.includes("settle") && setState("idle")}>
      <Wordmark height={height} state={state} done={done} />
    </span>
  );
}
