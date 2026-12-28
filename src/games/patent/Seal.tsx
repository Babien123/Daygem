/** The wax seal from the cover, with the right year pressed into it and how far off you were on its ribbon. */
export type Tone = "bull" | "good" | "ok" | "off";

const EDGE = Array.from({ length: 32 }, (_, i) => {
  const a = (i / 32) * Math.PI * 2;
  const r = i % 2 ? 46 : 52;
  return `${i ? "L" : "M"}${(80 + Math.cos(a) * r).toFixed(1)} ${(56 + Math.sin(a) * r).toFixed(1)}`;
}).join("") + "Z";

const WAX: Record<Tone, { a: string; b: string; lo: string }> = {
  bull: { a: "#ffc23a", b: "#ee8a12", lo: "#a04c06" },
  good: { a: "var(--good-a)", b: "var(--good-b)", lo: "var(--good-lo)" },
  ok: { a: "#ff9a4a", b: "#e0601c", lo: "#8c3208" },
  off: { a: "var(--bad-a)", b: "var(--bad-b)", lo: "var(--bad-lo)" },
};
const MARK: Record<Tone, string> = {
  bull: "M80 13L83.5 21L92 21.7L85.5 27.3L87.5 35.7L80 31.2L72.5 35.7L74.5 27.3L68 21.7L76.5 21Z",
  good: "M69 25L77 33L92 16",
  ok: "M67 27Q73.5 18 80 25T93 23",
  off: "M71 16L89 34M89 16L71 34",
};

export function Seal({ tone, year, text, className }: { tone: Tone; year: number; text: string; className?: string }) {
  const { a, b, lo } = WAX[tone];
  return (
    <svg className={className} viewBox="0 0 160 128" role="img" aria-label={`${year}. ${text}`}>
      <path d="M52 88L40 126L58 116L70 128L76 92ZM108 88L120 126L102 116L90 128L84 92Z" fill={lo} />
      <path d={EDGE} fill={lo} stroke={lo} strokeWidth="6" strokeLinejoin="round" transform="translate(0 5)" />
      <path d={EDGE} fill={a} stroke={a} strokeWidth="6" strokeLinejoin="round" />
      <circle cx="80" cy="56" r="42" fill={b} />
      <circle cx="80" cy="56" r="42" fill="none" stroke="#fff" strokeWidth="2.4" strokeDasharray="4 5.4" strokeLinecap="round" />
      <path d={MARK[tone]} fill={tone === "bull" ? "#fff" : "none"} stroke="#fff" strokeWidth={tone === "bull" ? 2 : 6.5} strokeLinecap="round" strokeLinejoin="round" />
      <text x="80" y="69" textAnchor="middle" fontFamily="var(--font-display)" fontWeight="850" fontSize="33" letterSpacing="-0.5" fill="#fff" stroke={lo} strokeWidth="5" strokeLinejoin="round" paintOrder="stroke">
        {year}
      </text>
      <path d="M0 80H160L150 93L160 106H0L10 93Z" fill={lo} transform="translate(0 5)" />
      <path d="M0 78H160L150 91L160 104H0L10 91Z" fill={a} />
      <text x="80" y="96.5" textAnchor="middle" fontFamily="var(--font-display)" fontWeight="800" fontSize="15.5" fill="#fff" stroke={lo} strokeWidth="2.5" strokeLinejoin="round" paintOrder="stroke">
        {text}
      </text>
    </svg>
  );
}
