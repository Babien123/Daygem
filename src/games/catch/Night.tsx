import s from "./Catch.module.css";

/*
 * Where the gems come down: a clear night over the mountains, with a wood on both sides of the lanes, a camp on one and an observatory on
 * the other. It lies still. In units of a square in the middle of the room, on to both sides for as far as the screen is wide.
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

const STARS = (() => {
  const roll = dice(19);
  const small = Array.from({ length: 110 }, () => `M${r1(roll(-190, 290))} ${r1(roll(1, 62))}h.01`).join("");
  const big = Array.from({ length: 12 }, () => `M${r1(roll(-150, 250))} ${r1(roll(4, 44))}q0 1.5 1.5 1.5q-1.5 0 -1.5 1.5q0 -1.5 -1.5 -1.5q1.5 0 1.5 -1.5Z`).join("");
  return { small, big };
})();

/** A range of mountains: a peak at each x, its light side and its snow. */
function range(peaks: readonly (readonly [number, number, number])[], foot: number) {
  let body = "";
  let light = "";
  let snow = "";
  for (const [x, top, half] of peaks) {
    const slope = (foot - top) / half;
    const down = (foot - top) * 0.26;
    body += `M${x - half} ${foot}L${x} ${top}L${x + half} ${foot}Z`;
    light += `M${x - half} ${foot}L${x} ${top}L${r1(x - half * 0.12)} ${r1(top + (foot - top) * 0.44)}L${r1(x + half * 0.1)} ${r1(top + (foot - top) * 0.7)}L${r1(x - half * 0.14)} ${foot}Z`;
    const w = down / slope;
    snow += `M${x} ${top}L${r1(x + w)} ${r1(top + down)}L${r1(x + w * 0.45)} ${r1(top + down * 0.74)}L${r1(x + w * 0.08)} ${r1(top + down * 1.16)}L${r1(x - w * 0.4)} ${r1(top + down * 0.78)}L${r1(x - w)} ${r1(top + down)}Z`;
  }
  return { body, light, snow };
}
const FAR = range([[-168, 40, 40], [-122, 30, 46], [-74, 37, 38], [-30, 27, 48], [22, 39, 36], [66, 31, 44], [116, 24, 52], [166, 38, 38], [212, 29, 46], [262, 39, 40]], 84);
const NEAR = range([[-150, 56, 34], [-98, 50, 42], [-52, 57, 32], [-8, 52, 34], [50, 60, 34], [104, 54, 36], [148, 49, 42], [198, 56, 34], [244, 50, 40]], 94);

/** A fir: three skirts, one light from the left. */
function fir(x: number, foot: number, h: number) {
  const w = h * 0.34;
  let body = `M${r1(x - h * 0.035)} ${r1(foot + 1)}V${r1(foot - h * 0.2)}H${r1(x + h * 0.035)}V${r1(foot + 1)}Z`;
  let light = "";
  for (const [low, high, wide] of [[0.12, 0.56, 1], [0.36, 0.8, 0.76], [0.6, 1.02, 0.5]] as const) {
    body += `M${r1(x - w * wide)} ${r1(foot - h * low)}L${r1(x)} ${r1(foot - h * high)}L${r1(x + w * wide)} ${r1(foot - h * low)}Q${r1(x)} ${r1(foot - h * low + h * 0.05)} ${r1(x - w * wide)} ${r1(foot - h * low)}Z`;
    light += `M${r1(x - w * wide)} ${r1(foot - h * low)}L${r1(x)} ${r1(foot - h * high)}L${r1(x - w * wide * 0.1)} ${r1(foot - h * low + h * 0.024)}Q${r1(x - w * wide * 0.5)} ${r1(foot - h * low + h * 0.03)} ${r1(x - w * wide)} ${r1(foot - h * low)}Z`;
  }
  return { body, light };
}
const WOOD = (() => {
  const roll = dice(53);
  const rows = [{ foot: 88, from: 6, tall: [15, 24], step: [5, 9], color: "#3b4be0", light: "#5a78f5" }, { foot: 98, from: 26, tall: [24, 38], step: [8, 14], color: "#2a37bd", light: "#3f62e8" }] as const;
  return rows.map(({ foot, from, tall, step, color, light }) => {
    const wood = { body: "", light: "", color, tint: light };
    for (const side of [-1, 1])
      for (let out = from; out < 190; out += roll(step[0], step[1])) {
        const tree = fir(50 + side * (50 + out), foot + roll(-1, 2), roll(tall[0], tall[1]) * Math.min(1, 0.55 + out / 70));
        wood.body += tree.body;
        wood.light += tree.light;
      }
    return wood;
  });
})();

