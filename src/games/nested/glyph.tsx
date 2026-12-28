import s from "./Nested.module.css";

/** Yours: a thick gold ring, drawn stroke by stroke when it is new. `big` = stamped over a board you have won. */
export function Ring({ anim = false, big = false }: { anim?: boolean; big?: boolean }) {
  return (
    <svg viewBox="0 0 24 24" className={s.glyph} data-side="you" data-big={big || undefined} aria-hidden>
      {["lo", "main"].map((k) => (
        <circle key={k} cx="12" cy={k === "lo" ? 13.3 : 11.6} r="7.6" className={`${s[k]} ${anim ? s.draw : ""}`} pathLength={1} strokeDasharray={anim ? 1 : undefined} />
      ))}
      <path d="M5.9 8.9A7.6 7.6 0 0 1 10 4.5" className={s.light} />
    </svg>
  );
}

/** The computer's: a cross. */
export function Cross({ anim = false, big = false }: { anim?: boolean; big?: boolean }) {
  return (
    <svg viewBox="0 0 24 24" className={s.glyph} data-side="ai" data-big={big || undefined} aria-hidden>
      {["lo", "main"].flatMap((k) =>
        ["M5.4 5.4 18.6 18.6", "M18.6 5.4 5.4 18.6"].map((p, i) => (
          <path key={k + p} d={p} transform={k === "lo" ? "translate(0 1.3)" : "translate(0 -0.4)"} className={`${s[k]} ${anim ? s.draw : ""}`} style={anim ? { animationDelay: `${i * 120}ms` } : undefined} pathLength={1} strokeDasharray={anim ? 1 : undefined} />
        )),
      )}
      <path d="M5 4.2 9.5 8.7" className={s.light} />
    </svg>
  );
}
