import s from "./Nested.module.css";

/** You play rings, the computer plays crosses. */
export function Ring({ anim }: { anim?: boolean }) {
  return (
    <svg viewBox="0 0 100 100" className={s.glyph} aria-hidden>
      <circle cx="50" cy="50" r="30" fill="none" stroke="#f2efe6" strokeWidth="13" strokeLinecap="round" pathLength={1} strokeDasharray="1" className={anim ? s.draw : undefined} />
    </svg>
  );
}
export function Cross({ anim }: { anim?: boolean }) {
  return (
    <svg viewBox="0 0 100 100" className={s.glyph} aria-hidden>
      <path d="M26 26 L74 74" stroke="#93a3c8" strokeWidth="13" strokeLinecap="round" pathLength={1} strokeDasharray="1" className={anim ? s.draw : undefined} />
      <path d="M74 26 L26 74" stroke="#93a3c8" strokeWidth="13" strokeLinecap="round" pathLength={1} strokeDasharray="1" className={anim ? s.draw : undefined} style={anim ? { animationDelay: "140ms" } : undefined} />
    </svg>
  );
}
