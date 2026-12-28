"use client";

import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { freshYear } from "@/components/play/new-year";

const NewYearMoment = dynamic(() => import("./NewYearMoment").then((m) => m.NewYearMoment), { ssr: false });

const KEY = "daygem:new-year";
const DAY = 86_400_000;

/**
 * "Happy New Year" over Home, once: at the stroke of midnight if Home is open, or else the first time it is
 * opened before four in the morning (new-year.ts). The moment itself is only fetched when it is time.
 */
export function NewYear() {
  const home = usePathname() === "/";
  const [year, setYear] = useState<number | null>(null);
  useEffect(() => {
    if (!home || year) return;
    let id = 0;
    const look = () => {
      window.clearTimeout(id);
      if (document.hidden) return; // seen when they come back
      const now = new Date();
      const fresh = freshYear(now);
      if (!fresh) {
        const left = new Date(now.getFullYear() + 1, 0, 1).getTime() - now.getTime();
        if (left < DAY) id = window.setTimeout(look, left + 20);
        return;
      }
      try {
        if (window.localStorage.getItem(KEY) === String(fresh)) return;
        // An open dialog is never covered.
        if (document.querySelector('[aria-modal="true"]')) {
          id = window.setTimeout(look, 1500);
          return;
        }
        window.localStorage.setItem(KEY, String(fresh));
      } catch {
        return; // private mode: it would come back every time
      }
      setYear(fresh);
    };
    look();
    document.addEventListener("visibilitychange", look);
    return () => {
      window.clearTimeout(id);
      document.removeEventListener("visibilitychange", look);
    };
  }, [home, year]);
  return home && year ? <NewYearMoment year={year} onGone={() => setYear(null)} /> : null;
}
