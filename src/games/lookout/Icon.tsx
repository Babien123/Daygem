import { COLORS, type Icon, MARKS, SHAPES } from "./logic";

const PATHS: Record<(typeof SHAPES)[number], string> = {
  circle: "M50 8 A42 42 0 1 1 49.9 8 Z",
  square: "M14 14 H86 V86 H14 Z",
  triangle: "M50 7 L94 88 H6 Z",
  star: "M50 4 L61.8 36 L96 37.5 L69 58.6 L78.5 91.5 L50 72 L21.5 91.5 L31 58.6 L4 37.5 L38.2 36 Z",
  heart: "M50 90 C18 68 4 52 4 33 C4 17 16 7 30 7 C40 7 46 13 50 20 C54 13 60 7 70 7 C84 7 96 17 96 33 C96 52 82 68 50 90 Z",
  diamond: "M50 3 L94 50 L50 97 L6 50 Z",
};
/** Where the marking sits, so it lands inside each outline. */
const CENTRE: Record<(typeof SHAPES)[number], number> = { circle: 50, square: 50, triangle: 62, star: 54, heart: 42, diamond: 50 };
const INK = "#1c1470";

export function IconArt({ icon, id }: { icon: Icon; id: string }) {
  const shape = SHAPES[icon.shape]!;
  const color = COLORS[icon.color]!;
  const mark = MARKS[icon.mark]!;
  const d = PATHS[shape];
  const cy = CENTRE[shape];
  if (mark === "hollow")
    return <path d={d} fill="none" stroke={color} strokeWidth={11} strokeLinejoin="round" transform="translate(50 50) scale(0.86) translate(-50 -50)" />;
  return (
    <>
      <path d={d} fill={color} stroke={INK} strokeOpacity={0.4} strokeWidth={2} strokeLinejoin="round" />
      {mark === "dot" && <circle cx={50} cy={cy} r={12} fill={INK} />}
      {mark === "stripe" && (
        <>
          <clipPath id={`c${id}`}>
            <path d={d} />
          </clipPath>
          <rect x={0} y={cy - 7.5} width={100} height={15} fill={INK} clipPath={`url(#c${id})`} />
        </>
      )}
    </>
  );
}