/** Far off, right across: small, and hardly darker than the hill they stand on. */
const TREELINE = (() => {
  const roll = dice(7);
  let d = "";
  for (let x = -20; x < 122; x += roll(2.6, 6.4)) d += fir(x, 85.6 + roll(-0.4, 0.6), roll(4.4, 9)).body;
  return d;
})();

export function Night() {
  return (
    <>
      <svg className={s.night} viewBox="0 0 100 100" aria-hidden>
        <path d={STARS.small} stroke="#ffffff" strokeWidth="0.6" strokeLinecap="round" opacity="0.75" />
        <path d={STARS.big} fill="#dfe4ff" />
        <path d={FAR.body} fill="#6a62ee" />
        <path d={FAR.light} fill="#8a84fb" />
        <path d={FAR.snow} fill="#c8c9ff" />
        <path d={NEAR.body} fill="#5047dc" />
        <path d={NEAR.light} fill="#6a66f2" />
        <path d={NEAR.snow} fill="#b0b2ff" />
        <path d={TREELINE} fill="#463ed2" />
        <path d="M-200 86Q-120 78 -50 85T90 84T220 82T300 86V102H-200Z" fill="#4038c8" />

        {/* A wood, with a camp and an observatory at the edge of it. */}
        <path d={WOOD[0]!.body} fill={WOOD[0]!.color} />
        <path d={WOOD[0]!.light} fill={WOOD[0]!.tint} />
        <path d={WOOD[1]!.body} fill={WOOD[1]!.color} />
        <path d={WOOD[1]!.light} fill={WOOD[1]!.tint} />
        <path d="M-200 97Q-110 90 -30 96T130 96T300 95V104H-200Z" fill="#3129b0" />
      </svg>
      {/* These stand a fixed way in from the edge, so a wide screen never cuts one in half. */}
      <svg className={`${s.side} ${s.west}`} viewBox="0 0 40 100" aria-hidden>
        <g transform="translate(18 17)">
          <circle r="13" fill="#c9ccff" opacity="0.14" />
          <circle r="8.6" fill="#e3e4ff" />
          <path d="M-3 -4.6a1.9 1.9 0 1 1 .01 0ZM3.4 1.6a2.4 2.4 0 1 1 .01 0ZM-3.4 4.6a1.2 1.2 0 1 1 .01 0Z" fill="#b4b8f6" />
        </g>
        <g transform="translate(15 99)">
          <ellipse cx="1" cy="0" rx="19" ry="4.4" fill="#ff9a86" opacity="0.32" />
          <ellipse cx="1" cy="0" rx="13" ry="2.8" fill="#ffc861" opacity="0.4" />
          <path d="M-9 0L0 -13L11 0Z" fill="#ff8f7a" />
          <path d="M-9 0L0 -13L-1 0Z" fill="#ffb59c" />
          <path d="M2.4 0L0 -13L6.8 0Z" fill="#ffdf9a" />
          <path d="M0 -13L-1.2 -15.4M0 -13L1.2 -15.4" stroke="#ffb59c" strokeWidth="0.8" strokeLinecap="round" />
        </g>
      </svg>
      <svg className={`${s.side} ${s.east}`} viewBox="0 0 40 100" aria-hidden>
        <path d="M-16 99Q23 84 60 97V104H-16Z" fill="#3129b0" />
        <g transform="translate(23 88.6) scale(0.86)">
          <path d="M-9 4V-9H9V4Z" fill="#8f86ff" />
          <path d="M-9 4V-9H-2V4Z" fill="#b3adff" />
          <path d="M-11 -8.4A11 11 0 0 1 11 -8.4Z" fill="#7a6cf5" />
          <path d="M-11 -8.4A11 11 0 0 1 -2.6 -19.1L1 -8.4Z" fill="#a79bff" />
          <path d="M-4.6 -18.2L-1.4 -19.3L2.8 -8.4H-0.8Z" fill="#3f35c4" />
          <path d="M-2.2 -12.6L-9.4 -24.6L-6 -26.6L1.4 -14.6Z" fill="#d9d6ff" />
          <path d="M-9.4 -24.6L-6 -26.6L-4.8 -24.6L-8.2 -22.6Z" fill="#8f86ff" />
          <path d="M-12 -8.6H12V-6.4H-12Z" fill="#d9d6ff" />
          <rect x="3" y="-3.6" width="3.4" height="4.4" rx="1.6" fill="#ffd98a" />
        </g>
      </svg>
    </>
  );
}
