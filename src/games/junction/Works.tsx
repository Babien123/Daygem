import s from "./Junction.module.css";

/*
 * The works the gems are sorted in: cogwheels, shafts, and a belt with crates along the floor. It lies still, violet on violet, so the
 * open pipes and the gems in them are what you see. The hall is drawn in units of a square in the middle of the room, on to both sides
 * for as far as the screen is wide; the wheels behind the pipes in units of the board, 100 x 120.
 */
const r1 = (n: number) => Math.round(n * 10) / 10;

/** The rim of a cogwheel with its teeth, and its spokes, as one path with the gaps between them left open. */
function cog(r: number, teeth: number, turn: number): string {
  const at = (reach: number, a: number) => `${r1(Math.cos(a) * reach)} ${r1(Math.sin(a) * reach)}`;
  const step = (Math.PI * 2) / teeth;
  const inner = r * 0.84;
  let d = "";
  for (let i = 0; i < teeth; i++) {
    const a = turn + i * step;
    d += `${i ? "L" : "M"}${at(inner, a - step * 0.32)}L${at(r, a - step * 0.2)}L${at(r, a + step * 0.2)}L${at(inner, a + step * 0.32)}`;
  }
  d += "Z";
  // Five windows between the spokes.
  const [near, far] = [r * 0.26, r * 0.64];
  for (let i = 0; i < 5; i++) {
    const a = turn + (i / 5) * Math.PI * 2;
    const [b, c] = [a + 0.2, a + (Math.PI * 2) / 5 - 0.2];
    d += `M${at(far, b)}A${r1(far)} ${r1(far)} 0 0 1 ${at(far, c)}L${at(near, c - 0.24)}A${r1(near)} ${r1(near)} 0 0 0 ${at(near, b + 0.24)}Z`;
  }
  return d;
}

function Cog({ x, y, r, teeth, turn = 0, face, rim, shade }: { x: number; y: number; r: number; teeth: number; turn?: number; face: string; rim: string; shade: string }) {
  const d = cog(r, teeth, turn);
  return (
    <g transform={`translate(${x} ${y})`} fillRule="evenodd">
      <path d={d} fill={shade} transform={`translate(${r1(r * 0.05)} ${r1(r * 0.12)})`} />
      <path d={d} fill={face} stroke={rim} strokeWidth={r * 0.035} strokeLinejoin="round" />
      <circle r={r * 0.17} fill={shade} />
      <circle r={r * 0.09} fill={rim} />
    </g>
  );
}

/** Behind the pipes. */
export function Wheels() {
  const paint = { face: "#7b50f2", rim: "#a585ff", shade: "#5a30cc" };
  return (
    <svg className={s.wheels} viewBox="0 0 100 120" aria-hidden>
      <Cog x={13} y={24} r={15.5} teeth={16} {...paint} />
      <Cog x={30.6} y={8} r={8.6} teeth={9} turn={0.2} {...paint} />
      <Cog x={90} y={21} r={16} teeth={16} turn={0.1} {...paint} />
      <Cog x={71} y={9} r={7.6} teeth={8} turn={0.3} {...paint} />
      <Cog x={40} y={74} r={9.4} teeth={10} turn={0.16} {...paint} />
      <Cog x={7} y={62} r={10} teeth={10} turn={0.2} {...paint} />
    </svg>
  );
}

/** None where the two switches stand in front of the belt. */
const CRATES = [[-67, 19, 1], [-90, 15, 0], [-116, 18, 2], [-140, 14, 1], [167, 19, 2], [190, 15, 1], [216, 18, 0], [240, 14, 2]] as const;
const WOOD = [["#c98bff", "#a35cf0", "#ecc9ff"], ["#a88cff", "#7f5cf2", "#d9ccff"], ["#ef8ad6", "#d25cb8", "#ffc6ee"]] as const;
/** A crate of gems, stamped with the shape of what is in it. */
function Crate({ x, size, wood }: { x: number; size: number; wood: 0 | 1 | 2 }) {
  const [face, side, rim] = WOOD[wood];
  const u = size / 10;
  return (
    <g transform={`translate(${x} ${r1(87.4 - size / 2)}) scale(${u})`}>
      <rect x="-5" y="-4.6" width="10" height="9.6" rx="0.9" fill={side} />
      <rect x="-5" y="-5" width="10" height="9.2" rx="0.9" fill={face} />
      <path d="M-5 -2.6H5M-5 1.8H5" stroke={side} strokeWidth="0.5" />
      <rect x="-4.7" y="-4.7" width="9.4" height="8.6" rx="0.7" fill="none" stroke={rim} strokeWidth="0.45" />
      <path d="M0 -2.6L2.3 -0.4L0 2.4L-2.3 -0.4Z" fill={rim} />
    </g>
  );
}

/** Behind it all. */
export function Hall() {
  const paint = { face: "#8d5cf5", rim: "#bf9cff", shade: "#5f2fcf" };
  const deep = { face: "#7a49ea", rim: "#9f78ff", shade: "#5a2cc6" };
  return (
    <svg className={s.hall} viewBox="0 0 100 100" aria-hidden>
      <path d={Array.from({ length: 20 }, (_, i) => `M${-206 + i * 26} -2V84`).join("")} stroke="#a97dff" strokeWidth="0.5" opacity="0.45" />
      <Cog x={-32} y={13} r={12} teeth={13} turn={0.1} {...deep} />
      <Cog x={-84} y={56} r={17} teeth={18} turn={0.1} {...deep} />
      <Cog x={186} y={52} r={18} teeth={18} turn={0.05} {...deep} />
      <Cog x={131} y={12} r={12} teeth={13} turn={0.24} {...deep} />
      <Cog x={-55} y={4} r={17} teeth={18} {...paint} />
      <Cog x={154} y={3} r={17} teeth={18} turn={0.1} {...paint} />
      <Cog x={-84} y={16} r={13} teeth={14} turn={0.16} {...paint} />
      <Cog x={183} y={15} r={13} teeth={14} turn={0.1} {...paint} />
      <Cog x={-116} y={4} r={19} teeth={20} {...paint} />
      <Cog x={216} y={3} r={19} teeth={20} {...paint} />

      {/* Crates, and the belt they stand on. */}
      <g className={s.belt}>
        {CRATES.map(([x, size, wood]) => (
          <Crate key={x} x={x} size={size} wood={wood} />
        ))}
        <rect x="-210" y="87.4" width="520" height="8.4" rx="4.2" fill="#4a1fb0" />
        <rect x="-210" y="86.8" width="520" height="2.2" rx="1.1" fill="#b794ff" />
        {Array.from({ length: 38 }, (_, i) => (
          <g key={i} transform={`translate(${-204 + i * 13.6} 92.4)`}>
            <circle r="2.5" fill="#8d5cf5" />
            <circle r="1" fill="#d5bfff" />
          </g>
        ))}
        <rect x="-210" y="97" width="520" height="6" fill="#5a2cc6" />
      </g>
    </svg>
  );
}
