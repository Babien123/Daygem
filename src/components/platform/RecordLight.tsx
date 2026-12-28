import s from "./RecordLight.module.css";

/** Where each spark starts (% across), how far it drifts, its size and when it leaves. Fixed, so server and client agree. */
const SPARKS = Array.from({ length: 22 }, (_, i) => ({
  left: (i * 37 + 9) % 100,
  drift: ((i * 53) % 90) - 45,
  size: 7 + ((i * 5) % 9),
  wait: 1350 + ((i * 131) % 900),
  time: 1700 + ((i * 97) % 700),
}));

/**
 * A new personal best: as the place lands the whole room turns gold, rays turn behind the page and sparks rise, and
 * after three seconds the game's own colour is back. Behind the panels, so nothing is harder to read meanwhile.
 */
export function RecordLight() {
  return (
    <span className={s.light} data-keep data-testid="record-light" aria-hidden>
      <i className={s.gold} />
      <i className={s.rays} />
      {SPARKS.map((p, i) => (
        <i key={i} className={s.spark} style={{ left: `${p.left}%`, width: p.size, height: p.size, ["--drift" as string]: `${p.drift}px`, animationDelay: `${p.wait}ms`, animationDuration: `${p.time}ms` }} />
      ))}
    </span>
  );
}
