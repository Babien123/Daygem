"use client";

import { useEffect, useState } from "react";
import { msUntilTomorrow } from "@/platform/daily";

function fmt(ms: number) {
  const t = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(t / 3600);
  const m = Math.floor((t % 3600) / 60);
  const sec = t % 60;
  return [h, m, sec].map((n) => String(n).padStart(2, "0")).join(":");
}

/** Time until the next Daily Set (local midnight). */
export function Countdown() {
  const [ms, setMs] = useState<number | null>(null);
  useEffect(() => {
    const tick = () => setMs(msUntilTomorrow(new Date()));
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, []);
  return (
    <span className="num" suppressHydrationWarning>
      {ms === null ? "--:--:--" : fmt(ms)}
    </span>
  );
}
