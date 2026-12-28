import s from "./Pop.module.css";

/*
 * The sea the bubbles rise in: a reef along the bottom, a few fish and light from the surface. It lies still and keeps to colours that
 * the water has dimmed, so whatever is bright and moves is a target. In units of a square that stands in the middle of the bottom edge,
 * 100 x 100; it goes on to both sides for as far as the screen is wide.
 */
const r1 = (n: number) => Math.round(n * 10) / 10;
type Tones = readonly [string, string, string];
const PINK: Tones = ["#b43c98", "#dc5cae", "#ff97cd"];
const VIOLET: Tones = ["#5a36cc", "#8059ec", "#b49aff"];
const CORAL: Tones = ["#c4506c", "#f07a78", "#ffb09c"];
const TEAL: Tones = ["#0f86a4", "#1fb0b4", "#7ee6d8"];
const GOLD: Tones = ["#b0708c", "#e3a06a", "#ffd18e"];

/** Coral like antlers: a stem that forks and forks again. */
function Antlers({ x, y, size, tones: [shade, color, light], turn = 0 }: { x: number; y: number; size: number; tones: Tones; turn?: number }) {
  const parts: [string, number][] = [];
  const grow = (px: number, py: number, angle: number, long: number, thick: number, left: number) => {
    const qx = px + Math.cos(angle) * long;
    const qy = py + Math.sin(angle) * long;
    parts.push([`M${r1(px)} ${r1(py)}Q${r1(px + Math.cos(angle - 0.25) * long * 0.55)} ${r1(py + Math.sin(angle - 0.25) * long * 0.55)} ${r1(qx)} ${r1(qy)}`, thick]);
    if (!left) return;
    grow(qx, qy, angle - 0.5 - left * 0.04, long * 0.74, thick * 0.78, left - 1);
    grow(qx, qy, angle + 0.44, long * 0.7, thick * 0.78, left - 1);
  };
  grow(0, 0, -Math.PI / 2, size * 0.36, size * 0.14, 3);
  const draw = (color: string, dx: number, thin: number) =>
    parts.map(([d, w], i) => <path key={i} d={d} transform={`translate(${r1(dx * size)} 0)`} stroke={color} strokeWidth={r1(w * thin)} />);
  return (
    <g transform={`translate(${x} ${y}) rotate(${turn})`} fill="none" strokeLinecap="round">
      {draw(shade, 0.022, 1.1)}
      {draw(color, 0, 0.92)}
      {draw(light, -0.022, 0.26)}
    </g>
  );
}

