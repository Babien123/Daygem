import s from "./Stargaze.module.css";

/** A star with four points and hollow sides, as on the cover. */
const four = (r: number) => {
  const c = Math.round(r * 16) / 100;
  return `M0 ${-r} Q${c} ${-c} ${r} 0 Q${c} ${c} 0 ${r} Q${-c} ${c} ${-r} 0 Q${-c} ${-c} 0 ${-r} Z`;
};
const MEDIUM = four(1.85);
const BRIGHT = four(2.75);

/** Faint stars are dots, the brighter ones have points, so the three sizes can be told apart at a glance. */
export function StarShape({ mag }: { mag: number }) {
  if (mag === 0) return <circle r="0.64" />;
  return (
    <>
      <circle r={mag === 2 ? 3.3 : 2} fill="url(#stargaze-glow)" className={s.glow} />
      <path d={mag === 2 ? BRIGHT : MEDIUM} />
      <circle r={mag === 2 ? 0.95 : 0.66} />
    </>
  );
}

/** The light round a star. Under what a dark phone repaints (brightness 205), and drawn once for every star. */
export function StarLight() {
  return (
    <svg width="0" height="0" style={{ position: "absolute" }} aria-hidden>
      <radialGradient id="stargaze-glow">
        <stop offset="0" stopColor="#86b4ff" stopOpacity="0.9" />
        <stop offset="1" stopColor="#86b4ff" stopOpacity="0" />
      </radialGradient>
      <radialGradient id="stargaze-gold">
        <stop offset="0" stopColor="#ffb01f" stopOpacity="0.95" />
        <stop offset="1" stopColor="#ffb01f" stopOpacity="0" />
      </radialGradient>
    </svg>
  );
}

/** The telescope on the hill, looking up. */
export function Telescope({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden>
      <path d="M31 36 L18 61 M31 36 L31 62 M31 36 L45 61" fill="none" stroke="#a34a00" strokeWidth="4.6" strokeLinecap="round" />
      <path d="M30 35 L17 60 M30 35 L30 61 M30 35 L44 60" fill="none" stroke="#ffc53a" strokeWidth="3" strokeLinecap="round" />
      <g transform="translate(31 32) rotate(-38)">
        <rect x="-26" y="-4.4" width="12" height="8.8" rx="2.4" fill="#a34a00" />
        <rect x="-17" y="-6.6" width="20" height="13.2" rx="3" fill="#ff9d1c" />
        <rect x="-1" y="-8.6" width="29" height="17.2" rx="3.6" fill="#ffc021" />
        <rect x="-17" y="1.6" width="18" height="5" rx="2" fill="#dd680a" />
        <rect x="1" y="3" width="25" height="5.6" rx="2.4" fill="#f08a10" />
        <rect x="2.4" y="-6.2" width="21" height="2.6" rx="1.3" fill="#fff" opacity="0.85" />
        <rect x="24.4" y="-10.4" width="6.6" height="20.8" rx="2.6" fill="#dd680a" />
        <rect x="29" y="-7.6" width="3.4" height="15.2" rx="1.7" fill="#9fe0ff" />
      </g>
      <circle cx="31" cy="34" r="4.4" fill="#a34a00" />
      <circle cx="30.4" cy="33.4" r="2.6" fill="#ffc53a" />
    </svg>
  );
}
