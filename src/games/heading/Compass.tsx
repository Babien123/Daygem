import { type CSSProperties, type Ref, type SVGProps, useId } from "react";
import s from "./Compass.module.css";

const C = 120;
const RING = 104;
const FACE = 89;

/** A point at heading b (0 = up, clockwise), r out from the middle. */
const at = (b: number, r: number): [number, number] => [C + Math.sin((b * Math.PI) / 180) * r, C - Math.cos((b * Math.PI) / 180) * r];
const xy = (b: number, r: number) => at(b, r).map((v) => v.toFixed(2)).join(" ");

/** An arc between two headings, the short way round. */
function arc(a: number, b: number, r: number) {
  const d = ((((b - a) % 360) + 540) % 360) - 180;
  return `M${xy(a, r)}A${r} ${r} 0 0 ${d > 0 ? 1 : 0} ${xy(a + d, r)}`;
}

/** The eight-pointed star on the face: long points to N, E, S and W. */
const STAR = Array.from({ length: 16 }, (_, i) => xy(i * 22.5, i % 2 ? 13 : i % 4 ? 38 : 60)).join("L");
const STAR_LIT = Array.from({ length: 8 }, (_, i) => `M${C} ${C}L${xy(i * 45, i % 2 ? 38 : 60)}L${xy(i * 45 + 22.5, 13)}Z`).join("");

function Needle({ turn, from, tone }: { turn: number; from?: number; tone: "aim" | "true" }) {
  return (
    <g className={s.needle} data-tone={tone} style={{ "--turn": `${turn}deg`, "--from": `${from ?? turn}deg` } as CSSProperties}>
      <path d={`M${C} ${C - 78}L${C + 10} ${C}L${C} ${C + 54}L${C - 10} ${C}Z`} className={s.shade} />
      <path d={`M${C} ${C - 78}L${C + 10} ${C}H${C - 10}Z`} className={s.head} />
      <path d={`M${C} ${C - 78}L${C + 10} ${C}H${C}Z`} className={s.headLit} />
      <path d={`M${C} ${C + 54}L${C + 10} ${C}H${C - 10}Z`} className={s.tail} />
      <path d={`M${C} ${C + 54}L${C + 10} ${C}H${C}Z`} className={s.tailLit} />
    </g>
  );
}

/**
 * The compass on the cover: a thick gold ring, a green face, a red and silver needle. `turn` is where the needle points
 * (any number of whole turns more is fine, so it never spins back past north); null and it swings about, waiting.
 */
export function Compass({ turn, truth, good, svgRef, ...rest }: { turn: number | null; truth: number | null; good: boolean; svgRef: Ref<SVGSVGElement> } & Omit<SVGProps<SVGSVGElement>, "ref"> & { "data-testid"?: string }) {
  const id = useId();
  const [sx, sy] = at(truth ?? 0, RING - 7);
  const [mx, my] = at(0, RING - 7);
  return (
    <svg {...rest} ref={svgRef} viewBox="0 0 240 240" className={s.dial}>
      <defs>
        <linearGradient id={`${id}r`} x1="0.2" y1="0" x2="0.75" y2="1">
          <stop offset="0" stopColor="#ffcb40" />
          <stop offset="0.45" stopColor="#f6ae22" />
          <stop offset="1" stopColor="#b8640a" />
        </linearGradient>
        <radialGradient id={`${id}f`} cx="0.5" cy="0.32" r="0.8">
          <stop offset="0" className={s.face0} />
          <stop offset="0.55" className={s.face1} />
          <stop offset="1" className={s.face2} />
        </radialGradient>
      </defs>
      <circle cx={C} cy={C + 13} r={RING - 2} className={s.ground} />
      <circle cx={C} cy={C + 6} r={RING} className={s.side} />
      <circle cx={C} cy={C} r={RING} fill={`url(#${id}r)`} />
      <circle cx={C} cy={C} r={RING - 1.2} className={s.lip} />
      <circle cx={C} cy={C} r={FACE + 1.5} className={s.inner} />
      <circle cx={C} cy={C + 1.5} r={FACE} fill={`url(#${id}f)`} />
      <circle cx={C} cy={C} r={48} className={s.line} />
      <circle cx={C} cy={C} r={30} className={s.line} />
      <path d={`M${STAR}Z`} className={s.star} />
      <path d={STAR_LIT} className={s.starLit} />
      {Array.from({ length: 72 }, (_, i) => {
        const b = i * 5;
        const step = b % 45 === 0 ? 0 : b % 15 === 0 ? 1 : 2;
        return <path key={b} d={`M${xy(b, FACE - 4)}L${xy(b, FACE - [15, 11, 7][step]!)}`} className={s.tick} data-step={step} />;
      })}
      {["N", "E", "S", "W"].map((l, i) => {
        const [x, y] = at(i * 90, FACE - 26);
        return (
          <text key={l} x={x} y={y} className={s.cardinal} data-n={l === "N" || undefined}>
            {l}
          </text>
        );
      })}
      {truth !== null && turn !== null && <path d={arc(turn, truth, FACE - 9)} pathLength={1} className={s.gap} data-good={good || undefined} />}
      {truth !== null && (
        <g className={s.sun}>
          <circle cx={sx} cy={sy} r={13} className={s.sunGlow} />
          <circle cx={sx} cy={sy} r={7} className={s.sunBody} />
        </g>
      )}
      {turn !== null && (
        <g className={s.mark} style={{ "--turn": `${turn}deg` } as CSSProperties}>
          <path d={`M${mx} ${my - 5}L${mx + 6} ${my + 5}H${mx - 6}Z`} />
        </g>
      )}
      {turn === null ? (
        <g className={s.waiting}>
          <Needle turn={0} tone="aim" />
        </g>
      ) : (
        <Needle turn={turn} tone="aim" />
      )}
      {truth !== null && <Needle turn={truth} from={turn ?? truth - 60} tone="true" />}
      <circle cx={C} cy={C + 1.5} r={10.5} className={s.side} />
      <circle cx={C} cy={C} r={10} fill={`url(#${id}r)`} />
      <circle cx={C} cy={C} r={3.6} className={s.pivot} />
      <path d={`M${C - 78} ${C - 14}A80 80 0 0 1 ${C + 44} ${C - 66}A110 110 0 0 0 ${C - 78} ${C - 14}Z`} className={s.glass} />
    </svg>
  );
}
