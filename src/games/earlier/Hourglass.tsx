import s from "./Earlier.module.css";

/**
 * The hourglass from the cover, standing between the two moments. Its sand runs out exactly when the round
 * does (--ms), and it is turned over for every new one.
 */
const GLASS = "M20 20C20 44 41 52 41 62C41 72 20 80 20 104H80C80 80 59 72 59 62C59 52 80 44 80 20Z";

export function Hourglass({ running }: { running: boolean }) {
  return (
    <svg className={s.hourglass} viewBox="0 0 100 124" data-running={running || undefined} aria-hidden>
      <defs>
        <clipPath id="earlier-upper">
          <path d="M23 20C23 43 43 51 43 62H57C57 51 77 43 77 20Z" />
        </clipPath>
        <clipPath id="earlier-lower">
          <path d="M43 62C43 73 23 81 23 104H77C77 81 57 73 57 62Z" />
        </clipPath>
        <linearGradient id="earlier-brass" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffc84e" />
          <stop offset="1" stopColor="#e2780e" />
        </linearGradient>
      </defs>
      <path d="M16 18v88M84 18v88" stroke="#e2780e" strokeWidth="6" />
      <path d="M15 18v88M83 18v88" stroke="#ffcf5e" strokeWidth="2.5" />
      <path d={GLASS} fill="#6f63f0" />
      <path d={GLASS} fill="#fff" opacity="0.24" />
      <g clipPath="url(#earlier-upper)">
        <path className={s.above} d="M10 30Q50 38 90 30V74H10Z" fill="#ffb52e" />
      </g>
      <g clipPath="url(#earlier-lower)">
        <path className={s.below} d="M-6 108C22 104 40 92 50 80C60 92 78 104 106 108V140H-6Z" fill="#ffb52e" />
      </g>
      <path className={s.stream} d="M50 60V103" stroke="#ffd76a" strokeWidth="2.6" strokeLinecap="round" />
      <path d={GLASS} fill="none" stroke="#fff" strokeWidth="3" />
      <path d="M27 27C28 40 38 47 44 54" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" opacity="0.75" />
      <path d="M8 10a5 5 0 0 1 5-5h74a5 5 0 0 1 5 5v5a5 5 0 0 1-5 5H13a5 5 0 0 1-5-5ZM8 109a5 5 0 0 1 5-5h74a5 5 0 0 1 5 5v5a5 5 0 0 1-5 5H13a5 5 0 0 1-5-5Z" fill="url(#earlier-brass)" />
      <path d="M14 9h72M14 108h72" stroke="#fff3c0" strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  );
}