/** A bunch of tubes, open at the top. */
function Tubes({ x, y, size, tones: [shade, color, light] }: { x: number; y: number; size: number; tones: Tones }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${size / 100})`}>
      {([[-30, 66, 13, -7], [28, 74, 14, 8], [-4, 100, 16, 1], [-46, 36, 11, -12], [46, 42, 12, 12], [12, 48, 13, 3]] as const).map(([dx, high, w, lean]) => (
        <g key={dx} transform={`translate(${dx} 0) rotate(${lean})`}>
          <path d={`M${-w * 0.8} 6V${-high}H${w}V6Z`} fill={color} />
          <path d={`M${w * 0.3} 6V${-high}H${w}V6Z`} fill={shade} />
          <path d={`M${-w * 0.55} 4V${-high + 8}`} stroke={light} strokeWidth={w * 0.26} strokeLinecap="round" />
          <ellipse cx="0" cy={-high} rx={w} ry={w * 0.42} fill={light} />
          <ellipse cx="0" cy={-high + 1} rx={w * 0.66} ry={w * 0.25} fill={shade} />
        </g>
      ))}
    </g>
  );
}

/** A fan with ribs. */
function Fan({ x, y, size, tones: [shade, color, light], turn = 0 }: { x: number; y: number; size: number; tones: Tones; turn?: number }) {
  let ribs = "";
  let rim = "M0 0";
  for (let i = 0; i <= 10; i++) {
    const a = Math.PI * (1.08 - (i / 10) * 1.16);
    const [cx, cy] = [Math.cos(a), -Math.sin(a)];
    const reach = 0.94 + (i % 2) * 0.09;
    if (i > 0 && i < 10) ribs += `M0 -0.08L${r1(cx * reach * 88) / 100} ${r1(cy * reach * 88) / 100}`;
    rim += `${i ? "Q" : "L"}${i ? `${r1(Math.cos(a + 0.058 * Math.PI) * 112) / 100} ${r1(-Math.sin(a + 0.058 * Math.PI) * 112) / 100} ` : ""}${r1(cx * reach * 100) / 100} ${r1(cy * reach * 100) / 100}`;
  }
  return (
    <g transform={`translate(${x} ${y}) rotate(${turn}) scale(${size})`}>
      <path d={`${rim}Z`} fill={shade} transform="translate(0.05 0.03)" />
      <path d={`${rim}Z`} fill={color} />
      <path d={ribs} fill="none" stroke={light} strokeWidth="0.055" strokeLinecap="round" />
      <path d="M-0.09 0.2L-0.05 -0.2H0.05L0.09 0.2Z" fill={shade} />
    </g>
  );
}

/** Long grass, leaning with the current. */
function Grass({ x, y, size, tones: [shade, color, light] }: { x: number; y: number; size: number; tones: Tones }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${size / 100})`}>
      {([[-26, 70, 12], [24, 82, 16], [-10, 100, 14], [10, 62, 20], [-40, 46, 6], [38, 50, 22]] as const).map(([dx, high, bend], i) => (
        <path key={dx} d={`M${dx - 6} 4C${dx - 12} ${-high * 0.4} ${dx + bend} ${-high * 0.5} ${dx + bend * 0.7} ${-high}C${dx + bend + 9} ${-high * 0.5} ${dx + 2} ${-high * 0.36} ${dx + 6} 4Z`} fill={[shade, color, light][i % 3]} />
      ))}
    </g>
  );
}

