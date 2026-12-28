import s from "./Stack.module.css";

/** A small repeatable random, so the same houses stand in the same places every time. */
function dice(seed: number) {
  let x = seed;
  return (from: number, to: number) => {
    x = (x * 16807) % 2147483647;
    return from + (x / 2147483647) * (to - from);
  };
}
const r1 = (n: number) => Math.round(n * 10) / 10;

interface Row {
  /** Walls in the light, walls in the shade, and which color of the row they are painted in. */
  walls: [string, string][];
  dark: string;
  gold: string;
  pale: string;
  masts: string;
  lamps: [number, number][];
}

/** One street of houses: each shows a wide side in the light and a narrow one in the shade, with its own kind of roof. */
function street(seed: number, base: number, low: number, high: number, paints: number, lit: number): Row {
  const roll = dice(seed);
  const row: Row = { walls: Array.from({ length: paints }, () => ["", ""] as [string, string]), dark: "", gold: "", pale: "", masts: "", lamps: [] };
  let last = -1;
  for (let x = -14; x < 414; ) {
    const w = roll(19, 34);
    // Lower toward the middle, where the tower stands.
    const h = roll(low, high) * (0.62 + 0.38 * Math.min(1, Math.abs(x + w / 2 - 200) / 120));
    const split = x + w * 0.64;
    const end = x + w;
    let paint = Math.floor(roll(0, paints));
    if (paint === last) paint = (paint + 1) % paints;
    last = paint;
    const wall = row.walls[paint]!;
    const box = (a: number, b: number, c: number, top: number) => {
      wall[0] += `M${r1(a)} 240V${r1(top)}H${r1(b)}V240Z`;
      wall[1] += `M${r1(b)} 240V${r1(top)}H${r1(c)}V240Z`;
    };
    const mast = (at: number, from: number, tall: number) => {
      row.masts += `M${r1(at)} ${r1(from)}V${r1(from - tall)}`;
      row.lamps.push([r1(at), r1(from - tall)]);
    };
    let top = base - h;
    const roof = Math.floor(roll(0, 5));
    if (roof === 0) {
      // Three steps.
      box(x + w * 0.3, x + w * 0.58, x + w * 0.74, top);
      box(x + w * 0.15, x + w * 0.61, x + w * 0.87, top + 7);
      mast(x + w * 0.52, top, roll(7, 13));
      top += 14;
    } else if (roof === 1) {
      // A pointed cap.
      wall[0] += `M${r1(x)} ${r1(top + 0.4)}L${r1(x + w / 2)} ${r1(top - w * 0.5)}L${r1(split)} ${r1(top + 0.4)}Z`;
      wall[1] += `M${r1(split)} ${r1(top + 0.4)}L${r1(x + w / 2)} ${r1(top - w * 0.5)}L${r1(end)} ${r1(top + 0.4)}Z`;
      mast(x + w / 2, top - w * 0.48, 6);
    } else if (roof === 2) {
      // Slanted.
      wall[0] += `M${r1(x)} ${r1(top + 0.4)}L${r1(split)} ${r1(top - w * 0.3)}V${r1(top + 0.4)}Z`;
      wall[1] += `M${r1(split)} ${r1(top - w * 0.3)}L${r1(end)} ${r1(top - w * 0.08)}V${r1(top + 0.4)}H${r1(split)}Z`;
    } else if (roof === 3) {
      // A dome on a drum.
      const r = w * 0.27;
      box(x + w * 0.2, x + w * 0.62, x + w * 0.8, top - 2.4);
      wall[0] += `M${r1(x + w / 2 - r)} ${r1(top - 2)}A${r1(r)} ${r1(r)} 0 0 1 ${r1(x + w * 0.62)} ${r1(top - 2 - r * 0.9)}V${r1(top - 2)}Z`;
      wall[1] += `M${r1(x + w * 0.62)} ${r1(top - 2 - r * 0.9)}A${r1(r)} ${r1(r)} 0 0 1 ${r1(x + w / 2 + r)} ${r1(top - 2)}H${r1(x + w * 0.62)}Z`;
      mast(x + w * 0.54, top - 2 - r * 0.8, 5);
    } else {
      // Flat, with a water tank.
      box(x + w * 0.16, x + w * 0.34, x + w * 0.42, top - 4.4);
    }
    box(x, split, end, top);
    for (let y = top + 5; y < base + 26; y += 7.4) {
      const windows = (from: number, to: number, wide: number, gap: number) => {
        const n = Math.max(1, Math.floor((to - from + gap) / (wide + gap)));
        const at = from + (to - from - n * wide - (n - 1) * gap) / 2;
        for (let i = 0; i < n; i++) {
          const pane = `M${r1(at + i * (wide + gap))} ${r1(y)}h${wide}v3.8h${-wide}Z`;
          const luck = roll(0, 1);
          if (luck < lit * 0.7) row.gold += pane;
          else if (luck < lit) row.pale += pane;
          else row.dark += pane;
        }
      };
      windows(x + 2, split - 1.4, 2.5, 2);
      windows(split + 1.2, end - 1.2, 1.7, 1.7);
    }
    x += w + roll(-1.5, 3.5);
  }
  return row;
}

/** From the back to the front: the walls (in the light, in the shade), then windows that are dark, gold and pale. */
const STREETS = [
  { row: street(91, 186, 50, 96, 2, 0), walls: [["#6aa6ff", "#5b98fb"], ["#7d9bff", "#6e8cf8"]], panes: ["#86b8ff", "", ""], mast: "#7fb2ff" },
  { row: street(37, 200, 38, 78, 3, 0.34), walls: [["#4583f4", "#3670e6"], ["#7d68f2", "#6a53e2"], ["#3c94f2", "#2d80e2"]], panes: ["#3a74e8", "#ffc648", "#ffe9a4"], mast: "#9cc4ff" },
  { row: street(53, 214, 22, 56, 3, 0.46), walls: [["#2d62de", "#224fc6"], ["#5746d8", "#4636c0"], ["#1f74d4", "#175fba"]], panes: ["#2350c8", "#ffb52e", "#ffe08a"], mast: "#7aa8ff" },
] as const;

/** The town round the tower. It fills the sky's lower part, however wide the screen is. */
export function City() {
  return (
    <svg className={s.city} viewBox="0 0 400 240" preserveAspectRatio="xMidYMax slice" aria-hidden>
      {STREETS.map(({ row, walls, panes, mast }, i) => (
        <g key={i}>
          <path d={row.masts} fill="none" stroke={mast} strokeWidth="1.1" strokeLinecap="round" />
          {row.walls.map(([light, shade], n) => (
            <g key={n}>
              <path d={light} fill={walls[n]![0]} />
              <path d={shade} fill={walls[n]![1]} />
            </g>
          ))}
          <path d={row.dark} fill={panes[0]} />
          {row.gold && <path d={row.gold} fill={panes[1]} />}
          {row.pale && <path d={row.pale} fill={panes[2]} />}
          {i > 0 &&
            row.lamps.map(([x, y], n) => <circle key={n} className={s.lamp} style={{ animationDelay: `${-n * 0.7}s` }} cx={x} cy={y} r="1.5" fill="#ff5c7c" />)}
        </g>
      ))}
    </svg>
  );
}
