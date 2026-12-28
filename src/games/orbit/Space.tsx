import s from "./Orbit.module.css";

/*
 * What the disc hangs in. Everything is placed in units of the disc's own square, 100 x 100, and nothing is cut at its edge: on a
 * computer there is a whole sky to the left and right of it, on a phone some small planets look out from behind its corners.
 */
type Glint = readonly [number, number, number];
const glint = ([x, y, r]: Glint) => `M${x} ${y - r}Q${x} ${y} ${x + r} ${y}Q${x} ${y} ${x} ${y + r}Q${x} ${y} ${x - r} ${y}Q${x} ${y} ${x} ${y - r}Z`;
const STARS = Array.from({ length: 150 }, (_, i) => ({ x: Math.round((((i * 137.1 + 40) % 420) - 160) * 10) / 10, y: Math.round(((i * 61.7 + 7) % 100) * 10) / 10, r: 0.16 + ((i * 7) % 5) * 0.08 }));
const FAR_GLINTS: Glint[] = [[-36, 12, 2], [-12, 92, 1.5], [-62, 48, 1.4], [121, 52, 1.7], [160, 84, 2], [108, 9, 1.4], [161, 40, 1.5], [-30, 40, 1.2]];
const NEAR_GLINTS: Glint[] = [[34, -10, 1.7], [66, -13, 1.2], [99, 25, 1.5], [1, 76, 1.4], [42, 112, 1.6], [73, 107, 1.3], [58, -5, 0.8], [2, 16, 0.9], [54, 106, 0.8], [98, 84, 1]];

interface Planet {
  x: number;
  y: number;
  r: number;
  /** "giant" has stripes and a ring, "gold" has craters and a halo; the others are small balls of [color, light]. */
  look: "giant" | "gold" | readonly [string, string];
}
const GREEN = ["#2fd39a", "#8bf0c8"] as const;
const CORAL = ["#ff6f61", "#ffb3a0"] as const;
const VIOLET = ["#b06cff", "#dcbcff"] as const;
const PINK = ["#ff7cc0", "#ffc9e6"] as const;
const FAR: Planet[] = [
  { x: -39, y: 70, r: 20, look: "giant" },
  { x: 134, y: 25, r: 11, look: "gold" },
  { x: 109, y: 74, r: 5.6, look: GREEN },
  { x: -14, y: 19, r: 5, look: CORAL },
  { x: -53, y: 27, r: 6.6, look: VIOLET },
  { x: 156, y: 63, r: 7, look: PINK },
];
const NEAR: Planet[] = [
  { x: 11, y: 0, r: 7.6, look: "giant" },
  { x: 91, y: 101, r: 7, look: "gold" },
  { x: 90, y: 1, r: 4.8, look: VIOLET },
  { x: 7, y: 97, r: 5, look: PINK },
  { x: 80, y: -9, r: 1.9, look: CORAL },
  { x: 20, y: 107, r: 2.2, look: GREEN },
];

function Ball({ planet: { x, y, r, look }, id }: { planet: Planet; id: string }) {
  const shade = <circle r="1" fill={`url(#${id})`} opacity={look === "gold" ? 0.6 : 1} />;
  // Twice as wide as the ball: room for the ring and the halo.
  return (
    <svg className={s.planet} style={{ left: `${x - r * 2}%`, top: `${y - r * 2}%`, width: `${r * 4}%`, animationDuration: `${6 + r * 0.35}s`, animationDelay: `${-x}s` }} viewBox="-2 -2 4 4">
      <defs>
        {/* Shade over flat colors: phones that force dark pages repaint light gradients. */}
        <radialGradient id={id} cx="0.32" cy="0.28" r="0.85">
          <stop offset="0.35" stopColor="#3a1fb8" stopOpacity="0" />
          <stop offset="1" stopColor="#3a1fb8" stopOpacity="0.75" />
        </radialGradient>
        <clipPath id={`${id}-in`}>
          <circle r="1" />
        </clipPath>
      </defs>
      {look === "giant" ? (
        <>
          {/* The far half of the ring behind it, the near half in front. */}
          <g transform="rotate(-17)" fill="none">
            <path d="M-1.7 0A1.7 0.42 0 0 1 1.7 0" stroke="#ffb4dc" strokeWidth="0.21" />
            <path d="M-1.45 0A1.45 0.32 0 0 1 1.45 0" stroke="#ff7cc0" strokeWidth="0.12" />
          </g>
          <g clipPath={`url(#${id}-in)`}>
            <circle r="1" fill="#34b4f0" />
            <g transform="rotate(-17)">
              <rect x="-1.2" y="-0.8" width="2.4" height="0.22" fill="#7fdcff" />
              <rect x="-1.2" y="-0.45" width="2.4" height="0.15" fill="#c8f3ff" />
              <rect x="-1.2" y="-0.05" width="2.4" height="0.3" fill="#1c8fdc" />
              <rect x="-1.2" y="0.45" width="2.4" height="0.18" fill="#6bd0ff" />
            </g>
          </g>
          {shade}
          <g transform="rotate(-17)" fill="none">
            <path d="M-1.7 0A1.7 0.42 0 0 0 1.7 0" stroke="#ffc9e6" strokeWidth="0.21" />
            <path d="M-1.45 0A1.45 0.32 0 0 0 1.45 0" stroke="#ff8fca" strokeWidth="0.12" />
          </g>
        </>
      ) : look === "gold" ? (
        <>
          <circle r="1.73" fill="#ffb84a" opacity="0.16" />
          <circle r="1.36" fill="#ffb84a" opacity="0.22" />
          <circle r="1" fill="#ffc848" />
          {[[-0.42, -0.33, 0.24], [0.42, 0.33, 0.32], [-0.25, 0.64, 0.15], [0.45, -0.62, 0.13]].map(([cx, cy, cr]) => (
            <circle key={cx} cx={cx} cy={cy} r={cr} fill="#f09a1e" />
          ))}
          {shade}
        </>
      ) : (
        <>
          <circle r="1" fill={look[0]} />
          <ellipse cx="-0.3" cy="-0.36" rx="0.4" ry="0.26" fill={look[1]} transform="rotate(-34 -0.3 -0.36)" />
          {shade}
        </>
      )}
    </svg>
  );
}

export function Space() {
  return (
    <>
      <div className={s.far} aria-hidden>
        <svg className={s.stars} viewBox="0 0 100 100">
          {STARS.map((p, i) => (
            <circle key={i} cx={p.x} cy={p.y} r={p.r} fill="#ffffff" opacity={0.45 + (i % 4) * 0.16} />
          ))}
          <path d={FAR_GLINTS.map(glint).join("")} fill="#ffffff" />
          {/* A comet. */}
          <path d="M113 90L148 74.5L114.6 92.6A1.7 1.7 0 0 1 113 90Z" fill="#ffd9f2" opacity="0.55" />
          <circle cx="114" cy="91.2" r="1.9" fill="#ffffff" />
        </svg>
        {FAR.map((p, i) => (
          <Ball key={i} planet={p} id={`orbit-far-${i}`} />
        ))}
      </div>
      <div className={s.near} aria-hidden>
        <svg className={s.stars} viewBox="0 0 100 100">
          <path d={NEAR_GLINTS.map(glint).join("")} fill="#ffffff" opacity="0.9" />
        </svg>
        {NEAR.map((p, i) => (
          <Ball key={i} planet={p} id={`orbit-near-${i}`} />
        ))}
      </div>
    </>
  );
}
