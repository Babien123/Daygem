import type { ReactNode } from "react";
import type { Part, Scene } from "./logic";
import { GROUND, H, W } from "./logic";

/** Light from the upper left and shade on the other side, laid over the colour of a part whatever it is. */
const LIT = { fill: "#fff", opacity: 0.3 };
const SHADE = { fill: "#1c0a5c", opacity: 0.2 };
const INK = "#241160";

/** One part, drawn around its anchor. */
export function PartArt({ p }: { p: Part }) {
  const c = p.color;
  const sw = { stroke: INK, strokeOpacity: 0.38, strokeWidth: 0.8 / p.s, strokeLinejoin: "round" as const };
  let body: ReactNode;
  switch (p.kind) {
    case "sun":
      body = (
        <>
          <circle r={18} fill={c} opacity={0.22} />
          {Array.from({ length: 10 }, (_, i) => {
            const a = (i / 10) * Math.PI * 2;
            return <line key={i} x1={Math.cos(a) * 12.6} y1={Math.sin(a) * 12.6} x2={Math.cos(a) * 16.4} y2={Math.sin(a) * 16.4} stroke={c} strokeWidth={2.4} strokeLinecap="round" />;
          })}
          <circle r={9.8} fill={c} />
          <circle cx={-2.4} cy={-2.6} r={5.6} {...LIT} />
        </>
      );
      break;
    case "cloud":
      body = (
        <>
          <g fill={c}>
            <circle cx={-9} cy={2} r={6.5} />
            <circle cx={0} cy={-3} r={9} />
            <circle cx={10} cy={2} r={6.5} />
            <rect x={-15.5} y={1} width={32} height={7.5} rx={3.7} />
          </g>
          <path d="M-15.5 4.6 Q-15.5 8.5 -11.8 8.5 H12.8 Q16.5 8.5 16.5 4.6 Q12 7 4 5.6 Q-6 7.6 -15.5 4.6 Z" fill="#7f9cff" opacity={0.5} />
        </>
      );
      break;
    case "bird":
      body = <path d="M-6 0 Q-3 -4.5 0 -0.5 Q3 -4.5 6 0" fill="none" stroke={c} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />;
      break;
    case "balloon":
      body = (
        <>
          <path d="M0 9 Q2 14 -1 18 Q-3 22 0 25" fill="none" stroke="#fff" strokeWidth={0.9} />
          <ellipse rx={6.8} ry={8.2} fill={c} {...sw} />
          <path d="M-2 10.6 L0 7.8 L2 10.6 Z" fill={c} {...sw} />
          <path d="M4.4 -6.2 A6.8 8.2 0 0 1 0 8.2 Q5 2 4.4 -6.2 Z" {...SHADE} />
          <ellipse cx={-2.6} cy={-3.2} rx={1.7} ry={2.8} fill="#fff" opacity={0.7} transform="rotate(18 -2.6 -3.2)" />
        </>
      );
      break;
    case "kite":
      body = (
        <>
          <path d="M0 9 Q4 14 0 18 Q-4 22 1 26" fill="none" stroke="#fff" strokeWidth={0.9} />
          <path d="M0 -8.4 L7.2 0 L0 9.4 L-7.2 0 Z" fill={c} {...sw} />
          <path d="M0 -8.4 L-7.2 0 H0 Z" {...LIT} />
          <path d="M7.2 0 L0 9.4 V0 Z" {...SHADE} />
          <path d="M-2.6 14.2 l5 2.4 v-2.6 l-5 2.6 Z M-3.4 21 l5 2.4 v-2.6 l-5 2.6 Z" fill={c} />
        </>
      );
      break;
    case "house":
      body = (
        <>
          <rect x={-20} y={-26} width={40} height={26} fill={c} {...sw} />
          <rect x={14} y={-26} width={6} height={26} {...SHADE} />
          <rect x={-20} y={-26} width={40} height={2.6} {...SHADE} />
          <rect x={-20} y={-2.6} width={40} height={2.6} {...SHADE} />
        </>
      );
      break;
    case "roof":
      body = (
        <>
          <path d="M-25 -25.5 L0 -44 L25 -25.5 Z" fill={c} {...sw} />
          <path d="M-25 -25.5 L0 -44 L1.6 -42.8 L-19 -25.5 Z" {...LIT} />
          <path d="M-25 -25.5 H25 L21.6 -28 H-21.6 Z" {...SHADE} />
        </>
      );
      break;
    case "chimney":
      body = (
        <>
          <rect x={10} y={-43} width={6.5} height={12} fill={c} {...sw} />
          <rect x={13.4} y={-43} width={3.1} height={12} {...SHADE} />
          <rect x={9} y={-45} width={8.5} height={3} rx={1} fill="#d98a45" {...sw} />
        </>
      );
      break;
    case "door":
      body = (
        <>
          <path d="M-4.7 0 V-12 Q-4.7 -15.4 0 -15.4 Q4.7 -15.4 4.7 -12 V0 Z" fill={c} {...sw} />
          <path d="M-3 -2 V-11.6 Q-3 -13.6 0 -13.6 V-2 Z" {...LIT} />
          <circle cx={2.6} cy={-6.8} r={1.1} fill="#ffe9a0" />
        </>
      );
      break;
    case "window":
      body = (
        <>
          <rect x={-6} y={-5.5} width={12} height={11} rx={1.4} fill="#fffaf0" {...sw} />
          <rect x={-4.6} y={-4.1} width={9.2} height={8.2} rx={0.6} fill={c} />
          <path d="M0 -4.4 V4.4 M-4.8 0 H4.8" stroke="#fffaf0" strokeWidth={1.1} />
        </>
      );
      break;
    case "trunk":
      body = (
        <>
          <path d="M-2.4 -15 H2.4 L3.2 0 H-3.2 Z" fill={c} {...sw} />
          <path d="M0.8 -15 H2.4 L3.2 0 H1 Z" {...SHADE} />
        </>
      );
      break;
    case "crown":
      body = (
        <>
          <path d="M-9.6 -15.6 A7.6 7.6 0 0 1 -11.8 -29 A9.4 9.4 0 0 1 2 -37.6 A9 9 0 0 1 12.2 -27.4 A7 7 0 0 1 9.6 -14.8 A9 9 0 0 1 -9.6 -15.6 Z" fill={c} {...sw} />
          <path d="M12.2 -27.4 A7 7 0 0 1 9.6 -14.8 A9 9 0 0 1 -9.6 -15.6 Q4 -14.6 12.2 -27.4 Z" {...SHADE} />
          <ellipse cx={-4.6} cy={-30.4} rx={5} ry={4} transform="rotate(-28 -4.6 -30.4)" {...LIT} />
        </>
      );
      break;
    case "pine":
      body = (
        <>
          <rect x={-2.5} y={-6.5} width={5} height={6.5} fill="#a55f2c" {...sw} />
          <path d="M0 -40 L11 -22 L5 -22 L14 -6 L-14 -6 L-5 -22 L-11 -22 Z" fill={c} {...sw} />
          <path d="M0 -40 L11 -22 L5 -22 L14 -6 H3 Z" {...SHADE} />
          <path d="M-1 -36 L-8 -23.6 H-4.6 Z M-5.2 -18.4 L-10.6 -7.6 H-6.6 Z" {...LIT} />
        </>
      );
      break;
    case "fruit":
      body = (
        <>
          {[[-6, -27.6], [4.6, -20.6], [5, -31]].map(([x, y]) => (
            <g key={x}>
              <circle cx={x} cy={y} r={2.7} fill={c} stroke={INK} strokeOpacity={0.4} strokeWidth={0.5} />
              <circle cx={x! - 0.8} cy={y! - 0.9} r={0.8} fill="#fff" opacity={0.8} />
            </g>
          ))}
        </>
      );
      break;
    case "car":
      body = (
        <>
          <ellipse cy={0.6} rx={15} ry={1.6} {...SHADE} />
          <path d="M-9 -9 L-5.6 -15.4 Q-5.2 -16 -4.4 -16 H5.4 Q6.2 -16 6.6 -15.4 L10 -9 Z" fill={c} {...sw} />
          <path d="M-6 -9.8 L-3.7 -14 H-0.6 V-9.8 Z M0.9 -9.8 V-14 H5 L7.2 -9.8 Z" fill="#d9f1ff" />
          <rect x={-15.4} y={-10} width={30.8} height={7.8} rx={3} fill={c} {...sw} />
          <rect x={-13.6} y={-9.2} width={27} height={2.2} rx={1.1} {...LIT} />
          <rect x={-15.4} y={-4.6} width={30.8} height={2.4} rx={1.2} {...SHADE} />
          <circle cx={13.6} cy={-7} r={1.3} fill="#fff0a8" />
          {[-8.5, 8.5].map((x) => (
            <g key={x}>
              <circle cx={x} cy={-2.4} r={3.4} fill="#33207a" />
              <circle cx={x} cy={-2.4} r={1.5} fill="#e9e2ff" />
            </g>
          ))}
        </>
      );
      break;
    case "flower":
      body = (
        <>
          <path d="M0 0 V-10" stroke="#0a7a3c" strokeWidth={1.4} strokeLinecap="round" />
          <path d="M0 -3.6 Q3.4 -6.4 5 -4 Q2.6 -1.4 0 -3.6 M0 -2.4 Q-3.4 -5 -5 -2.8 Q-2.6 -0.2 0 -2.4" fill="#0a7a3c" />
          {Array.from({ length: 5 }, (_, i) => {
            const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
            return <circle key={i} cx={Math.cos(a) * 3.2} cy={-11 + Math.sin(a) * 3.2} r={2.7} fill={c} stroke={INK} strokeOpacity={0.35} strokeWidth={0.4} />;
          })}
          <circle cy={-11} r={2} fill={c === "#ffcb2b" ? "#ff8a1f" : "#ffe27a"} />
        </>
      );
      break;
    case "mailbox":
      body = (
        <>
          <rect x={-1.2} y={-11} width={2.4} height={11} fill="#a55f2c" {...sw} />
          <path d="M-6 -10.4 V-15 Q-6 -18.6 -2.4 -18.6 H2.4 Q6 -18.6 6 -15 V-10.4 Z" fill={c} {...sw} />
          <path d="M-4.6 -14.6 Q-4.6 -17.4 -2 -17.4 H2.4 Q-1.6 -17 -1.8 -14.6 Z" {...LIT} />
          <path d="M4 -17 V-22.6 H8.4 V-19.8 H5.4" fill="#ff8a1f" stroke={INK} strokeOpacity={0.4} strokeWidth={0.4} />
        </>
      );
      break;
    case "pond":
      body = (
        <>
          <ellipse cy={0.9} rx={17} ry={5} fill="#0d6b3c" opacity={0.55} />
          <ellipse rx={16} ry={4.6} fill={c} />
          <ellipse cx={-1} cy={0.7} rx={12} ry={2.9} fill="#7fd0ff" opacity={0.65} />
          <path d="M-8 -1.4 h7 M2 1.4 h6" stroke="#fff" strokeWidth={0.9} strokeLinecap="round" />
        </>
      );
      break;
  }
  return <g transform={`translate(${p.x} ${p.y}) scale(${p.s})`}>{body}</g>;
}

