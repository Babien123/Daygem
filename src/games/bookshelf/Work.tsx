import type { CSSProperties } from "react";
import type { Field } from "./data";
import type { Side } from "./logic";
import s from "./Bookshelf.module.css";

/** What the work is, drawn round its title: a hardback, a stage with curtains, a framed canvas, a page of notes, a clapperboard. */
function Trim({ field }: { field: Field }) {
  if (field === "book")
    return (
      <>
        <span className={s.pages} />
        <span className={s.back} />
      </>
    );
  if (field === "play")
    return (
      <>
        <span className={s.curtain} />
        <span className={s.curtain} data-right />
        <span className={s.valance} />
      </>
    );
  if (field === "film")
    return (
      <svg className={s.stick} viewBox="0 0 300 44" preserveAspectRatio="none">
        <path d="M0 8A8 8 0 0 1 8 0H292A8 8 0 0 1 300 8V36H0Z" fill="#fff" />
        <g fill="rgb(74, 34, 150)">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <path key={i} d={`M${i * 54 - 6} 36L${i * 54 + 20} 0H${i * 54 + 46}L${i * 54 + 20} 36Z`} />
          ))}
        </g>
      </svg>
    );
  if (field === "music")
    return (
      <svg className={s.notes} viewBox="0 0 300 150" preserveAspectRatio="xMidYMid slice">
        <g fill="none" stroke="rgb(var(--c-t))" strokeWidth="2" opacity="0.5">
          {[0, 1, 2, 3, 4].map((i) => (
            <path key={i} d={`M-20 ${46 + i * 15}Q75 ${26 + i * 15} 150 ${46 + i * 15}T320 ${46 + i * 15}`} />
          ))}
        </g>
        <g fill="rgb(var(--c-t))">
          <g transform="translate(34 96) rotate(-14)">
            <ellipse rx="10" ry="7.5" />
            <path d="M7-2V-46L34-54V-10" fill="none" stroke="rgb(var(--c-t))" strokeWidth="5" strokeLinejoin="round" />
            <ellipse cx="27" cy="-8" rx="10" ry="7.5" />
          </g>
          <g transform="translate(262 62) rotate(10)">
            <ellipse rx="10" ry="7.5" />
            <path d="M7-2V-44Q20-34 18-20" fill="none" stroke="rgb(var(--c-t))" strokeWidth="5" strokeLinecap="round" />
          </g>
        </g>
      </svg>
    );
  return null;
}

/** The work to place. `to` sends it to that shelf; a wrong answer shows whose it is first. */
export function Work({ field, label, title, style, to, wrong, by }: { field: Field; label: string; title: string; style: CSSProperties; to?: Side; wrong: boolean; by?: string }) {
  return (
    <div className={s.work} data-field={field} data-to={to} data-wrong={wrong || undefined} style={style}>
      <span className={s.trim} aria-hidden>
        <Trim field={field} />
      </span>
      <small>{label}</small>
      <b data-long={title.length > 26 || undefined}>{title}</b>
      {by && <span className={s.by}>by {by}</span>}
    </div>
  );
}