function Fish({ x, y, size, tones: [shade, color, light], back = false }: { x: number; y: number; size: number; tones: Tones; back?: boolean }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${back ? -size : size} ${size})`}>
      <path d="M-0.7 0L-1.35 -0.5Q-1.15 0 -1.35 0.5Z" fill={shade} />
      <path d="M-0.1 -0.5Q0.1 -0.86 0.5 -0.72L0.3 -0.36Z" fill={shade} />
      <path d="M-0.85 0Q-0.1 -0.76 0.9 -0.06Q0.94 0 0.9 0.06Q-0.1 0.76 -0.85 0Z" fill={color} />
      <path d="M-0.6 -0.08Q0 -0.6 0.76 -0.12Q0.1 -0.3 -0.6 -0.08Z" fill={light} />
      <circle cx="0.56" cy="-0.06" r="0.085" fill="#1c2f9a" />
    </g>
  );
}

const SCHOOL = [[0, 0], [8, -5], [9, 4], [17, -1], [19, 8], [26, -7], [28, 3]] as const;
const WATER: Tones = ["#2f6be6", "#4c8bf8", "#86b4ff"];
const BUBBLES = [[-24, 44, 1.6], [-20, 30, 1], [-27, 22, 0.7], [118, 38, 1.8], [122, 24, 1.1], [115, 12, 0.7], [-150, 50, 2], [-146, 34, 1.2], [214, 30, 1.7], [219, 16, 1], [38, 60, 1.1], [41, 50, 0.7]] as const;

export function Reef() {
  return (
    <>
      <svg className={s.light} viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
        {["M12 0H22L10 100H-14Z", "M34 0H39L38 100H22Z", "M53 0H64L74 100H50Z", "M78 0H83L108 100H90Z"].map((d, i) => (
          <path key={i} d={d} fill="#bcd8ff" opacity={0.1 + (i % 2) * 0.05} />
        ))}
      </svg>
      <svg className={s.reef} viewBox="0 0 100 100" aria-hidden>
        {/* Rocks far off, then the sand. */}
        <path d="M-420 100V64C-380 44 -350 50 -320 62S-250 34 -210 50S-150 78 -110 66S-60 60 -30 74S40 84 70 74S130 50 170 62S230 36 270 48S340 74 380 58S450 50 520 66V100Z" fill="#2f69ec" />
        <path d="M-420 100V80C-370 66 -330 74 -290 78S-220 58 -180 70S-110 88 -70 82S20 88 60 86S120 74 160 80S230 62 280 74S360 84 400 76S470 70 520 80V100Z" fill="#3a5fe4" />
        {SCHOOL.map(([dx, dy], i) => (
          <Fish key={i} x={-118 + dx * 1.3} y={16 + dy * 1.3} size={4.2} tones={WATER} />
        ))}
        {SCHOOL.map(([dx, dy], i) => (
          <Fish key={i} x={224 - dx * 1.2} y={40 + dy * 1.2} size={3.8} tones={WATER} back />
        ))}
        <g fill="none" stroke="#a9ccff" strokeWidth="0.5" opacity="0.7">
          {BUBBLES.map(([x, y, r]) => (
            <circle key={x} cx={x} cy={y} r={r} />
          ))}
        </g>

        <Tubes x={-206} y={94} size={40} tones={VIOLET} />
        <Antlers x={-170} y={94} size={46} tones={PINK} turn={-6} />
        <Fan x={-126} y={94} size={22} tones={CORAL} turn={-8} />
        <Grass x={-94} y={96} size={44} tones={TEAL} />
        <Tubes x={-64} y={95} size={30} tones={VIOLET} />
        <Antlers x={-34} y={96} size={33} tones={PINK} turn={7} />
        <Fan x={-6} y={97} size={13} tones={GOLD} turn={-6} />
        <Grass x={16} y={98} size={22} tones={TEAL} />
        <Tubes x={82} y={98} size={19} tones={VIOLET} />
        <Antlers x={104} y={97} size={30} tones={CORAL} turn={-8} />
        <Grass x={130} y={96} size={40} tones={TEAL} />
        <Fan x={158} y={95} size={21} tones={PINK} turn={7} />
        <Tubes x={196} y={94} size={42} tones={VIOLET} />
        <Antlers x={234} y={94} size={44} tones={CORAL} turn={6} />
        <Grass x={268} y={95} size={46} tones={TEAL} />
        <Fan x={300} y={95} size={24} tones={GOLD} />
        <Antlers x={-250} y={94} size={42} tones={CORAL} turn={-4} />
        <Grass x={-282} y={95} size={44} tones={TEAL} />

        <path d="M-420 100V92C-360 86 -300 95 -240 91S-120 88 -60 93S40 95 100 92S200 88 260 93S380 88 520 92V100Z" fill="#7c86f2" />
        <path d="M-420 100V97C-340 92 -260 99 -180 96S-20 94 60 98S220 94 300 97S440 94 520 97V100Z" fill="#9aa0ff" />
        <Fish x={-46} y={48} size={5.4} tones={GOLD} />
        <Fish x={142} y={54} size={5} tones={PINK} back />
        {/* A starfish and a few pebbles. */}
        <path d="M46 88.6L47.6 92.2L51.6 92.6L48.6 95.2L49.5 99L46 97L42.5 99L43.4 95.2L40.4 92.6L44.4 92.2Z" fill="#f58a72" stroke="#f58a72" strokeWidth="1.6" strokeLinejoin="round" />
        <path d="M62 96.6h0M-20 95.6h0M-140 95h0M176 96h0M118 97h0M-80 97.4h0" stroke="#5a62d8" strokeWidth="3" strokeLinecap="round" />
      </svg>
    </>
  );
}
