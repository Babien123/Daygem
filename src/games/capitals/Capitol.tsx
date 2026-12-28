import s from "./Capitals.module.css";

const RAD = Math.PI / 180;
const star = (cx: number, cy: number, far: number, near: number) =>
  `${Array.from({ length: 10 }, (_, i) => {
    const r = i % 2 ? near : far;
    return `${i ? "L" : "M"}${(cx + Math.cos((i * 36 - 90) * RAD) * r).toFixed(1)} ${(cy + Math.sin((i * 36 - 90) * RAD) * r).toFixed(1)}`;
  }).join("")}Z`;
/** A row of houses: widths come round again, every height is its own. */
function houses(x0: number, widths: number[], heights: number[]) {
  let x = x0;
  return heights.map((h, i) => ((x += widths[(i + widths.length - 1) % widths.length]! + 2), `M${x} 400V${400 - h}h${widths[i % widths.length]}V400Z`)).join("");
}
const FAR = houses(-330, [30, 38, 24, 34], [96, 128, 104, 150, 112, 90, 124, 100, 136, 96, 118, 146, 100, 132, 92, 120, 142, 98, 126, 104, 138, 110, 94, 130, 102, 122]);
const NEAR = houses(-330, [36, 28, 42], [70, 98, 62, 104, 76, 90, 58, 82, 64, 40, 40, 40, 40, 40, 40, 66, 88, 104, 72, 94, 60, 100, 78]);
/** Lit windows in the houses, scattered but always the same. */
const LIT = Array.from({ length: 46 }, (_, i) => [i % 2 ? -300 + ((i * 73) % 300) : 290 + ((i * 67) % 310), 314 + ((i * 41) % 74)] as const);
const columns = (x0: number, n: number, step: number) => Array.from({ length: n }, (_, i) => x0 + i * step);

/**
 * The capitol from the game's cover, at the foot of the board. Its windows are half dark while you think;
 * a right answer lights them all and sets the star on the spire ablaze.
 */
