import type { ReactNode } from "react";
import s from "./Tether.module.css";

/*
 * The cabin of a little submarine, and the field is its sonar screen: plates with rivets, portholes with the sea outside, dials, pipes
 * and a valve. It lies still, in the colours of the room; gold belongs to the orb. In units of the screen, 100 x 100, and nothing is cut
 * at its edge: a wide window shows the walls on both sides (Wall), a phone the ones above and below.
 */
const r1 = (n: number) => Math.round(n * 10) / 10;
const DARK = "#0a6f7c";

function Pipe({ d, r = 3.2 }: { d: string; r?: number }) {
  return (
    <g fill="none" strokeLinejoin="round">
      <path d={d} stroke={DARK} strokeWidth={r * 2} transform="translate(0.8 1.4)" />
      <path d={d} stroke="#12868f" strokeWidth={r * 2} />
      <path d={d} stroke="#25b9b8" strokeWidth={r * 1.3} transform={`translate(${-r * 0.2} ${-r * 0.2})`} />
      <path d={d} stroke="#8cf0e4" strokeWidth={r * 0.3} transform={`translate(${-r * 0.46} ${-r * 0.46})`} />
    </g>
  );
}

/** A collar where two pipes are bolted together. */
const Collar = ({ x, y, flat }: { x: number; y: number; flat?: boolean }) => (
  <g transform={`translate(${x} ${y})${flat ? " rotate(90)" : ""}`}>
    <rect x="-5" y="-2" width="10" height="4.6" rx="1.2" fill={DARK} />
    <rect x="-5" y="-2.4" width="10" height="4" rx="1.2" fill="#3ccfc8" />
    <path d="M-4 -1.4H4" stroke="#a5f7ec" strokeWidth="0.7" strokeLinecap="round" />
  </g>
);

const FISH = [
  ["#ff7fb0", "#ffb3d2"],
  ["#a98bff", "#d3c4ff"],
  ["#ff8f73", "#ffc4b0"],
] as const;
/** A fish that looks to the right; a minus turns it round. */
function Fish({ x, y, size, kind }: { x: number; y: number; size: number; kind: number }) {
  const [body, belly] = FISH[kind % 3]!;
  return (
    <g transform={`translate(${x} ${y}) scale(${size} ${Math.abs(size)})`}>
      <path d="M-5 0L-10 -4.4Q-8.6 0 -10 4.4Z" fill={body} />
      <path d="M-7 0Q-1 -6.4 7 0Q-1 6.4 -7 0Z" fill={body} />
      <path d="M-4 2Q1 5.2 7 0Q1 1.8 -4 2Z" fill={belly} />
      <circle cx="3.6" cy="-0.9" r="0.95" fill="#ffffff" />
      <circle cx="3.9" cy="-0.9" r="0.5" fill="#1b3f9c" />
    </g>
  );
}

/** A round window in a ring of bolts. What swims outside is drawn round its middle and cut to the glass. */
function Porthole({ x, y, r, children }: { x: number; y: number; r: number; children: ReactNode }) {
  const id = `tether-glass-${r1(r * 10)}`;
  return (
    <g transform={`translate(${x} ${y})`}>
      <clipPath id={id}>
        <circle r={r} />
      </clipPath>
      <circle cx={r * 0.04} cy={r * 0.09} r={r * 1.3} fill={DARK} />
      <circle r={r * 1.28} fill="#1aa3a6" />
      <circle r={r * 1.28} fill="none" stroke="#7debe0" strokeWidth={r * 0.045} />
      <circle r={r * 1.05} fill={DARK} />
      {Array.from({ length: 10 }, (_, i) => {
        const a = ((i + 0.5) / 10) * Math.PI * 2;
        return (
          <g key={i} transform={`translate(${r1(Math.cos(a) * r * 1.165)} ${r1(Math.sin(a) * r * 1.165)})`}>
            <circle cy={r * 0.02} r={r * 0.06} fill={DARK} />
            <circle r={r * 0.055} fill="#8cf0e4" />
          </g>
        );
      })}
      <g clipPath={`url(#${id})`}>
        <rect x={-r} y={-r} width={r * 2} height={r * 2} fill="#2a63e6" />
        <circle cy={-r * 0.9} r={r * 1.4} fill="#3b7cf4" />
        <circle cy={-r * 1.1} r={r * 0.95} fill="#5a9cff" />
        <path d={`M${-r * 0.5} ${-r}L${-r * 1.1} ${r}H${-r * 0.5}L${-r * 0.1} ${-r}ZM${r * 0.2} ${-r}L${r * 0.1} ${r}H${r * 0.8}L${r * 0.55} ${-r}Z`} fill="#a9d2ff" opacity="0.22" />
        {children}
        <path d={`M${-r * 0.78} ${-r * 0.2}A${r * 0.82} ${r * 0.82} 0 0 1 ${-r * 0.2} ${-r * 0.78}`} fill="none" stroke="#ffffff" strokeWidth={r * 0.09} strokeLinecap="round" opacity="0.75" />
      </g>
    </g>
  );
}

