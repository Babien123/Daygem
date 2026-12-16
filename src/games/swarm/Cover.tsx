import { createRng } from "@/platform/rng";

/** Card art: a cloud of glowing lights with a question mark count. */
export function SwarmCover() {
  const rng = createRng("swarm-cover");
  const dots = Array.from({ length: 70 }, () => ({ x: 20 + rng.range(0, 1) * 120, y: 12 + rng.range(0, 1) * 66, r: rng.range(1.2, 2.2) }));
  return (
    <svg viewBox="0 0 160 100" aria-hidden style={{ width: "100%", height: "100%" }}>
      {dots.map((d, i) => (
        <circle key={i} cx={d.x} cy={d.y} r={d.r} fill="#ffe7a8" opacity={0.85} />
      ))}
      <rect x="58" y="78" width="44" height="16" rx="8" fill="#14141a" stroke="#d9a35b" />
      <text x="80" y="89.5" textAnchor="middle" fontFamily="ui-monospace, monospace" fontSize="9" fill="#f2f0ea">
        ~ ?
      </text>
    </svg>
  );
}
