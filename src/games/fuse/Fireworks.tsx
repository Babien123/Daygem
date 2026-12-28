import s from "./Fuse.module.css";

/*
 * The night the bombs are for: a town by the water, fireworks caught in the air and rockets waiting for their turn. It lies still. Gold
 * and green are left to the fuses. In units of a square in the middle of the room, on to both sides for as far as the screen is wide.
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

/** One shell, just burst: two rings of rays, each with a spark at its end that has begun to fall. */
function Shell({ x, y, r, outer, inner }: { x: number; y: number; r: number; outer: string; inner: string }) {
  const ring = (n: number, from: number, to: number, turn: number) => {
    let rays = "";
    let sparks = "";
    for (let i = 0; i < n; i++) {
      const a = turn + (i / n) * Math.PI * 2;
      const [c, d] = [Math.cos(a), Math.sin(a)];
      rays += `M${r1(c * from)} ${r1(d * from)}Q${r1(c * to * 0.7)} ${r1(d * to * 0.7 - to * 0.03)} ${r1(c * to)} ${r1(d * to + to * 0.07)}`;
      sparks += `M${r1(c * to * 1.12)} ${r1(d * to * 1.12 + to * 0.1)}h.01`;
    }
    return { rays, sparks };
  };
  const big = ring(18, r * 0.42, r * 0.9, 0.1);
  const small = ring(12, r * 0.16, r * 0.5, 0.3);
  return (
    <g transform={`translate(${x} ${y})`} fill="none" strokeLinecap="round">
      <circle r={r * 1.25} fill={outer} opacity="0.13" />
      <circle r={r * 0.8} fill={outer} opacity="0.16" />
      <path d={big.rays} stroke={outer} strokeWidth={r * 0.05} />
      <path d={big.sparks} stroke="#ffffff" strokeWidth={r * 0.085} />
      <path d={small.rays} stroke={inner} strokeWidth={r * 0.05} />
      <path d={small.sparks} stroke={inner} strokeWidth={r * 0.1} />
    </g>
  );
}

const TOWN = (() => {
  const roll = dice(23);
  let back = "";
  let front = "";
  let windows = "";
  for (let x = -190; x < 290; ) {
    const w = roll(9, 15);
    const h = roll(14, 30);
    back += roll(0, 1) < 0.4 ? `M${r1(x)} 92V${r1(92 - h)}L${r1(x + w / 2)} ${r1(86 - h)}L${r1(x + w)} ${r1(92 - h)}V92Z` : `M${r1(x)} 92V${r1(92 - h)}H${r1(x + w)}V92Z`;
    x += w * 0.94;
  }
  for (let x = -194; x < 290; ) {
    const w = roll(10, 17);
    const h = roll(8, 20);
    const kind = roll(0, 1);
    front += kind < 0.34 ? `M${r1(x)} 92V${r1(92 - h)}L${r1(x + w / 2)} ${r1(85 - h)}L${r1(x + w)} ${r1(92 - h)}V92Z` : kind < 0.5 ? `M${r1(x)} 92V${r1(92 - h)}a${r1(w / 2)} ${r1(w / 2)} 0 0 1 ${r1(w)} 0V92Z` : `M${r1(x)} 92V${r1(92 - h)}H${r1(x + w)}V92Z`;
    for (let u = x + 2.4; u < x + w - 2.6; u += 3.6) for (let v = 95 - h; v < 89; v += 4.4) if (roll(0, 1) < 0.5) windows += `M${r1(u)} ${r1(v)}h1.6v2h-1.6Z`;
    x += w;
  }
  return { back, front, windows };
})();
const STARS = (() => {
  const roll = dice(71);
  return Array.from({ length: 60 }, () => `M${r1(roll(-190, 290))} ${r1(roll(2, 60))}h.01`).join("");
})();

/** A rocket on its stick, leaning a little. */
const Rocket = ({ x, h, turn, body, band }: { x: number; h: number; turn: number; body: string; band: string }) => (
  <g transform={`translate(${x} 100) rotate(${turn})`}>
    <path d="M0 4V-18" stroke="#c7a0f2" strokeWidth="1.5" />
    <path d={`M-4.4 -15H4.4V${-15 - h}H-4.4Z`} fill={body} />
    <path d={`M-4.4 ${-19 - h * 0.15}L4.4 ${-23 - h * 0.15}V${-27 - h * 0.15}L-4.4 ${-23 - h * 0.15}ZM-4.4 ${-18 - h * 0.55}L4.4 ${-22 - h * 0.55}V${-26 - h * 0.55}L-4.4 ${-22 - h * 0.55}Z`} fill={band} />
    <path d={`M-4.4 -15H-2.2V${-15 - h}H-4.4Z`} fill="#ffffff" opacity="0.4" />
    <path d={`M-6.4 ${-14.6 - h}L0 ${-26 - h}L6.4 ${-14.6 - h}Z`} fill={band} />
    <path d={`M-6.4 ${-14.6 - h}L0 ${-26 - h}L-1.6 ${-14.6 - h}Z`} fill="#ffffff" opacity="0.35" />
  </g>
);

export function Fireworks() {
  return (
    <>
      <svg className={s.night} viewBox="0 0 100 100" aria-hidden>
        <path d={STARS} stroke="#ffffff" strokeWidth="0.55" strokeLinecap="round" opacity="0.8" />
        <Shell x={-98} y={34} r={17} outer="#a99bff" inner="#ff9ed4" />
        <Shell x={196} y={40} r={16} outer="#ff86c8" inner="#c9b4ff" />
        <path d={TOWN.back} fill="#5a4ff0" />
        <path d={TOWN.front} fill="#4337d6" />
        <path d={TOWN.windows} fill="#ffc9ea" opacity="0.85" />
        <rect x="-190" y="91.6" width="480" height="12" fill="#3529b4" />
        <path d="M-190 91.8H290" stroke="#8f88ff" strokeWidth="0.7" />
      </svg>
      {/* These stand a fixed way in from the edge, so a wide screen never cuts one in half. */}
      <svg className={`${s.show} ${s.west}`} viewBox="0 0 50 100" aria-hidden>
        <Shell x={19} y={28} r={19} outer="#ff86c8" inner="#c9b4ff" />
        <Shell x={41} y={58} r={10} outer="#7fd6ff" inner="#ffffff" />
        <Rocket x={8} h={17} turn={-4} body="#ff8cc4" band="#f0498f" />
        <Rocket x={21} h={23} turn={1} body="#e9e2ff" band="#8a6cf5" />
        <Rocket x={35} h={15} turn={6} body="#8fd8ff" band="#2f8cf0" />
      </svg>
      <svg className={`${s.show} ${s.east}`} viewBox="0 0 50 100" aria-hidden>
        <Shell x={31} y={24} r={18} outer="#8fc8ff" inner="#ff9ed4" />
        <Shell x={10} y={56} r={11} outer="#d59bff" inner="#ffffff" />
        <Rocket x={15} h={15} turn={-6} body="#e9e2ff" band="#8a6cf5" />
        <Rocket x={29} h={23} turn={-1} body="#8fd8ff" band="#2f8cf0" />
        <Rocket x={42} h={17} turn={4} body="#ff8cc4" band="#f0498f" />
      </svg>
    </>
  );
}
