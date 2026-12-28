import b from "@/games/kit/Backdrop.module.css";
import s from "./Blend.module.css";

const RIDGES = Array.from({ length: 15 }, (_, i) => 16 + i * 12);

/** The candy jar the dots lie in: a neck and round shoulders, light down the glass, and a lid with ridges to grip. */
export function Jar() {
  return (
    <span className={b.scene} aria-hidden>
      <svg className={b.all}>
        <defs>
          <linearGradient id="blend-jar" x1="0" x2="1" y1="0" y2="0">
            <stop offset="0" stopColor="#ff86c4" stopOpacity="0.75" />
            <stop offset="0.16" stopColor="#ff86c4" stopOpacity="0" />
            <stop offset="0.84" stopColor="#ff86c4" stopOpacity="0" />
            <stop offset="1" stopColor="#ff86c4" stopOpacity="0.9" />
          </linearGradient>
        </defs>
        {/* Drawn as one outline: the neck and the body in white, then both again a little smaller in glass. */}
        <rect className={`${s.body} ${s.under}`} />
        <rect className={`${s.neck} ${s.rim}`} />
        <rect className={`${s.body} ${s.rim}`} />
        <rect className={`${s.neck} ${s.glass}`} />
        <rect className={`${s.body} ${s.glass}`} />
        <rect className={`${s.body} ${s.round}`} fill="url(#blend-jar)" />
        <ellipse className={s.foot} />
        <rect className={`${s.shine} ${s.left}`} />
        <rect className={`${s.shine} ${s.top}`} />
        <rect className={`${s.shine} ${s.right}`} />
      </svg>
      <svg className={s.lid} viewBox="0 0 200 44" preserveAspectRatio="none">
        <rect x="4" y="33" width="192" height="11" rx="5" className={s.lidDeep} />
        <rect y="4" width="200" height="31" rx="8" className={s.lidDeep} />
        <rect width="200" height="31" rx="8" className={s.lidTop} />
        <path d={RIDGES.map((x) => `M${x} 9v15`).join("")} className={s.ridges} />
        <rect x="6" y="3" width="188" height="3.4" rx="1.7" className={s.lidLight} />
      </svg>
    </span>
  );
}
