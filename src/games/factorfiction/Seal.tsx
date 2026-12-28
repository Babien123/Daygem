/** The seal on the cover: green with a tick for a fact, red with a cross for fiction, the word on a ribbon. */
const EDGE = Array.from({ length: 32 }, (_, i) => {
  const a = (i / 32) * Math.PI * 2;
  const r = i % 2 ? 44 : 50;
  return `${i ? "L" : "M"}${(60 + Math.cos(a) * r).toFixed(1)} ${(56 + Math.sin(a) * r).toFixed(1)}`;
}).join("") + "Z";

export function Seal({ truth, className }: { truth: boolean; className?: string }) {
  const tone = truth ? "good" : "bad";
  return (
    <svg className={className} viewBox="0 0 120 124" aria-hidden>
      <path d={EDGE} fill={`var(--${tone}-lo)`} stroke={`var(--${tone}-lo)`} strokeWidth="6" strokeLinejoin="round" transform="translate(0 6)" />
      <path d={EDGE} fill={`var(--${tone}-a)`} stroke={`var(--${tone}-a)`} strokeWidth="6" strokeLinejoin="round" />
      <circle cx="60" cy="56" r="40" fill={`var(--${tone}-b)`} />
      <circle cx="60" cy="56" r="40" fill="none" stroke="#fff" strokeWidth="2.6" strokeDasharray="4 5.300" strokeLinecap="round" />
      <path d={truth ? "M42 48L55 61L80 34" : "M45 30L75 62M75 30L45 62"} fill="none" stroke="#fff" strokeWidth="11" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M2 80H118L108 95L118 110H2L12 95Z" fill={`var(--${tone}-lo)`} transform="translate(0 5)" />
      <path d="M2 78H118L108 93L118 108H2L12 93Z" fill={`var(--${tone}-a)`} />
      <path d="M2 78H118L115 82.500H5Z" fill="#fff" opacity="0.45" />
      <text x="60" y="101" textAnchor="middle" fontFamily="var(--font-display)" fontWeight="800" fontSize="22" letterSpacing="1.500" fill="#fff">
        {truth ? "FACT" : "FICTION"}
      </text>
    </svg>
  );
}