function Dial({ x, y, r, at, needle }: { x: number; y: number; r: number; at: number; needle: string }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <circle cx={r * 0.05} cy={r * 0.14} r={r * 1.08} fill={DARK} />
      <circle r={r * 1.06} fill="#3ccfc8" />
      <circle r={r * 0.88} fill="#0b7683" />
      <circle r={r * 0.68} fill="none" stroke="#9ff3e8" strokeWidth={r * 0.14} strokeDasharray={`${r * 0.07} ${r * 0.32}`} transform="rotate(135)" />
      <path d={`M0 ${r * 0.14}L${r * 0.62} 0L0 ${-r * 0.14}Z`} fill={needle} transform={`rotate(${at})`} />
      <circle r={r * 0.17} fill="#d9fff8" />
    </g>
  );
}

function Valve({ x, y, r }: { x: number; y: number; r: number }) {
  const spokes = [0, 60, 120].map((a) => `M${r1(Math.cos((a * Math.PI) / 180) * r)} ${r1(Math.sin((a * Math.PI) / 180) * r)}L${r1(-Math.cos((a * Math.PI) / 180) * r)} ${r1(-Math.sin((a * Math.PI) / 180) * r)}`).join("");
  return (
    <g transform={`translate(${x} ${y})`} fill="none">
      <g stroke={DARK} transform="translate(0.8 1.6)">
        <circle r={r} strokeWidth={r * 0.36} />
        <path d={spokes} strokeWidth={r * 0.22} />
      </g>
      <path d={spokes} stroke="#e4577c" strokeWidth={r * 0.22} />
      <circle r={r} stroke="#e4577c" strokeWidth={r * 0.36} />
      <circle r={r * 1.06} stroke="#ffa0b6" strokeWidth={r * 0.1} />
      <circle r={r * 0.28} fill="#ffa0b6" />
    </g>
  );
}

const Bubbles = ({ at }: { at: readonly (readonly [number, number, number])[] }) => (
  <g fill="none" stroke="#cfe4ff" strokeWidth="0.6">
    {at.map(([x, y, r]) => (
      <circle key={`${x},${y}`} cx={x} cy={y} r={r} />
    ))}
  </g>
);
/** Weed that grows up from under the window. */
const Weed = ({ x, y, h, color }: { x: number; y: number; h: number; color: string }) => (
  <path d={`M${x} ${y}q${-h * 0.2} ${-h * 0.25} 0 ${-h * 0.5}t0 ${-h * 0.5}`} fill="none" stroke={color} strokeWidth={h * 0.14} strokeLinecap="round" />
);

const LAMPS = ["#ff8fa8", "#8fb4ff", "#9cf5c4", "#c4b0ff"] as const;

export function Cabin() {
  return (
    <svg className={s.cabin} viewBox="0 0 100 100" aria-hidden>
      {/* The plates of the hull, and their rivets. */}
      <g fill="none">
        <path d="M-122 -60V160M-58 -60V160M158 -60V160M222 -60V160M-240 -12H340M-240 112H340" stroke={DARK} strokeWidth="1.6" />
        <path d="M-121 -60V160M-57 -60V160M159 -60V160M223 -60V160M-240 -11H340M-240 113H340" stroke="#4fd6cf" strokeWidth="0.7" />
        <path d="M-126.6 -58V160M-117.4 -58V160M-62.6 -58V160M-53.4 -58V160M153.4 -58V160M162.6 -58V160M217.4 -58V160M226.6 -58V160M-238 -16.6H340M-238 -7.4H340M-238 107.4H340M-238 116.6H340" stroke="#5fdcd4" strokeWidth="1.7" strokeLinecap="round" strokeDasharray="0.1 9.3" />
      </g>

      {/* Above and below, for a phone. */}
      <Pipe d="M-60 -21.4H18" r={2.2} />
      <Collar x={5} y={-21.4} flat />
      <Porthole x={34} y={-21.4} r={7.4}>
        <Fish x={-0.4} y={0.4} size={0.5} kind={0} />
      </Porthole>
      <Porthole x={58} y={-21.4} r={7.4}>
        <Fish x={0} y={-0.4} size={-0.46} kind={1} />
        <Weed x={3.6} y={8} h={7} color="#38c7b0" />
      </Porthole>
      <Pipe d="M74 -21.4H160" r={2.2} />
      <Valve x={84} y={-21.4} r={4.8} />
      <Dial x={13} y={122.4} r={7.4} at={-60} needle="#ff8fa8" />
      <Dial x={32} y={122.4} r={7.4} at={-128} needle="#b9a4ff" />
      {LAMPS.map((color, i) => (
        <g key={color}>
          <rect x={48 + i * 10.4} y="119.4" width="7.4" height="7.4" rx="2" fill={DARK} />
          <rect x={48 + i * 10.4} y="118.6" width="7.4" height="6.6" rx="2" fill={color} />
        </g>
      ))}

      {/* The frame round the screen. */}
      <rect x="-4.6" y="-3.6" width="110" height="110" rx="9" fill={DARK} />
      <rect x="-5" y="-5" width="110" height="110" rx="9" fill="#1fb0b0" />
      <rect x="-4.4" y="-4.4" width="108.8" height="108.8" rx="8.4" fill="none" stroke="#9af5ea" strokeWidth="0.9" />
      <rect x="-1.4" y="-1.4" width="102.8" height="102.8" rx="6" fill={DARK} />
      {[[-1.9, -1.9], [101.9, -1.9], [-1.9, 101.9], [101.9, 101.9]].map(([x, y]) => (
        <circle key={`${x},${y}`} cx={x} cy={y} r="1.2" fill="#c9fff6" />
      ))}
    </svg>
  );
}