export function Capitol({ state }: { state: "ask" | "right" | "wrong" }) {
  return (
    <svg className={s.capitol} viewBox="-200 34 700 366" preserveAspectRatio="xMidYMax slice" data-state={state} aria-hidden>
      <defs>
        <linearGradient id="capitals-wall" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#8b63f2" />
          <stop offset="0.5" stopColor="#5a35cf" />
          <stop offset="1" stopColor="#3f1fa6" />
        </linearGradient>
        <linearGradient id="capitals-dome" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#ffb37a" />
          <stop offset="0.16" stopColor="#a47cff" />
          <stop offset="0.55" stopColor="#6238dc" />
          <stop offset="1" stopColor="#4322b0" />
        </linearGradient>
        <linearGradient id="capitals-col" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#f8b78a" />
          <stop offset="0.4" stopColor="#a47cff" />
          <stop offset="1" stopColor="#5a35cf" />
        </linearGradient>
        <linearGradient id="capitals-lit" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffca50" />
          <stop offset="0.6" stopColor="#ffb640" />
          <stop offset="1" stopColor="#ff8f3c" />
        </linearGradient>
        <linearGradient id="capitals-star" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0.1" stopColor="#ff9d1c" stopOpacity="0" />
          <stop offset="1" stopColor="#ff9d1c" />
        </linearGradient>
        <radialGradient id="capitals-halo">
          <stop offset="0.2" stopColor="#ff9a2e" />
          <stop offset="0.6" stopColor="#ffc23a" stopOpacity="0.55" />
          <stop offset="1" stopColor="#ffb347" stopOpacity="0" />
        </radialGradient>
      </defs>
      <path d={FAR} fill="#a83fae" opacity="0.62" />
      <path d={NEAR} fill="#6a2fc0" />
      <g fill="#ffd36a">
        {LIT.map(([x, y], i) => (
          <rect key={i} x={x} y={y} width="4.5" height="7" rx="1" opacity={0.6 + (i % 3) * 0.2} />
        ))}
      </g>

      <g className={s.blaze}>
        <circle cx="150" cy="74" r="96" fill="url(#capitals-halo)" />
        <g stroke="#fff3b0" strokeLinecap="round">
          {columns(0, 12, 1).map((i) => (
            <path key={i} d={`M150 ${74 - 40 - (i % 2) * 5}V${74 - 58 - (i % 3) * 8}`} strokeWidth={i % 2 ? 2 : 3.4} transform={`rotate(${i * 30 + 15} 150 74)`} />
          ))}
        </g>
      </g>

      {/* wings */}
      <path d="M36 400V284H264V400Z" fill="url(#capitals-wall)" />
      <rect x="44" y="294" width="212" height="50" fill="#4322b0" />
      <rect className={s.rooms} x="44" y="294" width="212" height="50" fill="url(#capitals-lit)" />
      <g fill="url(#capitals-col)">
        {[...columns(44, 5, 13.2), ...columns(203.4, 5, 13.2)].map((x) => (
          <rect key={x} x={x} y="293" width="7.6" height="52" rx="3.8" />
        ))}
      </g>
      <path d="M32 275H268V287H32Z M36 342H264V351H36Z" fill="#4a29bb" />
      <path d="M32 275H268" stroke="#ffc8a0" strokeWidth="2" />
      {/* the front, with its steps */}
      <path d="M100 400V262H200V400Z" fill="url(#capitals-wall)" />
      <rect x="106" y="268" width="88" height="76" fill="#4322b0" />
      <rect className={s.rooms} x="106" y="268" width="88" height="76" fill="url(#capitals-lit)" />
      <g fill="url(#capitals-col)">
        {columns(107, 6, 15.4).map((x) => (
          <rect key={x} x={x} y="267" width="9.4" height="78" rx="4.7" />
        ))}
      </g>
      <path d="M90 266L150 235L210 266Z" fill="#6f48e6" stroke="#6f48e6" strokeWidth="3" strokeLinejoin="round" />
      <path d="M90 265L150 234.5" stroke="#ffc8a0" strokeWidth="2.2" strokeLinecap="round" />
      <path d="M112 261L150 242L188 261Z" fill="#4a29bb" />
      <path d="M90 263H210V272H90Z M86 342H214V352H86Z M76 352H224V362H76Z M66 362H234V400H66Z" fill="#5230c6" />
      <path d="M86 342.700H214M76 352.700H224M66 362.700H234" stroke="#b79bff" strokeWidth="1.5" />
      {/* the dome */}
      <rect x="108" y="206" width="84" height="32" fill="url(#capitals-dome)" />
      <g fill="#4322b0">
        {columns(114.5, 7, 11).map((x) => (
          <path key={x} d={`M${x} 236v-14a3.5 3.5 0 0 1 7 0v14Z`} />
        ))}
      </g>
      <g className={s.rooms} fill="url(#capitals-lit)">
        {columns(114.5, 7, 11).map((x) => (
          <path key={x} d={`M${x} 236v-14a3.5 3.5 0 0 1 7 0v14Z`} />
        ))}
      </g>
      <path d="M110 206C110 150 132 136 150 134C168 136 190 150 190 206Z" fill="url(#capitals-dome)" />
      <path d="M150 134C138 150 132 176 131 205M150 134V205M150 134C162 150 168 176 169 205M150 134C174 146 181 176 181 205" fill="none" stroke="#3f1fa6" strokeWidth="1.6" opacity="0.5" />
      <path d="M112 203C112 154 131 139 148 135.5" fill="none" stroke="#ffe0b8" strokeWidth="2.6" strokeLinecap="round" />
      <path d="M122 196C123 166 132 150 143 143" fill="none" stroke="#fff" strokeWidth="3.4" strokeLinecap="round" opacity="0.4" />
      <path d="M103 203H197V212H103Z" fill="#4a29bb" />
      <path d="M103 203H197" stroke="#ffc8a0" strokeWidth="1.8" />
      <rect x="140" y="116" width="20" height="20" fill="url(#capitals-dome)" />
      <path d="M137 117.500H163V113H159A9 10 0 0 0 141 113H137Z" fill="#5230c6" />
      <path d="M150 106V84" stroke="#e6d8ff" strokeWidth="3" strokeLinecap="round" />
      <g className={s.star}>
        <path d={star(150, 78, 31, 13.5)} fill="#a8480a" stroke="#a8480a" strokeWidth="2" strokeLinejoin="round" />
        <path d={star(150, 74, 31, 13.5)} fill="#ffeb8c" stroke="#fff3c4" strokeWidth="2" strokeLinejoin="round" />
        <path d={star(150, 74, 31, 13.5)} fill="url(#capitals-star)" />
      </g>
    </svg>
  );
}
