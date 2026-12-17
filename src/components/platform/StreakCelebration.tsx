"use client";

import { useEffect, useRef, useState } from "react";
import { useFocusTrap } from "@/components/ui/useFocusTrap";
import { StreakFlame } from "@/components/ui/StreakFlame";
import { sfx } from "@/platform/sfx";
import s from "./StreakCelebration.module.css";

const LINES: Record<number, string> = {
  3: "Three days in a row. A habit is starting.",
  7: "A full week. Your flame turns gold.",
  14: "Two weeks without a break.",
  30: "A whole month. The flame burns white-hot now.",
  50: "Fifty days. That's dedication.",
  100: "One hundred days. Welcome to the violet flame.",
  200: "Two hundred days. Legendary.",
  365: "A full year of daily challenges.",
};

/** Full-screen moment for a streak milestone, shown once on the results screen. */
export function StreakCelebration({ days, onClose }: { days: number; onClose: () => void }) {
  const [leaving, setLeaving] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  useFocusTrap(root);
  useEffect(() => {
    const a = window.setTimeout(() => sfx.levelUp(), 250);
    const b = window.setTimeout(() => sfx.sparkle(), 450);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    window.addEventListener("keydown", onKey);
    return () => {
      window.clearTimeout(a);
      window.clearTimeout(b);
      window.removeEventListener("keydown", onKey);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const close = () => {
    setLeaving(true);
    window.setTimeout(onClose, 220);
  };
  return (
    <div ref={root} className={s.backdrop} data-leaving={leaving || undefined} onClick={close} data-testid="streak-celebration" role="dialog" aria-modal="true" aria-label={`${days}-day streak`}>
      <div className={s.confetti} aria-hidden>
        {Array.from({ length: 28 }, (_, i) => (
          <i key={i} style={{ ["--x" as string]: `${(i * 37) % 100}%`, ["--d" as string]: `${(i % 7) * 90}ms`, ["--r" as string]: `${(i * 53) % 360}deg`, ["--c" as string]: ["#ffb340", "#ff7a2f", "#b58cff", "#7fc4a6", "#fff1c7"][i % 5] }} />
        ))}
      </div>
      <div className={s.card} onClick={(e) => e.stopPropagation()}>
        <div className={s.flame}>
          <StreakFlame streak={days} size={96} />
        </div>
        <div className={`${s.n} num`}>{days}</div>
        <div className={s.label}>day streak</div>
        <p className={s.line}>{LINES[days] ?? "Another milestone."}</p>
        <button type="button" className={s.btn} onClick={close} autoFocus>
          Keep it going
        </button>
      </div>
    </div>
  );
}