/**
 * What hangs on the wall beside the screen: a big window, dials, pipes and a row of lamps, and on the right a valve too. In the same
 * units, but it shrinks to fit the wall, so no window is cut in half on a screen where the wall is narrow.
 */
export function Wall({ side }: { side: "west" | "east" }) {
  return side === "west" ? (
    <svg className={`${s.wall} ${s.west}`} viewBox="-83 -6.5 77 113" aria-hidden>
      <Pipe d="M-14 -140V18Q-14 28 -24 28" r={2.6} />
      <Pipe d="M-96 -140V230" r={3.4} />
      <Collar x={-96} y={12} />
      <Collar x={-96} y={74} />
      <Porthole x={-49} y={36} r={23.6}>
        <Weed x={-13} y={26} h={22} color="#7c5cf0" />
        <Weed x={-7} y={26} h={15} color="#38c7b0" />
        <Weed x={15} y={26} h={17} color="#38c7b0" />
        <Fish x={3} y={-2} size={1.15} kind={0} />
        <Fish x={-9} y={-13} size={0.6} kind={1} />
        <Bubbles at={[[14, -8, 1.6], [16.5, -13, 1], [13.6, -17, 0.8]]} />
      </Porthole>
      <Dial x={-70} y={87} r={8.6} at={-52} needle="#ff8fa8" />
      <Dial x={-47} y={87} r={8.6} at={-118} needle="#b9a4ff" />
      {LAMPS.slice(0, 3).map((color, i) => (
        <g key={color}>
          <rect x={-32.6 + i * 9} y="83.2" width="6.6" height="8.6" rx="2" fill={DARK} />
          <rect x={-32.6 + i * 9} y="82.4" width="6.6" height="7.8" rx="2" fill={color} />
        </g>
      ))}
    </svg>
  ) : (
    <svg className={`${s.wall} ${s.east}`} viewBox="106 -6.5 77 113" aria-hidden>
      <Pipe d="M196 -140V230" r={3.4} />
      <Pipe d="M196 86H166Q156 86 156 76V-140" r={2.6} />
      <Collar x={196} y={30} />
      <Collar x={176} y={86} flat />
      <Valve x={196} y={58} r={9} />
      <Porthole x={132} y={64} r={17}>
        <Weed x={8} y={18} h={16} color="#7c5cf0" />
        <Weed x={-9} y={18} h={11} color="#38c7b0" />
        <Fish x={-1} y={0} size={-0.95} kind={2} />
        <Bubbles at={[[-9.6, -5, 1.2], [-11, -8.6, 0.8]]} />
      </Porthole>
      <Dial x={125} y={18} r={11} at={-70} needle="#ff8fa8" />
      {LAMPS.map((color, i) => (
        <g key={color}>
          <rect x={112 + i * 9} y="36.8" width="6.6" height="5.4" rx="1.8" fill={DARK} />
          <rect x={112 + i * 9} y="36" width="6.6" height="4.8" rx="1.8" fill={color} />
        </g>
      ))}
      <Porthole x={170.6} y={27} r={7.9}>
        <Fish x={0} y={0.8} size={0.5} kind={1} />
        <Bubbles at={[[4.4, -3.4, 0.7]]} />
      </Porthole>
    </svg>
  );
}
