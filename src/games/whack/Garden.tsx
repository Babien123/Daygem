import { memo } from "react";
import s from "./Whack.module.css";

/*
 * The garden the lawn lies in: hills, trees, a fence and a hedge behind it, bushes and flowers on both sides. It lies still, a little
 * paler than the lawn, so what comes up out of the holes is all that moves. Drawn from the middle of the lawn's far edge, 19 units below
 * the top of the board, and on to both sides for as far as the screen is wide.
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

/** A round of soft lobes: the top of a tree, or a bush. */
function puff(x: number, y: number, r: number, turn: number): string {
  const n = 8;
  const at = (i: number) => `${r1(x + Math.cos(turn + (i / n) * Math.PI * 2) * r * 0.86)} ${r1(y + Math.sin(turn + (i / n) * Math.PI * 2) * r * 0.86)}`;
  const lobe = r1(r * 0.4);
  let d = `M${at(0)}`;
  for (let i = 1; i <= n; i++) d += `A${lobe} ${lobe} 0 0 1 ${at(i)}`;
  return `${d}Z`;
}

const LEAVES = [
  ["#0f9a7c", "#2cc398", "#8df0c4"],
  ["#2aa54f", "#58cf6a", "#b4f29a"],
  ["#d9579b", "#f98cc0", "#ffc4df"],
  ["#1b8fa0", "#3fc0c4", "#9cecdf"],
] as const;

function Puff({ x, y, r, kind }: { x: number; y: number; r: number; kind: number }) {
  const [edge, leaf, light] = LEAVES[kind % 4]!;
  return (
    <>
      <path d={puff(x, y, r, kind)} fill={edge} />
      <path d={puff(x - r * 0.14, y - r * 0.18, r * 0.76, kind + 0.4)} fill={leaf} />
      <path d={puff(x - r * 0.3, y - r * 0.38, r * 0.38, kind)} fill={light} />
    </>
  );
}

const Tree = ({ x, y, r, kind }: { x: number; y: number; r: number; kind: number }) => (
  <>
    <path d={`M${x - r * 0.13} ${y}L${x - r * 0.09} ${y - r * 1.6}H${x + r * 0.09}L${x + r * 0.13} ${y}Z`} fill="#9a5a5e" />
    <Puff x={x} y={y - r * 1.75} r={r} kind={kind} />
  </>
);

const PETALS = ["#ff8fc4", "#ffffff", "#ffd766", "#c3a4ff", "#ff8a7a"] as const;
/** A flower on its stalk, seen from the front. */
const Flower = ({ x, y, r, kind }: { x: number; y: number; r: number; kind: number }) => (
  <g transform={`translate(${r1(x)} ${r1(y)}) scale(${r1(r * 10) / 10})`}>
    <path d="M0 0Q0.3 2.2 0 4.4M0 3.2Q1.2 2.9 1.5 1.9M0 3.6Q-1.2 3.3 -1.5 2.3" fill="none" stroke="#0f8a5c" strokeWidth="0.42" strokeLinecap="round" />
    <path d={puff(0, 0, 1.35, kind)} fill={PETALS[kind % 5]} />
    <circle r="0.52" fill={kind % 5 === 2 ? "#e8791e" : "#ffc23c"} />
  </g>
);

const REACH = 260;
const wavy = (y: number, swing: number, pace: number, phase: number, floor: number) => {
  let d = `M${-REACH} ${floor}`;
  for (let x = -REACH; x <= REACH; x += 6) d += `L${x} ${r1(y - Math.sin(x / pace + phase) * swing - Math.sin(x / (pace * 0.43) + phase * 2) * swing * 0.35)}`;
  return `${d}L${REACH} ${floor}Z`;
};

const TREES = (() => {
  const roll = dice(29);
  const all = [];
  for (let x = -REACH; x < REACH; x += roll(8, 15)) all.push({ x: r1(x), r: r1(roll(3.4, 5.6)), kind: Math.floor(roll(0, 4)) });
  return all;
})();
const HEDGE = Array.from({ length: 66 }, (_, i) => puff((i - 32.5) * 8, 0.6 + (i % 3) * 0.4, 5.2, i)).join("");
const HEDGE_LIGHT = Array.from({ length: 66 }, (_, i) => puff((i - 32.5) * 8 - 0.8, -0.9 + (i % 3) * 0.4, 3.4, i + 0.5)).join("");
const PICKETS = Array.from({ length: 131 }, (_, i) => `M${r1((i - 65) * 4 - 1.1)} 0.6V-7.4L${r1((i - 65) * 4)} -9L${r1((i - 65) * 4 + 1.1)} -7.4V0.6Z`).join("");

