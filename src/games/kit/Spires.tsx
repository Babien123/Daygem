/** One crystal: [x, height, half its width, lean]. In units of a field 100 wide and 140 tall; x may lie outside it. */
export type Spire = readonly [number, number, number, number];

/**
 * Crystals for the space on either side of a field, on a computer: the same ones every time. The first stands `from` units outside the
 * field, then one about every `step`. tall(out) is how high they are that far out.
 */
export function flanks(seed: number, from: number, step: number, tall: (out: number) => number, fat = 0.13): Spire[] {
  let x = seed;
  const roll = (a: number, b: number) => {
    x = (x * 16807) % 2147483647;
    return Math.round((a + (x / 2147483647) * (b - a)) * 10) / 10;
  };
  const wing = (side: 1 | -1): Spire[] => {
    const row: Spire[] = [];
    for (let out = from; out < 190; out += roll(step * 0.7, step * 1.3)) {
      const h = Math.round(tall(out) * roll(0.7, 1.15));
      row.push([side < 0 ? -out : 100 + out, h, Math.round((3.4 + h * fat) * 10) / 10, -side * roll(1, 4)]);
    }
    return row;
  };
  // From left to right on both sides, so each one covers the shaded side of the one before it and not its light.
  return [...wing(-1).reverse(), ...wing(1)];
}

/**
 * Crystals growing up from the bottom edge, each with a side in the shade, a lit side and a bright cut: tones is those three. Put it in the
 * .inner of a world (ArcadeField): the ones outside the field show where there is room.
 */
export function Spires({ row, tones, className }: { row: readonly Spire[]; tones: readonly [string, string, string]; className?: string }) {
  return (
    <svg className={className} viewBox="0 0 100 140" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", overflow: "visible", pointerEvents: "none" }} aria-hidden>
      {row.map(([x, h, w, lean]) => {
        const top = 141 - h;
        const neck = top + w * 1.5;
        return (
          <g key={x}>
            <path d={`M${x - w} 141 L${x - w + lean} ${neck} L${x + lean * 1.4} ${top} L${x + w + lean} ${neck} L${x + w} 141Z`} fill={tones[0]} />
            <path d={`M${x - w} 141 L${x - w + lean} ${neck} L${x + lean * 1.4} ${top} L${x - w * 0.2 + lean} ${neck + w * 0.5} L${x - w * 0.2} 141Z`} fill={tones[1]} />
            <path d={`M${x - w + lean} ${neck} L${x + lean * 1.4} ${top} L${x - w * 0.2 + lean} ${neck + w * 0.5}Z`} fill={tones[2]} />
          </g>
        );
      })}
    </svg>
  );
}
