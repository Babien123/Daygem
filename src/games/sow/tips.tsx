import type { CSSProperties, ReactNode } from "react";
import { type HueId, paint } from "@/components/play/palette";
import type { Tip } from "@/games/kit/FirstTimeTips";
import s from "./Sow.module.css";

/** A piece of the board. Everything on it stands still or hops once per round of the film. */
function Mini({ children }: { children: ReactNode }) {
  return (
    <svg viewBox="0 0 280 130" className={s.tip} aria-hidden>
      <rect x="4" y="14" width="272" height="114" rx="26" className={s.slabLo} />
      <rect x="4" y="4" width="272" height="114" rx="26" className={s.slab} />
      <rect x="5" y="5" width="270" height="112" rx="25" className={s.slabLit} />
      {children}
    </svg>
  );
}

const Pit = ({ x, y, tone }: { x: number; y: number; tone?: "you" | "ai" }) => <circle cx={x} cy={y} r="22" className={s.hole} data-tone={tone} />;
const Store = ({ x, y, w }: { x: number; y: number; w: number }) => <rect x={x} y={y - 25} width={w} height="50" rx="25" className={s.hole} data-tone="you" />;

/** `to` = how far it hops; `at` = when, in ms. */
function Ball({ x, y, hue, to, at = 0 }: { x: number; y: number; hue: HueId; to?: [number, number]; at?: number }) {
  const ball = (
    <g style={paint(hue)}>
      <circle cx={x} cy={y} r="8.5" className={s.ballLo} />
      <circle cx={x - 0.9} cy={y - 1.1} r="7" className={s.ball} />
      <ellipse cx={x - 3} cy={y - 3.6} rx="2.6" ry="1.7" transform={`rotate(-35 ${x - 3} ${y - 3.6})`} className={s.gleam} />
    </g>
  );
  if (!to) return ball;
  return (
    <g className={s.go} style={{ "--dx": `${to[0]}px`, "--dy": `${to[1]}px`, "--at": `${at}ms` } as CSSProperties}>
      <g>{ball}</g>
    </g>
  );
}

export const SOW_TIPS: Tip[] = [
  {
    title: "Scoop and sow",
    body: "Tap one of your pits. Its seeds go one per pit to the right, into your store, then round the top. The computer's store is skipped.",
    art: (
      <Mini>
        <Pit x={38} y={61} tone="you" />
        <Pit x={90} y={61} />
        <Pit x={142} y={61} />
        <Store x={174} y={61} w={92} />
        <Ball x={84} y={54} hue="green" />
        <Ball x={148} y={55} hue="ice" />
        <Ball x={137} y={67} hue="gold" />
        <Ball x={200} y={54} hue="pink" />
        <Ball x={38} y={51} hue="violet" to={[165, 18]} at={1100} />
        <Ball x={30} y={66} hue="pink" to={[100, -12]} at={820} />
        <Ball x={47} y={66} hue="gold" to={[48, 3]} at={540} />
      </Mini>
    ),
  },
  {
    title: "End in your store: go again",
    body: "Count the seeds. A pit with exactly enough to reach your store gives you another turn. Chain those first.",
    art: (
      <Mini>
        <Pit x={38} y={61} />
        <Pit x={90} y={61} tone="you" />
        <Pit x={142} y={61} />
        <Store x={174} y={61} w={92} />
        <Ball x={33} y={56} hue="ice" />
        <Ball x={44} y={68} hue="green" />
        <Ball x={142} y={52} hue="pink" />
        <Ball x={82} y={61} hue="violet" to={[116, 0]} at={860} />
        <Ball x={99} y={61} hue="gold" to={[43, 9]} at={560} />
        <path d="M250 47a16 16 0 1 0 4 14M252 37v12h-12" className={s.again} />
      </Mini>
    ),
  },
  {
    title: "Capture across",
    body: "If your last seed lands in one of your empty pits, you take it plus everything in the computer's pit straight above it.",
    art: (
      <Mini>
        <Pit x={44} y={89} />
        <Pit x={104} y={33} tone="ai" />
        <Pit x={104} y={89} tone="you" />
        <Store x={150} y={61} w={114} />
        <Ball x={97} y={27} hue="ice" to={[84, 25]} at={1240} />
        <Ball x={113} y={29} hue="pink" to={[88, 25]} at={1320} />
        <Ball x={104} y={42} hue="green" to={[80, 27]} at={1400} />
        <Ball x={44} y={89} hue="gold" to={[60, 0]} at={500} />
      </Mini>
    ),
  },
];
