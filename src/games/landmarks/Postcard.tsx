import type { ReactNode } from "react";
import { type HueId, paint } from "@/components/play/palette";
import { White } from "@/games/kit/White";
import { KIND_LABEL, type Landmark } from "./data";
import { type Ground, Sight, sightOf } from "./Sight";
import s from "./Landmarks.module.css";

/** The light over each kind of ground: cool, so the sight and the low sun stand out. */
const SKY: Record<Ground, HueId[]> = { sea: ["violet", "orchid", "indigo"], sand: ["ice", "violet", "blue"], green: ["blue", "violet", "ice"], city: ["ice", "orchid", "blue"] };

/** What stands far off, behind the sight. Stretched to the width of the card. */
const FAR: Record<Ground, ReactNode> = {
  sea: (
    <>
      <path d="M0 44c40-26 70-22 104 0M250 44c30-30 76-30 110 0" fill="rgb(var(--c-t))" opacity="0.45" />
      <path d="M0 43h360v57H0Z" fill="#4f9dff" />
      <path d="M22 56h40M92 66h30M250 58h46M312 70h34M180 74h26" stroke="#bfe6ff" strokeWidth="3" strokeLinecap="round" opacity="0.7" />
    </>
  ),
  sand: (
    <>
      <path d="M-10 100L52 26l40 46 30-30 60 58ZM210 100l46-62 34 40 24-24 60 46Z" fill="rgb(var(--c-t))" opacity="0.4" />
      <path d="M0 74q90-34 180-10t180-12v48H0Z" fill="#ffb84a" />
    </>
  ),
  green: (
    <>
      <path d="M-10 100L50 18l54 82ZM60 100l50-54 44 54ZM220 100l54-70 40 48 30-30 40 52Z" fill="rgb(var(--c-t))" opacity="0.45" />
      <path d="M0 78q70-40 170-14t190-18v54H0Z" fill="#4fd692" />
    </>
  ),
  city: (
    <>
      <path d="M0 100V52h26V34h24v28h20V22h24v34h22v14h30v30ZM210 100V66h24V40h28v20h18V26h26v40h20V48h34v52Z" fill="rgb(var(--c-t))" opacity="0.45" />
      <path d="M0 84q180-22 360 0v16H0Z" fill="#a47bff" />
    </>
  ),
};

/** The foreground, where the name stands: its edge, and two tones of it. */
const NEAR: Record<Ground, { a: string; b: string; edge: string; dip: string }> = {
  sea: { a: "#2f74ee", b: "#2656d6", edge: "M0 12q15-13 30 0t30 0 30 0 30 0 30 0 30 0 30 0 30 0 30 0 30 0 30 0 30 0V100H0Z", dip: "M0 40q30-14 60 0t60 0 60 0 60 0 60 0 60 0V100H0Z" },
  sand: { a: "#ef8a2c", b: "#d96a22", edge: "M0 16Q90-14 190 10T360 4V100H0Z", dip: "M0 58Q120 14 220 48T360 30V100H0Z" },
  green: { a: "#22b06a", b: "#178f55", edge: "M0 10Q80-10 180 8T360 6V100H0Z", dip: "M0 30Q110 60 210 34T360 50V100H0Z" },
  city: { a: "#7a49ee", b: "#6233d8", edge: "M0 6H360V100H0Z", dip: "M0 44H360V100H0Z" },
};

const CLOUD = "M14 34a11 11 0 0 1 2-21 16 16 0 0 1 30-5 13 13 0 0 1 22 8 9.5 9.5 0 0 1-1 18Z";

/** A stamp: paper with a toothed edge around whatever is on it. */
export function Stamp({ children, className, ...rest }: { children: ReactNode; className?: string } & React.SVGProps<SVGSVGElement>) {
  return (
    <svg className={className} viewBox="0 0 50 58" {...rest}>
      <rect x="4" y="4" width="42" height="50" fill="#fff" stroke="#fff" strokeWidth="6" strokeLinecap="round" strokeDasharray="0 7.667" />
      {children}
    </svg>
  );
}

const STARS: Record<number, [number, number, number][]> = { 1: [[25, 28.5, 1.7]], 2: [[17, 22, 1.15], [32.5, 35, 1.15]], 3: [[25, 17.5, 1], [16, 33, 1], [34, 33, 1]] };

/** The sight on its postcard: a low sun, what stands far off, the sight itself, and its name on the ground in front. */
export function Postcard({ landmark, index, label, children, className }: { landmark: Landmark; index: number; label?: string; children?: ReactNode; className?: string }) {
  const [of, ground] = sightOf(landmark);
  const near = NEAR[ground];
  const words = landmark.name.split(" ");
  // The name may take two lines: the longest word or half the name, whichever is wider, sets the size.
  const width = Math.max(...words.map((w) => w.length), Math.ceil(landmark.name.length / 2) + 2);
  return (
    <div className={className} data-long={landmark.name.length > 14 || undefined} style={{ ...paint(SKY[ground][index % 3]!), ["--tilt" as string]: index % 2 ? "1.3deg" : "-1.5deg" }}>
      <White className={s.paper} />
      <div className={s.picture}>
        <span className={s.sun} aria-hidden />
        <svg className={s.cloud} viewBox="0 0 80 40" aria-hidden>
          <path d={CLOUD} fill="#fff" opacity="0.8" />
        </svg>
        <svg className={`${s.cloud} ${s.cloudFar}`} viewBox="0 0 80 40" aria-hidden>
          <path d={CLOUD} fill="#fff" opacity="0.55" />
        </svg>
        <svg className={s.far} viewBox="0 0 360 100" preserveAspectRatio="none" aria-hidden>
          {FAR[ground]}
        </svg>
        <Sight of={of} className={s.sight} />
        <svg className={s.near} viewBox="0 0 360 100" preserveAspectRatio="none" aria-hidden>
          <path d={near.edge} fill={near.a} />
          <path d={near.dip} fill={near.b} />
          {ground === "sea" && <path d="M0 12q15-13 30 0t30 0 30 0 30 0 30 0 30 0 30 0 30 0 30 0 30 0 30 0 30 0" fill="none" stroke="#fff" strokeWidth="3" vectorEffect="non-scaling-stroke" />}
          {ground === "city" && <path d="M0 6H360" stroke="rgb(var(--c-t))" strokeWidth="4" vectorEffect="non-scaling-stroke" />}
        </svg>
        <div className={s.caption}>
          <span className={s.label} key={label ?? "kind"} data-note={label ? true : undefined}>
            {label ?? KIND_LABEL[landmark.kind]}
          </span>
          <b style={{ ["--len" as string]: width }}>{landmark.name}</b>
        </div>
        <Stamp className={s.stamp} role="img" aria-label={`Difficulty ${landmark.tier} of 3`}>
          <path d="M8 8h34v42H8Z" fill="#7a45f0" />
          <path d="M8 40Q25 30 42 40v10H8Z" fill="#ff8a3a" />
          {STARS[landmark.tier]!.map(([x, y, z]) => (
            <path key={`${x}${y}`} transform={`translate(${x} ${y}) scale(${z})`} d="M0-8.5L2.5-3.2L8.3-2.6L4 1.4L5.2 7.2L0 4.2L-5.2 7.2L-4 1.4L-8.3-2.6L-2.5-3.2Z" fill="#ffd34e" />
          ))}
        </Stamp>
        {children}
      </div>
    </div>
  );
}