/** What grows beside the lawn: how far down the side it stands (0 is the far edge, 1 the near one), how far out, how big. */
const BESIDE = (() => {
  const roll = dice(83);
  const all = [];
  for (let down = 0.1; down < 1.12; down += 0.085)
    for (let out = roll(5, 9); out < 150; out += roll(9, 17)) {
      const what = roll(0, 1);
      all.push({ down: down + roll(-0.03, 0.03), out, side: 1, what, kind: Math.floor(roll(0, 20)), size: roll(0.8, 1.2) });
      all.push({ down: down + roll(-0.03, 0.03), out: out + roll(-3, 3), side: -1, what: roll(0, 1), kind: Math.floor(roll(0, 20)), size: roll(0.8, 1.2) });
    }
  return all.sort((a, b) => a.down - b.down);
})();

/** And in front of it, where a phone shows more ground. */
const FRONT = (() => {
  const roll = dice(57);
  return Array.from({ length: 34 }, (_, i) => ({ x: (i - 16.5) * 6.4 + roll(-1.5, 1.5), low: roll(0, 1), kind: Math.floor(roll(0, 20)), bush: roll(0, 1) < 0.24 }));
})();

/** `w`: how wide the lawn is along its near edge, `top` and `near`: how far down its far and near edge lie, all in px. */
export const Garden = memo(function Garden({ w, h, top, near }: { w: number; h: number; top: number; near: number }) {
  const u = top / 19;
  const deep = (near - top) / u;
  const half = w / 2 / u;
  return (
    <svg className={s.garden} width={w} height={h} viewBox={`0 0 ${w} ${h}`} aria-hidden>
      <g transform={`translate(${w / 2} ${top}) scale(${u})`}>
        <circle cx="44" cy="-13" r="8.5" fill="#fff3b8" opacity="0.28" />
        <circle cx="44" cy="-13" r="5.6" fill="#fff0a6" />
        <g fill="#eafff4" opacity="0.7">
          {[[-64, -14.4, 0.8], [-12, -14, 0.62], [78, -14.6, 0.86], [128, -14, 0.7], [-106, -14.6, 0.72], [-22, -25, 1], [24, -33, 0.8]].map(([x, y, size]) => (
            <path key={x} d="M-8 2.6a2.6 2.6 0 0 1 1.2 -5a4 4 0 0 1 7.4 -1.4a3.2 3.2 0 0 1 5.4 1.8a2.4 2.4 0 0 1 0.8 4.6Z" transform={`translate(${x} ${y}) scale(${size})`} />
          ))}
        </g>
        <path d={wavy(-9, 3.6, 37, 1, 10)} fill="#5fd9a4" />
        <path d={wavy(-5.6, 2.4, 25, 3.4, 10)} fill="#3cc48a" />
        {TREES.map(({ x, r, kind }) => (
          <Tree key={x} x={x} y={-1} r={r} kind={kind} />
        ))}
        <path d={PICKETS} fill="#b9f5d8" />
        <path d={`M${-REACH} -5.6H${REACH}M${-REACH} -2.4H${REACH}`} stroke="#8fe3bd" strokeWidth="0.9" />
        <path d={HEDGE} fill="#0f8f68" />
        <path d={HEDGE_LIGHT} fill="#23b583" />
        <rect x={-REACH} y="0.4" width={REACH * 2} height="240" fill="#18a272" />
        <path d={wavy(5, 0.5, 9, 0, 240)} fill="#159466" />
        <path d={wavy(deep * 0.34, 0.8, 13, 2, 240)} fill="#128a5e" />
        <path d={wavy(deep * 0.7, 1, 17, 4, 240)} fill="#0f7e56" />
        {BESIDE.map(({ down, out, side, what, kind, size }, i) => {
          const near01 = 0.62 + down * 0.5;
          const x = side * (half * (0.7 + 0.3 * down) + out * near01);
          const y = deep * down;
          const r = size * near01;
          return what < 0.3 ? <Puff key={i} x={r1(x)} y={r1(y - 2.4 * r)} r={r1(4.4 * r)} kind={kind % 5 === 4 ? 2 : kind % 2} /> : what < 0.86 ? <Flower key={i} x={x} y={y - 4 * r} r={r * 1.25} kind={kind} /> : null;
        })}
        {FRONT.map(({ x, low, kind, bush }, i) =>
          bush ? <Puff key={i} x={r1(x)} y={r1(deep + 13 + low * 3)} r={4.6} kind={kind % 3} /> : <Flower key={i} x={x} y={deep + 9.4 + low * 5} r={1.35} kind={kind} />,
        )}
      </g>
    </svg>
  );
});
