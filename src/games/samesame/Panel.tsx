import { rounded } from "@/games/pairs/toys";
import { type Item, SHAPES } from "./logic";

/** Lit face, rim and the edge under it, in the order of COLORS in logic.ts. All five stand out on an indigo card. */
const PAINT = [
  ["#ff9aa8", "#ff3d5a", "#930d36"],
  ["#ffe694", "#ffba1a", "#a05902"],
  ["#8ff7cb", "#16c983", "#045a3b"],
  ["#a8ebff", "#25b8ff", "#0a5798"],
  ["#ffffff", "#ffe9c2", "#ad8350"],
] as const;

/** The outline of a shape that reaches `r` from its middle, before its rim is drawn round it. */
function outline(shape: (typeof SHAPES)[number], r: number) {
  switch (shape) {
    case "square": {
      const a = r * 0.72;
      return `M${-a} ${-a}H${a}V${a}H${-a}Z`;
    }
    case "triangle":
      return rounded([[0, -r * 0.86], [r * 0.84, r * 0.64], [-r * 0.84, r * 0.64]], r * 0.1);
    case "plus": {
      const [a, b] = [r * 0.26, r * 0.86];
      return `M${-a} ${-b}H${a}V${-a}H${b}V${a}H${a}V${b}H${-a}V${a}H${-b}V${-a}H${-a}Z`;
    }
    case "bar":
      return `M${-r * 0.86} ${-r * 0.26}H${r * 0.86}V${r * 0.26}H${-r * 0.86}Z`;
    default:
      return `M0 ${-r * 0.86}A${r * 0.86} ${r * 0.86} 0 1 1 -0.01 ${-r * 0.86}Z`;
  }
}

/** One shape as a chunky toy. A turned one is still lit from above: only its outline turns, not the edge under it. */
export function ItemArt({ it }: { it: Item }) {
  const [lit, rim, edge] = PAINT[it.color]!;
  const { r } = it;
  const shape = SHAPES[it.shape]!;
  const turn = `rotate(${it.rot})`;
  if (shape === "ring")
    return (
      <g transform={`translate(${it.x} ${it.y})`} fill="none">
        <circle r={r * 0.78} cy={r * 0.2} stroke={edge} strokeWidth={r * 0.44} />
        <circle r={r * 0.78} stroke={rim} strokeWidth={r * 0.44} />
        <circle r={r * 0.78} stroke={lit} strokeWidth={r * 0.17} />
      </g>
    );
  const d = outline(shape, r);
  const line = { strokeWidth: r * 0.28, strokeLinejoin: "round" as const };
  return (
    <g transform={`translate(${it.x} ${it.y})`}>
      <path d={d} transform={`translate(0 ${(r * 0.2).toFixed(2)}) ${turn}`} fill={edge} stroke={edge} {...line} />
      <path d={d} transform={turn} fill={lit} stroke={rim} {...line} />
    </g>
  );
}

export function PanelArt({ items }: { items: Item[] }) {
  return (
    <>
      {items.map((it) => (
        <ItemArt key={it.id} it={it} />
      ))}
    </>
  );
}
