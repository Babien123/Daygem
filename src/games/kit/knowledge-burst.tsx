import type { CSSProperties } from "react";
import s from "./knowledge-burst.module.css";

/**
 * A short spark burst for a right answer (knowledge games). Drop it inside a `position: relative`
 * element; give it a new `key` to replay. Pure CSS, ignores pointer events, hidden for reduced motion.
 */
export function KnowledgeBurst({ color = "#c7b66a", sparks = 12 }: { color?: string; sparks?: number }) {
  return (
    <span className={s.burst} aria-hidden style={{ "--burst": color } as CSSProperties}>
      <span className={s.ring} />
      {Array.from({ length: sparks }, (_, i) => (
        <span key={i} className={s.spark} style={{ "--a": `${(360 / sparks) * i + (i % 2) * 9}deg`, "--d": `${i % 3 === 0 ? 64 : i % 3 === 1 ? 48 : 56}px` } as CSSProperties} />
      ))}
    </span>
  );
}
