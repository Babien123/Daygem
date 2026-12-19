import { PanelArt } from "./Panel";
import type { Item } from "./logic";

const A: Item[] = [
  { id: 0, shape: 0, color: 0, x: 28, y: 30, r: 12, rot: 0 },
  { id: 1, shape: 2, color: 1, x: 70, y: 32, r: 12, rot: 0 },
  { id: 2, shape: 5, color: 3, x: 34, y: 72, r: 13, rot: 0 },
  { id: 3, shape: 3, color: 2, x: 74, y: 72, r: 11, rot: 0 },
];
const B = A.map((x) => (x.id === 1 ? { ...x, rot: 180 } : x));

/** Card art: two little panels, one shape turned. */
export function SameSameCover() {
  return (
    <svg viewBox="0 0 160 100" aria-hidden style={{ width: "100%", height: "100%" }}>
      {[A, B].map((items, i) => (
        <g key={i} transform={`translate(${12 + i * 72} 14) scale(0.64)`}>
          <rect width="100" height="100" rx="12" fill="#14141b" stroke="#2a2b35" />
          <PanelArt items={items} />
        </g>
      ))}
      <text x="80" y="58" textAnchor="middle" fill="#a597ff" fontSize="14" fontWeight="700">?</text>
    </svg>
  );
}
