"use client";

import { type ReactNode, useEffect, useRef } from "react";

/**
 * Marks its element with data-in while it is on screen, so motion (the entrance, the sweep of light)
 * runs only for covers you can see. One observer is shared by every cover on the page, and the
 * attribute is set straight on the element: no re-render per cover.
 */
let io: IntersectionObserver | null = null;
const observer = () =>
  (io ??= new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (e.isIntersecting) (e.target as HTMLElement).dataset.in = "";
        else delete (e.target as HTMLElement).dataset.in;
      }
    },
    { rootMargin: "0px 0px -6% 0px", threshold: 0.2 },
  ));

export function InView({ className, children }: { className?: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const o = observer();
    o.observe(el);
    return () => o.unobserve(el);
  }, []);
  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
}
