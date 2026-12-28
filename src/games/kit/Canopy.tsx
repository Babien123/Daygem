/**
 * Trees seen from above, for the space on either side of a field that is seen from above (a meadow, a course), on a computer.
 * Put it in the .inner of a world (ArcadeField): in units of a field 100 wide and 140 tall, and nothing is cut at its edge.
 */
const r1 = (n: number) => Math.round(n * 10) / 10;

/** A crown: a round of soft lobes. */
function crown(x: number, y: number, r: number, lobes: number, turn: number): string {
  const at = (i: number) => {
    const angle = turn + (i / lobes) * Math.PI * 2;
    return `${r1(x + Math.cos(angle) * r * 0.86)} ${r1(y + Math.sin(angle) * r * 0.86)}`;
  };
  const lobe = r1(r * Math.sin(Math.PI / lobes) * 1.04);
  let d = `M${at(0)}`;
  for (let i = 1; i <= lobes; i++) d += `A${lobe} ${lobe} 0 0 1 ${at(i)}`;
  return `${d}Z`;
}

/** What a wood is made of: one path for each kind of tree and each of its three lights, so that a hundred trees are a dozen shapes. */
export interface Wood {
  kinds: [string, string, string][];
  shade: string;
  specks: string;
}

/** `from`: how far outside the field the first trees stand. kinds: how many colors there are. The same wood every time. */
export function plant(seed: number, from: number, kinds: number, top = -6, bottom = 146): Wood {
  let n = seed;
  const roll = (a: number, b: number) => {
    n = (n * 16807) % 2147483647;
    return a + (n / 2147483647) * (b - a);
  };
  const wood: Wood = { kinds: Array.from({ length: kinds }, () => ["", "", ""]), shade: "", specks: "" };
  for (const side of [-1, 1])
    for (let col = 0; from + col * 15.5 < 186; col++)
      for (let row = 0; top + (row + (col % 2) / 2) * 17.6 <= bottom; row++) {
        const r = roll(6.6, 8.9);
        // The edge of the wood is not a straight line.
        const out = from + r + col * 15.5 + roll(-1, 1) + (1.2 + Math.sin(row * 1.9 + side) * 1.8) * Math.max(0, 1 - col / 3);
        const x = side < 0 ? -out : 100 + out;
        const y = top + (row + (col % 2) / 2) * 17.6 + roll(-1.4, 1.4);
        // A gap in the wood now and then, with something small in it.
        if (roll(0, 1) > 0.9) {
          for (let i = 0; i < 3; i++) wood.specks += `M${r1(x + roll(-5, 5))} ${r1(y + roll(-5, 5))}h0`;
          continue;
        }
        const kind = wood.kinds[Math.floor(roll(0, kinds))]!;
        const turn = roll(0, 1);
        wood.shade += crown(x + 1, y + 2.4, r, 9, turn);
        kind[0] += crown(x, y, r, 9, turn);
        kind[1] += crown(x - r * 0.13, y - r * 0.16, r * 0.76, 8, turn + 0.4);
        kind[2] += crown(x - r * 0.25, y - r * 0.31, r * 0.42, 6, turn);
      }
  return wood;
}

/** tones: for each kind of tree the shaded edge, the leaves and the light on top. */
export function Canopy({ wood, tones, shade, speck, className }: { wood: Wood; tones: readonly (readonly [string, string, string])[]; shade: string; speck: string; className?: string }) {
  return (
    <svg className={className} viewBox="0 0 100 140" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", overflow: "visible", pointerEvents: "none" }} aria-hidden>
      <path d={wood.shade} fill={shade} opacity="0.55" />
      <path d={wood.specks} fill="none" stroke={speck} strokeWidth="1.7" strokeLinecap="round" />
      {wood.kinds.flatMap((lights, kind) => lights.map((d, i) => <path key={`${kind}-${i}`} d={d} fill={tones[kind]![i]} />))}
    </svg>
  );
}