/** Tufts of grass and a few stones: the same in both pictures, so the lawn isn't a flat field. */
const TUFTS = [[14, 98], [36, 107], [62, 96], [88, 112], [96, 124], [118, 99], [146, 105], [172, 97], [190, 110], [58, 121], [132, 122], [6, 118]] as const;

/** The backdrop and every part of one picture. */
export function SceneArt({ scene, parts, id }: { scene: Scene; parts: (Part | null)[]; id: string }) {
  return (
    <>
      <defs>
        <linearGradient id={`sky-${id}`} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor={scene.sky[0]} />
          <stop offset="0.68" stopColor={scene.sky[1]} />
        </linearGradient>
      </defs>
      <rect width={W} height={H} fill={`url(#sky-${id})`} />
      <path d={`M0 ${GROUND - 14} Q28 ${GROUND - 34} 62 ${GROUND - 18} T130 ${GROUND - 24} T${W} ${GROUND - 22} V${H} H0 Z`} fill={scene.hills} opacity={0.45} />
      <path d={`M0 ${GROUND - 6} Q40 ${GROUND - 26} 85 ${GROUND - 8} T170 ${GROUND - 14} T${W} ${GROUND - 10} V${H} H0 Z`} fill={scene.hills} />
      <rect y={GROUND} width={W} height={H - GROUND} fill={scene.ground} />
      <rect y={GROUND} width={W} height={1.8} fill="#fff" opacity={0.34} />
      <path d={`M0 ${H} V${H - 13} Q50 ${H - 21} 104 ${H - 12} T${W} ${H - 17} V${H} Z`} fill={scene.hills} opacity={0.4} />
      <path d={TUFTS.map(([x, y]) => `M${x} ${y}l-1.6 -3.4M${x} ${y}v-4.2M${x} ${y}l1.6 -3.4`).join("")} stroke={scene.hills} strokeWidth={0.9} strokeLinecap="round" />
      {parts.map((p, i) => (p ? <PartArt key={i} p={p} /> : null))}
    </>
  );
}
