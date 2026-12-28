import type { CSSProperties } from "react";
import s from "./sound-kit.module.css";

/** Icons drawn as shapes, not letters: "♪" and "▶" look different on every phone, and some turn them into emoji. */
export function Glyph({ name, size = 24 }: { name: "note" | "play" | "again" | "speaker"; size?: number }) {
  const line = { fill: "none", stroke: "currentColor", strokeWidth: 2.4, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden>
      {name === "note" && (
        <>
          <path d="M9.2 17.6V6.4l10.4-2.6v11.6" {...line} />
          <path d="M9.2 7.4l10.4-2.6" {...line} strokeWidth={4.2} strokeLinecap="butt" />
          <ellipse cx="6.3" cy="17.7" rx="3.4" ry="2.7" transform="rotate(-18 6.3 17.7)" fill="currentColor" />
          <ellipse cx="16.7" cy="15.5" rx="3.4" ry="2.7" transform="rotate(-18 16.7 15.5)" fill="currentColor" />
        </>
      )}
      {name === "play" && <path d="M7.5 4.7c0-1.1 1.2-1.8 2.2-1.2l11 6.9c.9.6.9 1.9 0 2.5l-11 7c-1 .6-2.2-.1-2.2-1.3z" fill="currentColor" />}
      {name === "again" && <path d="M4.5 12a7.5 7.5 0 1 0 2.3-5.4M4.3 3.8v3.9h3.9" {...line} />}
      {name === "speaker" && (
        <>
          <path d="M3.5 9.6v4.8c0 .6.4 1 1 1h2.7l4 3.3c.6.5 1.5 0 1.5-.7V6c0-.8-.9-1.2-1.5-.7l-4 3.3H4.5c-.6 0-1 .4-1 1z" fill="currentColor" />
          <path d="M16 9.2a4 4 0 0 1 0 5.6M18.7 6.6a7.6 7.6 0 0 1 0 10.8" {...line} />
        </>
      )}
    </svg>
  );
}

/**
 * The button that starts the music. Browsers only let sound out after a press, so every sound game begins with one.
 * It lies over the instrument, which sleeps until then: wrap that in `wake` and set `data-asleep` while it waits.
 */
export function SoundStart({ onClick, ...face }: StartFaceProps & { onClick: () => void }) {
  return (
    <button type="button" className={s.start} onClick={onClick}>
      <Face {...face} />
    </button>
  );
}

interface StartFaceProps {
  title: string;
  note?: string;
  icon?: "note" | "play";
}

/** The same picture without a button of its own, for a board you tap anywhere. */
export function StartFace(props: StartFaceProps) {
  return (
    <span className={s.start}>
      <Face {...props} />
    </span>
  );
}

function Face({ title, note, icon = "note" }: StartFaceProps) {
  return (
    <span className={s.lay}>
      <span className={s.disc} aria-hidden>
        <i />
        <i />
        <i />
        <span className={s.face}>
          <Glyph name={icon} size={54} />
        </span>
      </span>
      <span className={s.words}>
        <span className={s.title}>{title}</span>
        {note && <small className={s.note}>{note}</small>}
      </span>
    </span>
  );
}

/** A row of lamps, one for each beat or note: lit when it sounds, coloured once it has been. */
export function Lamps({ total, now, done = 0, label }: { total: number; /** which one shines, from 0 */ now?: number | null; /** how many are behind you */ done?: number; label?: string }) {
  return (
    <span className={s.lamps} role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
      {Array.from({ length: total }, (_, i) => (
        <i key={i} data-on={i === now || undefined} data-done={i < done || undefined} />
      ))}
    </span>
  );
}

/** An equaliser: bars that dance while something plays, and rest when it stops. */
export function Bars({ on, count = 5 }: { on: boolean; count?: number }) {
  return (
    <span className={s.bars} data-on={on || undefined} aria-hidden>
      {Array.from({ length: count }, (_, i) => (
        <i key={i} style={{ "--i": i, "--h": 0.45 + ((i * 37) % 11) / 20 } as CSSProperties} />
      ))}
    </span>
  );
}

/** A loudspeaker that thumps: change `beat` for every sound it makes. */
export function Speaker({ beat }: { beat: number | null | undefined }) {
  return (
    <span className={s.speaker} aria-hidden>
      <i key={beat ?? "rest"} data-on={(beat !== null && beat !== undefined && beat >= 0) || undefined} />
    </span>
  );
}

/** An eighth note, thick and glossy like the ones on the covers. Give it a hue with paint() from components/play/palette. */
export function MusicNote({ className, style }: { className?: string; style?: CSSProperties }) {
  const flag = "M6 -27q21 4 18 28q-5 -14 -18 -14z";
  const head = { cx: -6, cy: 16, rx: 14, ry: 10.5, transform: "rotate(-22 -6 16)" };
  return (
    <svg viewBox="-26 -34 56 70" className={`${s.music} ${className ?? ""}`} style={style} aria-hidden>
      <g className={s.musicEdge} transform="translate(0 5)">
        <path d={flag} />
        <path d="M6 13V-26" strokeWidth={8} />
        <ellipse {...head} />
      </g>
      <g className={s.musicBody}>
        <path d={flag} />
        <ellipse {...head} />
      </g>
      <path d="M6 13V-26" stroke="#fff" strokeWidth={4.6} strokeLinecap="round" />
      <ellipse cx={-11} cy={11.5} rx={5.5} ry={2.6} fill="#fff" opacity={0.9} transform="rotate(-22 -11 11.5)" />
    </svg>
  );
}

export { s as sound };
