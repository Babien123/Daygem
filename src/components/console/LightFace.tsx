import type { ReactNode } from "react";
import s from "./LightFace.module.css";

/** Class for the link or button that holds a LightFace: takes away its own background, edge and padding. */
export const lightHost = s.host;

/**
 * The look of the Play button: a dark pill with coloured light travelling round its edge, and the same
 * light faintly mirrored on its face. It beats all the time. The beat moves this inner part only, so
 * the link or button around it (what you press) stays still. data-keep: a tap that skips the results' reveal leaves it be.
 */
export function LightFace({ children, urgent, quiet }: { children: ReactNode; /** A streak is at stake: beats harder. */ urgent?: boolean; /** Beside a bigger one: no beat, no glow. */ quiet?: boolean }) {
  return (
    <span className={s.beat} data-keep data-space-play={quiet ? undefined : ""} data-urgent={urgent || undefined} data-quiet={quiet || undefined}>
      {!quiet && (
        <span className={s.halo} aria-hidden>
          <span className={s.clip}>
            <i />
          </span>
        </span>
      )}
      <span className={`${s.clip} ${s.ring}`} aria-hidden>
        <i />
      </span>
      <span className={`${s.clip} ${s.face}`} aria-hidden>
        <i />
      </span>
      <span className={s.content}>{children}</span>
    </span>
  );
}

/** The play triangle with soft corners. */
export function PlayMark() {
  return (
    <svg className={s.mark} viewBox="0 0 24 24" fill="currentColor" aria-hidden>
      <path d="M6 5.2c0-1.7 1.8-2.7 3.3-1.9l11 6.8c1.4.9 1.4 2.9 0 3.8l-11 6.8c-1.5.8-3.3-.2-3.3-1.9z" />
    </svg>
  );
}
