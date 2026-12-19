"use client";

import { useEffect, useRef, useState } from "react";
import { buzz, sfx } from "@/platform/sfx";
import s from "./PbFlash.module.css";

/**
 * Mid-game "New best!" moment: the first time the running score passes this device's
 * previous best for the game, a gold pill drops in over the game with a sparkle, then fades.
 * Nothing shows on a first play (no best yet) or when the best is 0.
 */
export function PbFlash({ best, live }: { best: number | null; live: number }) {
  const fired = useRef(false);
  const [show, setShow] = useState(false);
  useEffect(() => {
    if (fired.current || best === null || best <= 0 || live <= best) return;
    fired.current = true;
    setShow(true);
    sfx.sparkle();
    buzz([30, 50, 30, 50, 80]);
    const id = window.setTimeout(() => setShow(false), 2200);
    return () => window.clearTimeout(id);
  }, [best, live]);
  if (!show) return null;
  return (
    <>
      <span className={s.glow} aria-hidden />
      <div className={s.wrap} role="status" data-testid="pb-flash">
        <span className={s.pill}>
          <svg
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="currentColor"
            aria-hidden
          >
            <path d="M12 2.5l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4l-5.9 3.1 1.2-6.5L2.5 9.4l6.6-.9z" />
          </svg>
          New best!
          <span className={s.sub}>past {best!.toLocaleString("en-US")}</span>
        </span>
      </div>
    </>
  );
}
