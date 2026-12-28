import s from "./CountUp.module.css";

/*
 * The hive the tray stands in: combs of honey, some still open and some sealed, honey running down from above and a few bees that have
 * sat down for a while. It lies still, in the room's own orange. In units of a square in the middle of the room, on to both sides for as
 * far as the screen is wide; a phone sees what is above and below the tray.
 */
const r1 = (n: number) => Math.round(n * 10) / 10;

/** Numbers that look thrown but are the same every time. */
function dice(seed: number) {
  let n = seed;
  return (from: number, to: number) => {
    n = (n * 16807) % 2147483647;
    return from + (n / 2147483647) * (to - from);
  };
}

/** A six-sided cell with soft corners. */
function cell(x: number, y: number, r: number): string {
  const at = (i: number, reach: number) => {
    const a = (i / 6) * Math.PI * 2;
    return [x + Math.cos(a) * reach, y + Math.sin(a) * reach] as const;
  };
  let d = "";
  for (let i = 0; i < 6; i++) {
    const [cx, cy] = at(i, r);
    const mix = (n: number) => {
      const [ox, oy] = at(n, r);
      return `${r1(cx + (ox - cx) * 0.2)} ${r1(cy + (oy - cy) * 0.2)}`;
    };
    d += `${i ? "L" : "M"}${mix(i - 1)}Q${r1(cx)} ${r1(cy)} ${mix(i + 1)}`;
  }
  return `${d}Z`;
}

const R = 8.4;
const COMB = (() => {
  const roll = dice(37);
  const comb = { walls: "", honey: ["", "", ""], sealed: "", lids: "", shine: "" };
  for (let col = -13; col <= 20; col++)
    for (let row = -1; row <= 8; row++) {
      const x = 8 + col * R * 1.56;
      const y = 2 + (row + (((col % 2) + 2) % 2) / 2) * R * 1.8;
      comb.walls += cell(x, y, R);
      const what = roll(0, 1);
      if (what < 0.2) {
        comb.sealed += cell(x, y, R * 0.84);
        comb.lids += cell(x, y - 0.4, R * 0.62);
      } else {
        comb.honey[what < 0.52 ? 0 : what < 0.8 ? 1 : 2] += cell(x, y, R * 0.84);
        comb.shine += `M${r1(x - R * 0.52)} ${r1(y - R * 0.1)}Q${r1(x - R * 0.48)} ${r1(y - R * 0.44)} ${r1(x - R * 0.2)} ${r1(y - R * 0.5)}`;
      }
    }
  return comb;
})();

const RUN = (() => {
  const roll = dice(11);
  let honey = "M-170 -3V3";
  let shine = "";
  for (let x = -170; x < 270; ) {
    const w = roll(4.6, 7.4);
    const long = roll(3, 13);
    honey += `V${r1(3 + long)}a${r1(w / 2)} ${r1(w / 2)} 0 0 0 ${r1(w)} 0V4`;
    shine += `M${r1(x + w * 0.3)} 1V${r1(3 + long)}`;
    const gap = roll(3, 6);
    honey += `q0 ${r1(-gap * 0.45)} ${r1(gap / 2)} ${r1(-gap * 0.45)}t${r1(gap / 2)} ${r1(gap * 0.45)}`;
    x += w + gap;
  }
  return { honey: `${honey}V-3Z`, shine };
})();

/** A bee from the side, on its way to the right; `turn` leans it and a minus size turns it round. */
const Bee = ({ x, y, size, turn = 0 }: { x: number; y: number; size: number; turn?: number }) => (
  <g transform={`translate(${x} ${y}) rotate(${turn}) scale(${size} ${Math.abs(size)})`}>
    <ellipse cx="0.6" cy="5" rx="5.2" ry="1.1" fill="#b84d06" opacity="0.4" />
    <path d="M-1.4 -2.4Q-6.6 -9.6 -2.6 -9.8Q1 -9.8 0.6 -2.6Z" fill="#fff3d6" />
    <path d="M0.8 -2.4Q-0.6 -9.4 3 -8.8Q6 -7.8 2.6 -2.2Z" fill="#ffe3a8" />
    <path d="M-6 0.6L-8.4 1.4L-5.8 2.2Z" fill="#8a3a10" />
    <path d="M-6.2 1C-6 -3.4 -2 -3.8 0.6 -3.6C4.6 -3.4 6.4 -1.6 6.4 0.8C6.4 3.4 4 4.8 0.4 4.8C-3.4 4.8 -6 3.8 -6.2 1Z" fill="#ffcf3e" />
    <path d="M-3.9 -3Q-4.9 0.8 -3.7 4.1L-1.7 4.6Q-2.8 0.6 -1.8 -3.5ZM0.3 -3.6Q-0.6 0.8 0.4 4.8L2.4 4.6Q1.4 0.6 2.3 -3.3Z" fill="#9a4312" />
    <circle cx="4.5" cy="-0.2" r="0.72" fill="#7a2f0c" />
    <circle cx="4.75" cy="-0.45" r="0.24" fill="#ffffff" />
    <path d="M3.6 1.7Q4.4 2.6 5.3 1.7" fill="none" stroke="#7a2f0c" strokeWidth="0.5" strokeLinecap="round" />
    <path d="M4 -3.1Q4.6 -5.4 6.2 -5.6M5 -2.6Q6.2 -4.4 7.6 -4.2" fill="none" stroke="#9a4312" strokeWidth="0.5" strokeLinecap="round" />
  </g>
);

export function Hive() {
  return (
    <>
      <svg className={s.hive} viewBox="0 0 100 100" aria-hidden>
        <path d={COMB.walls} fill="#ea7a16" />
        <path d={COMB.honey[0]} fill="#f98f1d" />
        <path d={COMB.honey[1]} fill="#ffa227" />
        <path d={COMB.honey[2]} fill="#ef8418" />
        <path d={COMB.sealed} fill="#ffb748" />
        <path d={COMB.lids} fill="#ffc768" />
        <path d={COMB.shine} fill="none" stroke="#ffd483" strokeWidth="1.1" strokeLinecap="round" />
        <path d={RUN.honey} fill="#d9640c" transform="translate(0.7 1.2)" />
        <path d={RUN.honey} fill="#ffbf35" />
        <path d={RUN.shine} stroke="#fff0b4" strokeWidth="1.1" strokeLinecap="round" />
        <g className={s.perch}>
          <Bee x={66} y={6.4} size={-0.74} turn={5} />
          <Bee x={31} y={94.4} size={0.74} turn={-6} />
        </g>
      </svg>
      {/* These sit a fixed way in from the edge, so a wide screen never cuts one in half. */}
      <svg className={`${s.bees} ${s.west}`} viewBox="0 0 40 100" aria-hidden>
        <Bee x={18} y={34} size={1.6} turn={-10} />
        <Bee x={12} y={72} size={-1.2} turn={6} />
      </svg>
      <svg className={`${s.bees} ${s.east}`} viewBox="0 0 40 100" aria-hidden>
        <Bee x={22} y={60} size={-1.6} turn={9} />
        <Bee x={29} y={27} size={1.15} turn={-12} />
      </svg>
    </>
  );
}
