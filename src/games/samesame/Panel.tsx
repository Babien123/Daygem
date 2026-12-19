import { COLORS, type Item, SHAPES } from "./logic";

export function ItemArt({ it }: { it: Item }) {
  const c = COLORS[it.color]!;
  const r = it.r;
  const shape = SHAPES[it.shape]!;
  let el;
  switch (shape) {
    case "circle":
      el = <circle r={r} fill={c} />;
      break;
    case "square":
      el = <rect x={-r * 0.85} y={-r * 0.85} width={r * 1.7} height={r * 1.7} rx={r * 0.2} fill={c} />;
      break;
    case "triangle":
      el = <path d={`M0 ${-r} L${r * 0.95} ${r * 0.75} L${-r * 0.95} ${r * 0.75} Z`} fill={c} strokeLinejoin="round" stroke={c} strokeWidth={r * 0.15} />;
      break;
    case "plus": {
      const a = r * 0.36;
      el = <path d={`M${-a} ${-r} H${a} V${-a} H${r} V${a} H${a} V${r} H${-a} V${a} H${-r} V${-a} H${-a} Z`} fill={c} />;
      break;
    }
    case "ring":
      el = <circle r={r - r * 0.22} fill="none" stroke={c} strokeWidth={r * 0.44} />;
      break;
    case "bar":
      el = <rect x={-r} y={-r * 0.38} width={r * 2} height={r * 0.76} rx={r * 0.2} fill={c} />;
      break;
  }
  return <g transform={`translate(${it.x} ${it.y}) rotate(${it.rot})`}>{el}</g>;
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
