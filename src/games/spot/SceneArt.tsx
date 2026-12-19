import type { ReactNode } from "react";
import type { Part, Scene } from "./logic";
import { GROUND, H, W } from "./logic";

const INK = "rgba(14,17,28,0.55)";

/** One part, drawn around its anchor. Kept dumb so the cover can reuse it. */
export function PartArt({ p }: { p: Part }) {
  const c = p.color;
  const sw = { stroke: INK, strokeWidth: 0.9 / p.s, strokeLinejoin: "round" as const };
  let body: ReactNode;
  switch (p.kind) {
    case "sun":
      body = (
        <>
          {Array.from({ length: 8 }, (_, i) => {
            const a = (i / 8) * Math.PI * 2;
            return <line key={i} x1={Math.cos(a) * 12.5} y1={Math.sin(a) * 12.5} x2={Math.cos(a) * 16.5} y2={Math.sin(a) * 16.5} stroke={c} strokeWidth={2.2} strokeLinecap="round" />;
          })}
          <circle r={9.5} fill={c} />
        </>
      );
      break;
    case "cloud":
      body = (
        <g fill={c} opacity={0.96}>
          <circle cx={-9} cy={2} r={6.5} />
          <circle cx={0} cy={-3} r={9} />
          <circle cx={10} cy={2} r={6.5} />
          <rect x={-15} y={1} width={30} height={7.5} rx={3.7} />
        </g>
      );
      break;
    case "bird":
      body = <path d="M-6 0 Q-3 -4.5 0 -0.5 Q3 -4.5 6 0" fill="none" stroke={c} strokeWidth={1.6} strokeLinecap="round" />;
      break;
    case "balloon":
      body = (
        <>
          <path d="M0 9 Q2 14 -1 18 Q-3 22 0 25" fill="none" stroke="#e8e4da" strokeWidth={0.7} />
          <ellipse cx={0} cy={0} rx={6.5} ry={8} fill={c} {...sw} />
          <path d="M-1.6 8 L1.6 8 L0 10 Z" fill={c} />
          <ellipse cx={-2.4} cy={-3} rx={1.6} ry={2.6} fill="#fff" opacity={0.45} />
        </>
      );
      break;
    case "kite":
      body = (
        <>
          <path d="M0 9 Q4 14 0 18 Q-4 22 1 26" fill="none" stroke="#e8e4da" strokeWidth={0.7} />
          <path d="M0 -8 L7 0 L0 9 L-7 0 Z" fill={c} {...sw} />
          <path d="M0 -8 L0 9 M-7 0 L7 0" stroke="rgba(255,255,255,0.5)" strokeWidth={0.6} />
        </>
      );
      break;
    case "house":
      body = <rect x={-20} y={-26} width={40} height={26} fill={c} {...sw} />;
      break;
    case "roof":
      body = <path d="M-25 -25.5 L0 -44 L25 -25.5 Z" fill={c} {...sw} />;
      break;
    case "chimney":
      body = <rect x={10} y={-44} width={6.5} height={12} fill={c} {...sw} />;
      break;
    case "door":
      body = (
        <>
          <rect x={-4.5} y={-15} width={9} height={15} rx={1} fill={c} {...sw} />
          <circle cx={2.4} cy={-7} r={0.9} fill="#1d2233" />
        </>
      );
      break;
    case "window":
      body = (
        <>
          <rect x={-5} y={-4.5} width={10} height={9} rx={0.8} fill={c} {...sw} />
          <path d="M0 -4.5 V4.5 M-5 0 H5" stroke="#fff" strokeOpacity={0.55} strokeWidth={0.8} />
        </>
      );
      break;
    case "trunk":
      body = <rect x={-2.8} y={-15} width={5.6} height={15} fill={c} {...sw} />;
      break;
    case "crown":
      body = (
        <>
          <circle cx={0} cy={-25} r={13} fill={c} {...sw} />
          <circle cx={-4} cy={-29} r={4.5} fill="#fff" opacity={0.08} />
        </>
      );
      break;
    case "pine":
      body = (
        <>
          <rect x={-2.5} y={-6} width={5} height={6} fill="#7a4e33" />
          <path d="M0 -40 L11 -22 L5 -22 L14 -6 L-14 -6 L-5 -22 L-11 -22 Z" fill={c} {...sw} />
        </>
      );
      break;
    case "fruit":
      body = (
        <g fill={c} stroke={INK} strokeWidth={0.6}>
          <circle cx={-5.5} cy={-28} r={2.4} />
          <circle cx={4.5} cy={-21} r={2.4} />
          <circle cx={5} cy={-31} r={2.4} />
        </g>
      );
      break;
    case "car":
      body = (
        <>
          <path d="M-8 -9 L-5 -15 L6 -15 L9 -9 Z" fill={c} {...sw} />
          <path d="M-5.5 -10 L-3.6 -13.6 L-0.6 -13.6 L-0.6 -10 Z M0.8 -10 L0.8 -13.6 L5 -13.6 L6.8 -10 Z" fill="#cfe3f5" opacity={0.85} />
          <rect x={-15} y={-10} width={30} height={7.5} rx={2.5} fill={c} {...sw} />
          <circle cx={-8.5} cy={-2.5} r={3.2} fill="#1d2233" />
          <circle cx={8.5} cy={-2.5} r={3.2} fill="#1d2233" />
          <circle cx={-8.5} cy={-2.5} r={1.2} fill="#9aa3b5" />
          <circle cx={8.5} cy={-2.5} r={1.2} fill="#9aa3b5" />
        </>
      );
      break;
    case "flower":
      body = (
        <>
          <path d="M0 0 V-10" stroke="#2d7a3e" strokeWidth={1.2} />
          <path d="M0 -4 Q3 -6 4 -4 Q2 -2 0 -4" fill="#2d7a3e" />
          {Array.from({ length: 5 }, (_, i) => {
            const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
            return <circle key={i} cx={Math.cos(a) * 3.1} cy={-11 + Math.sin(a) * 3.1} r={2.6} fill={c} stroke={INK} strokeWidth={0.4} />;
          })}
          <circle cx={0} cy={-11} r={1.8} fill="#f7e08a" />
        </>
      );
      break;
    case "mailbox":
      body = (
        <>
          <rect x={-1} y={-11} width={2} height={11} fill="#7a4e33" />
          <rect x={-5.5} y={-18} width={11} height={7.5} rx={3} fill={c} {...sw} />
          <path d="M4 -17 V-22 H7.5 V-20 H5" fill="#e5484d" stroke={INK} strokeWidth={0.4} />
        </>
      );
      break;
    case "pond":
      body = (
        <>
          <ellipse rx={16} ry={4.6} fill={c} opacity={0.9} {...sw} />
          <ellipse cx={-4} cy={-1} rx={6} ry={1.2} fill="#fff" opacity={0.25} />
        </>
      );
      break;
  }
  return <g transform={`translate(${p.x} ${p.y}) scale(${p.s})`}>{body}</g>;
}

/** The backdrop and every part of one picture. */
export function SceneArt({ scene, parts, id }: { scene: Scene; parts: (Part | null)[]; id: string }) {
  return (
    <>
      <defs>
        <linearGradient id={`sky-${id}`} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor={scene.sky[0]} />
          <stop offset="1" stopColor={scene.sky[1]} />
        </linearGradient>
      </defs>
      <rect width={W} height={H} fill={`url(#sky-${id})`} />
      <path d={`M0 ${GROUND - 6} Q40 ${GROUND - 26} 85 ${GROUND - 8} T170 ${GROUND - 14} T${W} ${GROUND - 10} V${H} H0 Z`} fill={scene.hills} />
      <rect y={GROUND} width={W} height={H - GROUND} fill={scene.ground} />
      <rect y={GROUND} width={W} height={2} fill="#000" opacity={0.08} />
      {parts.map((p, i) => (p ? <PartArt key={i} p={p} /> : null))}
    </>
  );
}
