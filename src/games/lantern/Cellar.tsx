import s from "./Lantern.module.css";

/** The cellar round the maze, on a computer: stone walls with torches, a window to the night and some barrels. In units of the maze's own picture, 110 x 150, and nothing is cut at its edge. */
const W = 110;
const FLOOR = 131;

const r1 = (n: number) => Math.round(n * 10) / 10;
const luck = (n: number) => {
  const v = Math.sin(n * 127.1) * 43758.5453;
  return v - Math.floor(v);
};
/** Courses of stone, every other one shifted: the blocks that catch a little more light, the joints between them, and the lit top edge of each. */
const STONES = (() => {
  let pale = "";
  let joints = "";
  let edges = "";
  for (let row = 0; row * 13.1 < FLOOR; row++) {
    const y = r1(FLOOR - (row + 1) * 13.1);
    joints += `M-190 ${r1(y + 13.1)}H300`;
    for (let col = 0; col < 23; col++) {
      const x = r1(-190 + col * 22 + (row % 2) * 11);
      joints += `M${x} ${y}V${r1(y + 13.1)}`;
      edges += `M${r1(x + 2)} ${r1(y + 1.5)}H${r1(x + 20)}`;
      if (luck(row * 31 + col) > 0.7) pale += `M${r1(x + 0.6)} ${r1(y + 0.7)}h20.8v11.7h-20.8z`;
    }
  }
  return { pale, joints, edges };
})();
const TORCHES = [-32, -102, W + 32, W + 102];
const WINDOWS = [-67, W + 67];

export function Cellar() {
  return (
    <svg viewBox="0 0 110 150" aria-hidden>
      <path d={STONES.pale} fill="#ffffff" opacity="0.07" />
      <path d={STONES.joints} fill="none" stroke="#321a9c" strokeWidth="0.9" opacity="0.5" />
      <path d={STONES.edges} fill="none" stroke="#ffffff" strokeWidth="0.6" strokeLinecap="round" opacity="0.2" />

      {WINDOWS.map((x) => (
        <g key={x} transform={`translate(${x} 58)`}>
          {/* The night outside, and its light down the wall. */}
          <path d="M-12 -2L12 -2L34 73H-2Z" fill="#8fdcff" opacity="0.13" />
          <path d="M-16 0V-22A16 16 0 0 1 16 -22V0Z" fill="#9a78ff" />
          <path d="M-16 0V-22A16 16 0 0 1 16 -22" fill="none" stroke="#cdb8ff" strokeWidth="1" />
          <path d="M-12 -2V-22A12 12 0 0 1 12 -22V-2Z" fill="#2f86ec" />
          <circle cx="4.6" cy="-23" r="4.4" fill="#fff0c0" />
          <circle cx="2.8" cy="-24.2" r="4.4" fill="#2f86ec" />
          <path d="M-7 -26h0M-3 -14h0M7 -9h0M-8 -9h0" stroke="#ffffff" strokeWidth="1" strokeLinecap="round" />
          <path d="M-4 -2V-33M4 -2V-33M-12 -17H12" stroke="#5a30cc" strokeWidth="1.7" />
          <path d="M-18 0H18" stroke="#cdb8ff" strokeWidth="2.6" strokeLinecap="round" />
        </g>
      ))}

      {TORCHES.map((x) => (
        <g key={x} transform={`translate(${x} 62)`}>
          <path d="M-3.4 3H3.4L1.7 21H-1.7Z" fill="#a8480c" />
          <path d="M-3.4 3H0L-0.4 21H-1.7Z" fill="#d9731c" />
          <path d="M-5 0.4H5L3.8 5H-3.8Z" fill="#ffc05a" />
          <path d="M-4.6 11.5H4.6" stroke="#ffc05a" strokeWidth="1.8" strokeLinecap="round" />
          <g className={s.flame}>
            <path d="M0 -21C7.4 -12.6 8.4 -7.4 6 -2.6C4 1.2 -4 1.2 -6 -2.6C-8.4 -7.4 -4 -9.6 0 -21Z" fill="#ff7a2c" />
            <path d="M0.4 -14.6C5 -8.8 5.4 -5.8 3.8 -2.4C2.4 0.4 -2.6 0.4 -3.8 -2.4C-5.2 -5.6 -2 -7.6 0.4 -14.6Z" fill="#ffc23c" />
            <path d="M0.2 -8.6C2.6 -5.6 2.8 -4 1.9 -1.9C1.2 -0.4 -1.2 -0.4 -1.9 -1.9C-2.6 -3.6 -1 -4.8 0.2 -8.6Z" fill="#fff6d0" />
          </g>
        </g>
      ))}

      {/* The floor. */}
      <path d={`M-190 ${FLOOR}H300V156H-190Z`} fill="#43239f" opacity="0.6" />
      <path d={`M-190 ${FLOOR}H300`} stroke="#b79bff" strokeWidth="1.1" opacity="0.75" />
      {[[-52, 1], [-72, 0.82], [-126, 1], [W + 50, 0.86], [W + 71, 1], [W + 124, 0.9]].map(([x, size]) => (
        <g key={x} transform={`translate(${x} ${FLOOR + 9}) scale(${size})`}>
          <ellipse cx="2" cy="0" rx="13" ry="3.2" fill="#321a9c" opacity="0.55" />
          <path d="M-9 0C-12 -8 -12 -16 -9 -24H9C12 -16 12 -8 9 0Z" fill="#c9601a" />
          <path d="M-9 0C-12 -8 -12 -16 -9 -24H-3.4C-4.6 -16 -4.6 -8 -3.4 0Z" fill="#f0913a" />
          <path d="M4 0C5.4 -8 5.4 -16 4 -24" fill="none" stroke="#9c420c" strokeWidth="0.8" />
          <path d="M-10.8 -6.2H10.8M-10.8 -17.8H10.8" stroke="#ffd07a" strokeWidth="2.1" />
          <ellipse cx="0" cy="-24" rx="9" ry="2.6" fill="#ffb866" />
        </g>
      ))}
    </svg>
  );
}
