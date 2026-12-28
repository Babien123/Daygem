/** One crystal: [x, height, half its width, how far its tip leans]. In units of a field 100 wide and 140 tall; x may lie outside it. */
export type Spire = readonly [number, number, number, number];

const r1 = (n: number) => Math.round(n * 10) / 10;

/** Crystals grow in bunches: a tall one, and shorter ones that lean away from it on both sides. */
export function bunch(x: number, h: number, w: number, turn = 0): Spire[] {
  return (
    [
      [0, 1, 1, 0],
      [-1.15, 0.7, 0.78, -0.2],
      [1.2, 0.62, 0.8, 0.2],
      [-2, 0.4, 0.62, -0.34],
      [2.05, 0.36, 0.64, 0.36],
      [0.3, 0.3, 0.7, 0.06],
    ] as const
  ).map(([at, high, wide, lean]) => [r1(x + at * w), r1(h * high), r1(w * wide), r1(h * high * (lean + turn))]);
}

/**
 * Crystals for the space on either side of a field, on a computer: the same ones every time. The first bunch stands `from` units outside
 * the field, then one about every `step`. tall(out) is how high they are that far out.
 */
export function flanks(seed: number, from: number, step: number, tall: (out: number) => number, fat = 0.1): Spire[] {
  let x = seed;
  const roll = (a: number, b: number) => {
    x = (x * 16807) % 2147483647;
    return a + (x / 2147483647) * (b - a);
  };
  const wing = (side: 1 | -1): Spire[][] => {
    const row: Spire[][] = [];
    for (let out = from; out < 190; out += roll(step * 0.75, step * 1.25)) {
      const h = tall(out) * roll(0.76, 1.16);
      // Toward the light in the middle.
      row.push(bunch(side < 0 ? -out : 100 + out, h, 3 + h * fat, -side * roll(0, 0.09)));
    }
    return row;
  };
  // From left to right on both sides, so each bunch covers the shaded side of the one before it and not its light.
  return [...wing(-1).reverse(), ...wing(1)].flat();
}

/**
 * Crystals growing up from the bottom edge, each with a side in the shade, a lit side and a bright cut: tones is those three. Put it in the
 * .inner of a world (ArcadeField): the ones outside the field show where there is room.
 */
export function Spires({ row, tones, className }: { row: readonly Spire[]; tones: readonly [string, string, string]; className?: string }) {
  return (
    <svg className={className} viewBox="0 0 100 140" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", overflow: "visible", pointerEvents: "none" }} aria-hidden>
      {row.map(([x, h, w, lean], i) => {
        const top = r1(141 - h);
        const neck = r1(top + w * 1.5);
        const tip = r1(x + lean * 1.2);
        const [l, m, r] = [r1(x - w), r1(x - w * 0.2), r1(x + w)];
        const [nl, nm, nr] = [r1(l + lean), r1(m + lean), r1(r + lean)];
        const fold = r1(neck + w * 0.5);
        return (
          <g key={i}>
            <path d={`M${l} 141L${nl} ${neck}L${tip} ${top}L${nr} ${neck}L${r} 141Z`} fill={tones[0]} />
            <path d={`M${l} 141L${nl} ${neck}L${tip} ${top}L${nm} ${fold}L${m} 141Z`} fill={tones[1]} />
            <path d={`M${nl} ${neck}L${tip} ${top}L${nm} ${fold}Z`} fill={tones[2]} />
          </g>
        );
      })}
    </svg>
  );
}
