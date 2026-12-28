import type { ReactNode } from "react";
import type { HueId } from "@/components/play/palette";
import { Drawing as Moment, type Picture as MomentName } from "@/games/earlier/Picture";

/**
 * A picture for every statement, picked from its words. Never one that gives the answer away: the rainbow gets a
 * cloud, the horned helmets a pair of swords. History borrows its pictures from Earlier.
 */

const W = "#fff";
const G = "#ffd34e";
const O = "#ff9a2e";
const R = "#ff5470";
const P = "#ffa3c7";
const L = "#46dc8e";
const M = "#1fb873";
const B = "#c4682c";
const S = "#7fd0ff";
const N = "#3f63f0";
const T = "rgb(var(--c-t))";
const D = "var(--c-lo)";

const STAR = "M0-10L2.9-4L9.5-3.1L4.7 1.5L5.9 8.1L0 5L-5.9 8.1L-4.7 1.5L-9.5-3.1L-2.9-4Z";
const CLOUD = "M28 70a19 19 0 0 1-1-38 25 25 0 0 1 47-4 21 21 0 0 1 3 42Z";
const twinkle = <path d="M12 18l2 5 5 2-5 2-2 5-2-5-5-2 5-2ZM90 24l1.6 4 4 1.6-4 1.6-1.6 4-1.6-4-4-1.6 4-1.6ZM88 78a2 2 0 1 0 .1 0ZM10 76a2 2 0 1 0 .1 0Z" fill={T} />;
const eye = (x: number, y: number, r = 3.6) => (
  <>
    <circle cx={x} cy={y} r={r} fill={D} />
    <circle cx={x + r * 0.3} cy={y - r * 0.35} r={r * 0.34} fill={W} />
  </>
);
const line = (d: string, stroke: string, strokeWidth: number, more?: { opacity?: number; strokeDasharray?: string }) => <path d={d} fill="none" stroke={stroke} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" {...more} />;
const both = (half: ReactNode) => (
  <>
    {half}
    <g transform="matrix(-1 0 0 1 100 0)">{half}</g>
  </>
);

function bear(fur: string, ear: string, big = false, patch = false) {
  return (
    <>
      {both(
        <>
          <circle cx={big ? 20 : 25} cy={big ? 38 : 29} r={big ? 18 : 13} fill={patch ? D : fur} />
          <circle cx={big ? 20 : 25} cy={big ? 38 : 29} r={big ? 10 : 6.5} fill={ear} />
        </>,
      )}
      <circle cx="50" cy="54" r="33" fill={fur} />
      {patch ? both(<ellipse cx="36" cy="50" rx="8.5" ry="10.5" fill={D} transform="rotate(24 36 50)" />) : null}
      {big ? <ellipse cx="50" cy="58" rx="7.5" ry="11.5" fill={D} /> : <ellipse cx="50" cy="69" rx="14" ry="11" fill={patch ? T : ear} />}
      {big ? null : <path d="M42.500 62.500h15c0 6-4 9-7.500 9s-7.500-3-7.500-9Z" fill={D} />}
      {patch ? both(<circle cx="37" cy="50" r="3.4" fill={W} />) : both(eye(35, 50, 4))}
    </>
  );
}

function cat(fur: string, stripes: string | null) {
  return (
    <>
      <path d="M16 14l22 14h24l22-14v42c0 20-15 32-34 32S16 76 16 56Z" fill={fur} strokeLinejoin="round" stroke={fur} strokeWidth="5" />
      {both(<path d="M21 21l12 8.500-12 8Z" fill={P} />)}
      {stripes && line("M50 27v13M40 28l3 10M60 28l-3 10M16 52l11 3M16 64l11-1M84 52l-11 3M84 64l-11-1", stripes, 4.5)}
      <path d="M50 64c-9-4-17 2-17 10 0 7 8 12 17 12s17-5 17-12c0-8-8-14-17-10Z" fill={W} />
      <path d="M44 63h12l-6 7Z" fill={R} />
      {line("M50 70v5m-6 3q6 1 6-3 0 4 6 3", D, 2.6)}
      {both(eye(35, 51, 5))}
      {line("M28 70L8 67M28 76L9 80M72 70l20-3M72 76l19 4", W, 2.6)}
    </>
  );
}

function longneck(body: string, neck: string, beak: string) {
  return (
    <>
      {line("M50 62v32h-8M62 62l5 16-9 4", beak, 4.5)}
      <path d="M32 54c4-16 26-20 40-12l20-6c0 16-14 30-34 30-16 0-28-2-26-12Z" fill={body} />
      <path d="M50 46c14-6 26-2 40-7-2 12-14 20-26 19-8 0-14-4-14-12Z" fill={T} opacity="0.75" />
      {line("M37 54C18 48 22 34 32 28s10-14 4-18", neck, 8.5)}
      <circle cx="35" cy="12" r="8" fill={neck} />
      <path d="M29 9L14 17l15 3Z" fill={beak} />
      {eye(34, 11, 2.4)}
    </>
  );
}

function numeral(text: string, size: number) {
  return (
    <g fontFamily="var(--font-display)" fontWeight="800" fontSize={size} textAnchor="middle">
      <text x="50" y={54 + size * 0.36} fill={O}>
        {text}
      </text>
      <text x="50" y={49 + size * 0.36} fill={G}>
        {text}
      </text>
      {twinkle}
    </g>
  );
}

const drop = (main: string, shade: string) => (
  <>
    <path d="M50 6c15 20 30 37 30 56a30 30 0 0 1-60 0c0-19 15-36 30-56Z" fill={main} />
    <path d="M50 6c15 20 30 37 30 56a30 30 0 0 1-30 30c13-7 20-19 20-32C70 42 60 25 50 6Z" fill={shade} />
    {line("M31 60a19 19 0 0 0 9 17", shade, 5)}
  </>
);

const OWN = {
  /* ---- space ---- */
  sun: (
    <>
      {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => (
        <path key={a} d="M50 5v11" stroke={O} strokeWidth="7" strokeLinecap="round" transform={`rotate(${a} 50 50)`} />
      ))}
      <circle cx="50" cy="50" r="26" fill={G} />
      <path d="M50 24a26 26 0 0 1 0 52 33 33 0 0 0 0-52Z" fill={O} opacity="0.75" />
      {line("M33 45a18 18 0 0 1 12-12", W, 5)}
    </>
  ),
  moon: (
    <>
      {twinkle}
      <circle cx="50" cy="50" r="36" fill={W} />
      <path d="M50 14a36 36 0 0 1 0 72 46 46 0 0 0 0-72Z" fill={T} />
      <path d="M36 30a8.500 8.500 0 1 0 .1 0ZM56 58a7 7 0 1 0 .1 0ZM34 62a5 5 0 1 0 .1 0ZM58 27a4 4 0 1 0 .1 0Z" fill={T} />
    </>
  ),
  comet: (
    <>
      {line("M56 42L12 80", T, 10)}
      {line("M66 54L28 92", O, 8)}
      {line("M50 28L14 54", W, 6)}
      <path d={STAR} fill={G} transform="translate(65 36) rotate(14) scale(2.9)" stroke={G} strokeWidth="1.500" strokeLinejoin="round" />
      <path d="M57 26l7-9 2 11Z" fill={W} opacity="0.8" />
    </>
  ),
  galaxy: (
    <>
      <g transform="rotate(-24 50 50)">
        {line("M50 50c9-14 34-10 35 6 2 20-29 31-55 21", W, 8)}
        {line("M50 50c-9 14-34 10-35-6-2-20 29-31 55-21", T, 8)}
        <ellipse cx="50" cy="50" rx="15" ry="11" fill={G} />
      </g>
      {twinkle}
    </>
  ),
  /* ---- the earth ---- */
  wave: (
    <>
      <circle cx="78" cy="22" r="13" fill={G} />
      <path d="M2 90V64c18-2 18-38 48-40 22-1 34 16 31 32-4-11-17-14-24-5-7 11 5 25 41 21v18Z" fill={W} />
      <path d="M2 90V77c22-2 24-32 42-38-8 18 4 40 54 42v9Z" fill={S} />
      {line("M58 78q10 6 20 4", W, 4)}
    </>
  ),
  cloud: (
    <>
      <path d={CLOUD} fill={W} />
      <path d="M28 70A19 19 0 0 1 10 58c16 8 62 8 87-6a21 21 0 0 1-20 18Z" fill={T} />
      {line("M30 80l-4 10M50 80l-4 10M70 80l-4 10", T, 5)}
    </>
  ),
  storm: (
    <>
      <g transform="translate(0 -14)">
        <path d={CLOUD} fill={W} />
        <path d="M28 70A19 19 0 0 1 10 58c16 8 62 8 87-6a21 21 0 0 1-20 18Z" fill={T} />
      </g>
      <path d="M57 44L34 72h14l-7 24 28-33H54l9-19Z" fill={G} stroke={G} strokeWidth="2" strokeLinejoin="round" />
      {line("M24 66l-5 13M80 66l-5 13", T, 5)}
    </>
  ),
  drop: drop(W, T),
  iceberg: (
    <>
      <path d="M48 8L82 52H16L30 26Z" fill={W} />
      <path d="M48 8L82 52H54Z" fill={T} />
      <path d="M12 58h78L74 84 46 95 24 80Z" fill={T} opacity="0.6" />
      <path d="M12 58h36l-2 37-22-15Z" fill={W} opacity="0.45" />
      {line("M2 56q8-7 16 0t16 0 16 0 16 0 16 0 16 0", W, 4.5)}
    </>
  ),
  cactus: (
    <>
      <circle cx="76" cy="24" r="14" fill={G} />
      <path d="M2 92q48-24 96 0Z" fill={O} />
      {line("M48 84V24", L, 18)}
      {line("M48 64H26V44", L, 12)}
      {line("M48 54h24V38", L, 12)}
      {line("M43 26v52M57 32v44M24 46v14M72 42v8", M, 3, { strokeDasharray: "3 8" })}
    </>
  ),
  diamond: (
    <>
      <path d="M26 18h48l20 25-44 48L6 43Z" fill={W} />
      <path d="M6 43h88L50 91Z" fill={S} />
      <path d="M36 43h28L50 91Z" fill={W} />
      <path d="M26 18l10 25H6ZM74 18L64 43h30Z" fill={T} />
      <path d="M88 8l2.400 6 6 2.400-6 2.400-2.400 6-2.400-6-6-2.400 6-2.400Z" fill={G} />
    </>
  ),
  tree: (
    <>
      <ellipse cx="50" cy="91" rx="34" ry="5" fill={T} opacity="0.6" />
      <path d="M44 54h12l3 37H41Z" fill={B} />
      <path d="M50 6a24 24 0 0 1 22 18 19 19 0 0 1 2 37H26a19 19 0 0 1 2-37A24 24 0 0 1 50 6Z" fill={L} />
      <path d="M74 61a19 19 0 0 0 18-19c-10 9-30 13-50 11-12-1-22-5-28-10a19 19 0 0 0 12 18Z" fill={M} />
      {line("M36 26a15 15 0 0 1 12-9", W, 5, { opacity: 0.6 })}
    </>
  ),
  atom: (
    <>
      {[0, 60, 120].map((a, i) => (
        <g key={a} transform={`rotate(${a} 50 50)`}>
          <ellipse cx="50" cy="50" rx="42" ry="16" fill="none" stroke={i === 1 ? T : W} strokeWidth="4.500" />
          <circle cx={i === 1 ? 9 : 91} cy="50" r="6.500" fill={i === 2 ? R : G} />
        </g>
      ))}
      <circle cx="50" cy="50" r="10" fill={O} />
      <circle cx="47" cy="47" r="3.500" fill={W} opacity="0.7" />
    </>
  ),
  thermometer: (
    <>
      <path d="M39 17a11 11 0 0 1 22 0v41a20 20 0 1 1-22 0Z" fill={W} />
      {line("M50 30v40", R, 8)}
      <circle cx="50" cy="75" r="12.500" fill={R} />
      <circle cx="46" cy="71" r="3.500" fill={W} opacity="0.7" />
      {line("M70 18h12M70 30h7M70 42h12M70 54h7", T, 4.5)}
    </>
  ),
  cutlery: (
    <>
      {line("M22 10v20c0 14 22 14 22 0V10M33 10v78", W, 7)}
      <path d="M60 8c16 6 20 28 16 46H60Z" fill={W} />
      <path d="M68 13c8 9 10 25 8 41h-8Z" fill={T} />
      <path d="M60 54h12v32a6 6 0 0 1-12 0Z" fill={G} />
      {line("M33 60v28", G, 8)}
    </>
  ),
  feather: (
    <>
      <path d="M88 8C50 8 24 34 24 74 62 76 90 50 88 8Z" fill={W} />
      <path d="M88 8C76 34 54 56 24 74c38 2 66-24 64-66Z" fill={T} />
      {line("M84 13C62 40 40 62 11 92", O, 4.5)}
      {line("M46 50l-5-17M60 36l-3-15M54 48l19 1M41 60l20 1", D, 2.8, { opacity: 0.5 })}
    </>
  ),
  /* ---- plants and food ---- */
  banana: (
    <>
      <path d="M17 20c-5 40 20 70 66 68 7 0 9-8 2-11C54 72 35 52 31 19Z" fill={G} />
      {line("M24 24c0 32 22 54 56 58", O, 4)}
      <path d="M17 21l14-2-1-10H19Z" fill={B} />
      <circle cx="86" cy="82" r="5" fill={B} />
    </>
  ),
  tomato: (
    <>
      <path d="M50 26c26-8 42 6 42 28 0 24-18 36-42 36S8 78 8 54c0-22 16-36 42-28Z" fill={R} />
      <path d="M50 30L29 20l16-1 5-15 5 15 16 1Z" fill={L} stroke={L} strokeWidth="4" strokeLinejoin="round" />
      {line("M19 52a22 22 0 0 1 10-15", W, 6, { opacity: 0.6 })}
    </>
  ),
  strawberry: (
    <>
      <path d="M50 94C26 80 11 56 16 38c4-13 20-15 34-8 14-7 30-5 34 8 5 18-10 42-34 56Z" fill={R} />
      <path d="M50 37L26 24l17-2 7-16 7 16 17 2Z" fill={L} stroke={L} strokeWidth="4" strokeLinejoin="round" />
      <path d="M29 45l3 6M27 60l3 6M42 52l3 6M41 68l3 6M57 52l-1 6M55 72l-1 6M70 45l-3 6M69 61l-3 6" stroke={G} strokeWidth="4" strokeLinecap="round" />
    </>
  ),
  pineapple: (
    <>
      <path d="M50 42C34 36 27 23 27 9c9 4 14 9 17 15 0-9 2-15 6-22 4 7 6 13 6 22 3-6 8-11 17-15 0 14-7 27-23 33Z" fill={L} />
      <path d="M50 42c-6-12-6-27 0-40 6 13 6 28 0 40Z" fill={M} />
      <ellipse cx="50" cy="66" rx="25" ry="30" fill={G} />
      {line("M30 50l30 40M42 38l31 41M70 50L40 90M58 38L27 79", O, 3.4)}
    </>
  ),
  peanut: (
    <>
      <path d="M32 10c16-5 29 6 29 22 0 8 3 11 9 17 15 15 8 43-16 43-22 0-35-18-32-37 1-8-4-11-6-20-2-11 4-21 16-25Z" fill={O} />
      <path d="M44 9c12 2 17 11 17 23 0 8 3 11 9 17 15 15 8 43-16 43 16-8 14-26 4-37-8-9-8-12-8-22 0-10-2-18-6-24Z" fill={B} opacity="0.55" />
      <path d="M32 24a3 3 0 1 0 .1 0ZM44 32a3 3 0 1 0 .1 0ZM30 40a3 3 0 1 0 .1 0ZM34 60a3 3 0 1 0 .1 0ZM48 54a3 3 0 1 0 .1 0ZM46 72a3 3 0 1 0 .1 0Z" fill={G} />
    </>
  ),
  bamboo: (
    <>
      {[24, 48, 72].map((x, i) => (
        <g key={x}>
          <path d={`M${x} 95V${[14, 4, 22][i]}`} stroke={i === 1 ? L : M} strokeWidth="13" strokeLinecap="round" />
          <path d={`M${x - 5} ${[34, 28, 44][i]}h10M${x - 5} ${[62, 56, 72][i]}h10`} stroke={W} strokeWidth="4" strokeLinecap="round" />
        </g>
      ))}
      <path d="M54 34c8-14 22-18 36-14-4 14-20 22-36 14ZM42 62c-10-12-22-12-34-6 8 12 22 14 34 6Z" fill={L} />
    </>
  ),
  coffee: (
    <>
      <ellipse cx="45" cy="89" rx="38" ry="6" fill={T} opacity="0.7" />
      {line("M72 46h6a11 11 0 0 1 0 23h-9", W, 8)}
      <path d="M14 38h60v24a25 25 0 0 1-25 25H39a25 25 0 0 1-25-25Z" fill={W} />
      <ellipse cx="44" cy="39" rx="30" ry="8" fill={T} />
      <ellipse cx="44" cy="40" rx="24" ry="5.500" fill={B} />
      {line("M34 26c-6-8 6-10 0-20M54 26c-6-8 6-10 0-20", W, 5, { opacity: 0.8 })}
    </>
  ),
  rice: (
    <>
      <path d="M16 48c4-22 20-30 34-30s30 8 34 30Z" fill={W} />
      <path d="M30 34l6-3M48 26l6 2M64 34l5 4M42 40l6-2" stroke={T} strokeWidth="4" strokeLinecap="round" />
      <path d="M6 48h88c0 24-16 40-34 40H40C22 88 6 72 6 48Z" fill={R} />
      <path d="M6 48h88c0 4 0 7-1 10H7c-1-3-1-6-1-10Z" fill={G} />
    </>
  ),
  salad: (
    <>
      <path d="M12 48c-4-14 10-20 16-14 0-14 18-18 22-6 6-10 24-8 22 6 10-4 18 4 14 14Z" fill={L} />
      <path d="M28 34c4 4 6 8 6 14M50 28c-2 8-2 12 0 20M72 34c-4 4-6 8-6 14" stroke={M} strokeWidth="4" strokeLinecap="round" />
      <circle cx="38" cy="42" r="8" fill={R} />
      <path d="M56 32l12 4-4 12-12-4Z" fill={G} />
      <path d="M6 48h88c0 24-16 40-34 40H40C22 88 6 72 6 48Z" fill={W} />
      <path d="M90 63c-5 15-17 25-30 25H40c-7 0-14-3-20-8 24 6 54 2 70-17Z" fill={T} />
    </>
  ),
  honey: (
    <>
      <path d="M22 32h56c6 6 9 13 9 24v18c0 11-7 18-18 18H31c-11 0-18-7-18-18V56c0-11 3-18 9-24Z" fill={G} />
      <path d="M78 32c6 6 9 13 9 24v18c0 11-7 18-18 18H53c18-4 24-14 24-30 0-12-2-22-8-30Z" fill={O} />
      <path d="M24 12h52a6 6 0 0 1 6 6v10a6 6 0 0 1-6 6H24a6 6 0 0 1-6-6V18a6 6 0 0 1 6-6Z" fill={R} />
      <path d="M50 44l15 8.500v17L50 78l-15-8.500v-17Z" fill={W} />
      <path d="M50 53l7 4v8l-7 4-7-4v-8Z" fill={O} />
    </>
  ),
  chocolate: (
    <g transform="rotate(8 50 50)">
      <path d="M22 6h56a5 5 0 0 1 5 5v52H17V11a5 5 0 0 1 5-5Z" fill={W} />
      <path d="M24 13h15v14H24ZM43 13h15v14H43ZM62 13h15v14H62ZM24 31h15v14H24ZM43 31h15v14H43ZM62 31h15v14H62Z" fill={T} />
      <path d="M12 48l8 5 7-5 8 5 7-5 8 5 8-5 7 5 8-5 7 5 8-5v42a5 5 0 0 1-5 5H17a5 5 0 0 1-5-5Z" fill={R} />
      <path d="M12 66h76v13H12Z" fill={G} />
    </g>
  ),
  chilli: (
    <>
      <path d="M27 28c-4 38 16 60 58 64 7 0 8-6 2-9C66 72 60 54 58 28c-2-14-29-14-31 0Z" fill={R} />
      {line("M42 20c-3-9 1-14 9-16", M, 8)}
      <path d="M26 27c2-14 30-14 33 0-6 5-10 0-16 4-6-4-12 1-17-4Z" fill={L} />
      {line("M36 42c1 14 7 25 17 32", W, 5, { opacity: 0.6 })}
    </>
  ),
  cookie: (
    <>
      <path d="M52 62l40 13-4 12-42-14Z" fill={W} />
      <path d="M62 71l18 6" stroke={R} strokeWidth="3" strokeLinecap="round" />
      <path d="M5 54C10 24 40 12 50 32 60 12 90 24 95 54 86 74 62 72 50 52 38 72 14 74 5 54Z" fill={G} />
      <path d="M50 32c-2 8-2 14 0 20 12 20 36 22 45 2-14 6-34 2-45-22Z" fill={O} />
      {line("M17 48c3-9 9-14 17-16", W, 5, { opacity: 0.7 })}
    </>
  ),
  sunflower: (
    <>
      {line("M50 56v40", M, 7)}
      <path d="M50 84c4-14 16-18 30-15-3 14-16 21-30 15ZM50 92c-5-12-16-16-28-12 4 12 16 17 28 12Z" fill={L} />
      {Array.from({ length: 12 }, (_, i) => (
        <ellipse key={i} cx="50" cy="13" rx="7.500" ry="13" fill={i % 2 ? O : G} transform={`rotate(${i * 30} 50 38)`} />
      ))}
      <circle cx="50" cy="38" r="15" fill={B} />
      <path d="M46 33a2 2 0 1 0 .1 0ZM54 33a2 2 0 1 0 .1 0ZM50 40a2 2 0 1 0 .1 0ZM42 41a2 2 0 1 0 .1 0ZM58 41a2 2 0 1 0 .1 0Z" fill={G} />
    </>
  ),
  flytrap: (
    <>
      {line("M50 60v34", M, 7)}
      <path d="M50 88c5-13 17-17 32-14-4 13-18 20-32 14Z" fill={L} />
      {both(
        <>
          {line("M12 22L4 14M10 34L0 32M14 48L4 52M24 58l-6 9M22 16l-3-10", W, 4)}
          <path d="M50 64C22 66 6 42 16 14c22 2 36 24 34 50Z" fill={L} />
          <path d="M48 59C28 58 16 40 21 21c15 4 27 20 27 38Z" fill={R} />
        </>,
      )}
    </>
  ),
  mushroom: (
    <>
      <path d="M36 50h28c-2 14 1 24 6 35 2 5-2 8-7 8H37c-5 0-9-3-7-8 5-11 8-21 6-35Z" fill={W} />
      <path d="M52 50h12c-2 14 1 24 6 35 2 5-2 8-7 8H52c5-14 4-28 0-43Z" fill={T} />
      <path d="M6 52C6 26 26 6 50 6s44 20 44 46c0 8-88 8-88 0Z" fill={R} />
      <path d="M50 14a9 9 0 1 0 .1 0ZM26 28a7 7 0 1 0 .1 0ZM75 28a8 8 0 1 0 .1 0ZM50 39a5 5 0 1 0 .1 0Z" fill={W} />
    </>
  ),
  carrot: (
    <>
      <path d="M62 40C55 22 62 10 72 4c0 9 0 14 3 19 5-5 12-7 21-4-3 13-16 23-34 21Z" fill={L} />
      <path d="M68 32c9 9 5 18-4 27L22 92c-8 5-15-2-10-10L40 40c8-12 19-17 28-8Z" fill={O} />
      {line("M42 46l11 9M30 64l9 7M56 40l6 5", W, 4, { opacity: 0.65 })}
    </>
  ),
  ketchup: (
    <>
      <path d="M39 18h22v8c10 6 16 15 16 28v32a8 8 0 0 1-8 8H31a8 8 0 0 1-8-8V54c0-13 6-22 16-28Z" fill={R} />
      <path d="M37 4h26a3 3 0 0 1 3 3v11a3 3 0 0 1-3 3H37a3 3 0 0 1-3-3V7a3 3 0 0 1 3-3Z" fill={W} />
      <path d="M23 50h54v30H23Z" fill={W} />
      <circle cx="50" cy="66" r="10" fill={R} />
      <path d="M50 58l-8-3 6-1 2-5 2 5 6 1Z" fill={M} />
      {line("M35 36l-3 7", W, 5, { opacity: 0.7 })}
    </>
  ),
  /* ---- animals ---- */
  bat: (
    <>
      <path d="M50 78c-5-15-13-17-20-11-4-12-12-16-22-12 1-12-2-21-8-27 16-6 30-3 40 8l2-14 8 8 8-8 2 14c10-11 24-14 40-8-6 6-9 15-8 27-10-4-18 0-22 12-7-6-15-4-20 11Z" fill={W} />
      <ellipse cx="50" cy="50" rx="10" ry="18" fill={T} />
      {both(eye(45.5, 41, 3))}
      <path d="M46 49l2 5 2-5ZM50 49l2 5 2-5Z" fill={W} />
    </>
  ),
  ostrich: longneck(W, P, O),
  flamingo: longneck(P, P, W),
  goldfish: (
    <>
      <path d="M66 50L95 26c-4 16-4 32 0 48Z" fill={G} />
      <path d="M30 30c8-18 26-20 38-10L56 36ZM36 68c4 12 14 14 22 10l-6-12Z" fill={G} />
      <path d="M5 52c8-20 24-27 40-26s26 14 28 24c-2 12-14 26-30 26S12 70 5 52Z" fill={O} />
      {line("M38 38c6 8 6 18 0 27M50 38c6 8 6 18 0 27", G, 4)}
      <circle cx="23" cy="46" r="7" fill={W} />
      {eye(22, 46, 4)}
      <path d="M10 16a5 5 0 1 0 .1 0ZM20 5a3.400 3.400 0 1 0 .1 0Z" fill={T} />
    </>
  ),
  whale: (
    <>
      {line("M38 24c0-9-7-13-13-10M38 24c0-9 7-13 13-10M38 24v-8", T, 5)}
      <path d="M4 58c0-22 18-33 40-31 20 2 28 14 32 22 3-6 5-11 4-19 6 3 9 6 10 11 3-3 6-4 10-4 0 16-8 26-18 32-6 12-18 21-36 21C20 90 4 80 4 58Z" fill={S} />
      <path d="M5 64c18 9 42 9 64 1-7 17-18 25-33 25C18 90 7 80 5 64Z" fill={W} />
      {line("M14 74l4 8M26 76l3 10M38 76l2 9", T, 3.4)}
      {eye(24, 53, 4)}
    </>
  ),
  shark: (
    <>
      <path d="M44 32L60 6l10 30Z" fill={S} />
      <path d="M2 56C18 30 54 22 78 46L98 24c-6 14-6 32 0 48L76 64C56 86 18 82 2 56Z" fill={S} />
      <path d="M2 56c20 9 50 13 74 8C56 86 18 82 2 56Z" fill={W} />
      <path d="M44 66l14 24 8-22Z" fill={S} />
      {line("M42 48v12M50 47v13M34 50v9", N, 3.4)}
      {eye(22, 48, 4)}
    </>
  ),
  penguin: (
    <>
      <path d="M22 52C12 58 8 70 10 80l14-8ZM78 52c10 6 14 18 12 28l-14-8Z" fill={N} />
      <path d="M50 4c20 0 30 18 30 44S70 92 50 92 20 74 20 48 30 4 50 4Z" fill={N} />
      <path d="M50 34c14-14 24 4 23 24S62 90 50 90 28 78 27 58s9-38 23-24Z" fill={W} />
      {both(
        <>
          <circle cx="40" cy="25" r="7.500" fill={W} />
          <circle cx="41" cy="25" r="3.600" fill={D} />
          <ellipse cx="38" cy="92" rx="12" ry="5" fill={O} />
        </>,
      )}
      <path d="M42 33h16l-8 10Z" fill={O} />
    </>
  ),
  koala: bear(T, W, true),
  panda: bear(W, D, false, true),
  polar: bear(W, T),
  spider: (
    <>
      {line("M50 0v18", T, 3)}
      {both(line("M38 40C22 34 20 20 10 18M36 48C18 46 14 38 4 42M36 58C20 60 16 72 6 70M40 68C30 76 28 88 18 92", W, 4.6))}
      <ellipse cx="50" cy="62" rx="20" ry="23" fill={W} />
      <circle cx="50" cy="33" r="14" fill={W} />
      <path d="M50 50l8 9-8 9 8 9H42l8-9-8-9Z" fill={R} />
      {both(eye(44.5, 31, 3.6))}
    </>
  ),
  camel: (
    <>
      <path d="M12 58c3-11 9-15 16-14 1-18 16-22 21-4 4-18 20-16 20 2 5 2 6 6 7 11 4-4 4-12 4-24 0-9 5-14 14-14 5 0 7 5 4 8l-8 4c1 25-3 38-14 43v24h-9V76H34v18h-9V75c-8-2-14-8-13-17Z" fill={O} />
      <path d="M28 44c1-18 16-22 21-4 4-18 20-16 20 2-8 8-32 10-41 2Z" fill={G} />
      {eye(88, 22, 2.6)}
      {line("M12 58c-4 4-6 10-5 16", O, 4)}
      <path d="M2 95q48-8 96 0Z" fill={G} />
    </>
  ),
  starfish: (
    <>
      <path d={STAR} transform="translate(50 53) scale(3.6)" fill={O} stroke={O} strokeWidth="3.600" strokeLinejoin="round" />
      <path d="M50 18v17M20 46l15 5M80 46l-15 5M32 82l9-14M68 82l-9-14" stroke={G} strokeWidth="5" strokeLinecap="round" strokeDasharray="1 7.500" />
      {both(eye(43, 51, 4))}
      {line("M45 60q5 5 10 0", D, 3)}
    </>
  ),
  paw: (
    <>
      <path d="M50 46c14 0 28 14 28 28 0 12-10 16-28 16s-28-4-28-16c0-14 14-28 28-28Z" fill={W} />
      <path d="M50 58c8 0 16 8 16 17 0 6-6 8-16 8s-16-2-16-8c0-9 8-17 16-17Z" fill={P} />
      {both(
        <>
          <ellipse cx="17" cy="44" rx="10" ry="13" fill={W} transform="rotate(-24 17 44)" />
          <ellipse cx="37" cy="23" rx="10.500" ry="14" fill={W} transform="rotate(-8 37 23)" />
          <ellipse cx="17" cy="46" rx="5" ry="7" fill={P} transform="rotate(-24 17 46)" />
          <ellipse cx="37" cy="25" rx="5" ry="7.500" fill={P} transform="rotate(-8 37 25)" />
        </>,
      )}
    </>
  ),
  cow: (
    <>
      {both(
        <>
          {line("M28 26C16 24 12 14 16 6", G, 8)}
          <path d="M24 34C12 28 3 32 2 40c6 8 18 8 26 4Z" fill={P} />
        </>,
      )}
      <path d="M24 26c8-8 44-8 52 0 4 18 0 34-4 46H28c-4-12-8-28-4-46Z" fill={W} />
      <path d="M24 26c5-5 16-7 26-6 0 14-6 26-22 28-4-8-6-14-4-22Z" fill={B} />
      <ellipse cx="50" cy="75" rx="29" ry="18" fill={P} />
      {both(<ellipse cx="40" cy="73" rx="4.500" ry="5.500" fill={R} />)}
      {both(eye(36, 44, 4.4))}
    </>
  ),
  bird: (
    <>
      {line("M42 74v18M54 74v18M34 92h28", O, 4.5)}
      <path d="M28 46L2 40l12 26c8 4 18 0 22-6Z" fill={N} />
      <path d="M22 52c4-16 18-14 28-24 8-14 32-14 34 6 2 22-10 44-34 44-18 0-30-10-28-26Z" fill={S} />
      <path d="M82 26l17 7-17 7Z" fill={O} />
      <path d="M26 50c16-9 34-2 40 11-12 13-36 11-40-11Z" fill={W} />
      <circle cx="69" cy="29" r="6.500" fill={W} />
      {eye(70, 29, 3.8)}
    </>
  ),
  octopus: (
    <>
      {both(line("M44 58c0 20-4 30-12 32M36 58c-2 14-8 22-20 20M30 54C22 62 12 62 6 54", R, 9))}
      <path d="M20 40a30 32 0 0 1 60 0c0 14-6 26-30 26S20 54 20 40Z" fill={R} />
      <path d="M50 8a30 32 0 0 1 30 32c0 14-6 26-30 26 14-6 18-18 18-30S62 14 50 8Z" fill={P} opacity="0.5" />
      {both(
        <>
          <circle cx="39" cy="42" r="8" fill={W} />
          <circle cx="40" cy="43" r="4" fill={D} />
        </>,
      )}
      {line("M45 56q5 4 10 0", W, 3)}
    </>
  ),
  bee: (
    <>
      <ellipse cx="42" cy="26" rx="14" ry="22" fill={W} opacity="0.9" transform="rotate(-28 42 26)" />
      <ellipse cx="66" cy="26" rx="13" ry="21" fill={T} opacity="0.95" transform="rotate(22 66 26)" />
      <path d="M86 60l13 3-12 5Z" fill={W} />
      <path d="M12 60c0-16 16-24 38-24s38 10 38 26-16 26-38 26S12 78 12 60Z" fill={G} />
      <path d="M42 36h12c3 16 3 36 0 52H42c3-16 3-36 0-52ZM66 38c5 2 9 4 12 7 2 12 2 22 0 34-3 3-7 5-12 7 3-16 3-32 0-48Z" fill={B} />
      {eye(26, 56, 4.6)}
      {line("M20 40c-2-8-6-12-12-12M28 37c0-8-2-14-6-18", B, 3.6)}
    </>
  ),
  ant: (
    <>
      {line("M46 58L34 88M52 60l2 30M58 58l16 30M44 50L34 28M54 48l2-22M60 50l14-20", R, 4.6)}
      {line("M14 44C8 34 10 26 16 20M22 42c0-10 4-16 10-18", R, 4)}
      <circle cx="20" cy="54" r="14" fill={R} />
      <ellipse cx="50" cy="55" rx="16" ry="10.500" fill={O} />
      <ellipse cx="79" cy="54" rx="19" ry="16" fill={R} />
      {line("M72 44a14 14 0 0 1 12-1", W, 4, { opacity: 0.7 })}
      <circle cx="15" cy="52" r="5" fill={W} />
      <circle cx="14.500" cy="52" r="2.600" fill={D} />
    </>
  ),
  mosquito: (
    <>
      <ellipse cx="60" cy="24" rx="11" ry="25" fill={W} opacity="0.85" transform="rotate(42 60 24)" />
      <ellipse cx="44" cy="22" rx="10" ry="23" fill={T} opacity="0.9" transform="rotate(12 44 22)" />
      {line("M40 54L22 68l4 26M50 56l-6 16 6 22M60 58l12 12-2 24", W, 3.6)}
      {line("M24 52L4 66", R, 4)}
      <path d="M46 42c18 0 36 16 48 34-22 2-42-4-52-18Z" fill={R} />
      <path d="M58 45l-4 22M70 52l-5 20M81 62l-4 13" stroke={W} strokeWidth="4" />
      <circle cx="44" cy="50" r="12" fill={O} />
      <circle cx="29" cy="50" r="9" fill={W} />
      {eye(27, 49, 3.6)}
    </>
  ),
  snake: (
    <>
      {line("M14 86h54c18 0 18-24 0-24H36c-18 0-18-24 0-24h20", L, 15)}
      {line("M20 86h46c14 0 16-24 0-24H38c-14 0-16-24 0-24h14", G, 4, { strokeDasharray: "1 10" })}
      <path d="M52 28c12-8 34-6 36 8 0 14-22 18-36 10Z" fill={L} />
      {line("M88 36h7l4-4M95 36l4 4", R, 3)}
      <circle cx="74" cy="32" r="4.600" fill={W} />
      <circle cx="75" cy="32" r="2.400" fill={D} />
    </>
  ),
  giraffe: (
    <>
      <path d="M40 98L46 40h20l10 58Z" fill={G} />
      <path d="M50 52l8 3-2 8-8-1ZM62 62l6 3 1 8-7-2ZM48 74l9 2-1 9-9-1ZM64 82l8 2 1 9-8-2Z" fill={O} />
      {line("M54 18V6M66 18V6", O, 5)}
      <circle cx="54" cy="6" r="4" fill={B} />
      <circle cx="66" cy="6" r="4" fill={B} />
      <path d="M44 24L28 16c-2 8 4 14 14 14ZM74 24l16-8c2 8-4 14-14 14Z" fill={G} />
      <path d="M44 22c4-8 28-8 32 0 2 10-2 20-8 28H50c-4-8-8-18-6-28Z" fill={G} />
      <ellipse cx="59" cy="47" rx="15" ry="10" fill={W} />
      <path d="M54 45a2 2 0 1 0 .1 0ZM64 45a2 2 0 1 0 .1 0Z" fill={O} />
      {eye(51, 30, 3.6)}
      {eye(68, 30, 3.6)}
    </>
  ),
  butterfly: (
    <>
      {both(
        <>
          <path d="M48 50C42 12 4 0 4 30c0 22 24 28 44 20Z" fill={O} />
          <path d="M48 50C20 46 6 60 14 76c8 16 30 8 34-26Z" fill={R} />
          <circle cx="22" cy="30" r="8.500" fill={G} />
          <circle cx="28" cy="68" r="6" fill={W} />
          {line("M49 28C46 18 40 12 34 10", W, 3.4)}
        </>,
      )}
      <path d="M50 24c4 0 6 6 6 26s-2 32-6 32-6-12-6-32 2-26 6-26Z" fill={W} />
    </>
  ),
  elephant: (
    <>
      {both(
        <>
          <path d="M32 22C12 8-2 26 4 48c4 16 20 22 32 10Z" fill={S} />
          <path d="M30 30C18 22 10 32 14 46c2 8 12 12 18 6Z" fill={P} />
          <path d="M36 62c-4 6-6 12-5 20 6-2 10-8 12-14Z" fill={W} />
        </>,
      )}
      <path d="M50 10c18 0 28 14 26 32-1 12-8 18-13 22v14c0 14-22 18-26 4 0-5 7-6 9-1 2 3 5 1 5-3V66C36 64 25 54 24 42c-2-18 8-32 26-32Z" fill={T} />
      {both(eye(38, 38, 4))}
      {line("M45 58h12M46 66h12M48 74h11", S, 3)}
    </>
  ),
  turtle: (
    <>
      <path d="M22 66h16l-4 18H22ZM62 66h16v18H66Z" fill={G} />
      <path d="M76 58c2-14 20-18 22-4 2 12-8 18-20 16Z" fill={G} />
      <path d="M10 66l-8 8 14 1Z" fill={G} />
      <path d="M8 66a36 38 0 0 1 72 0Z" fill={L} />
      <path d="M36 34h16l8 14-8 14H36l-8-14Z" fill={M} />
      <path d="M36 34l-6-6M52 34l6-6M60 48h18M28 48H12M36 62v4M52 62v4" stroke={M} strokeWidth="4" />
      <path d="M6 64h76a4 4 0 0 1 0 8H6a4 4 0 0 1 0-8Z" fill={W} />
      {eye(89, 52, 3)}
    </>
  ),
  dino: (
    <>
      <path d="M2 74c16-2 16-28 40-28 12 0 16 4 21 3 7-1 7-14 7-25 0-20 28-20 28 0 0 8-6 9-14 9 1 24-2 40-14 46v16H60V80H44v15H34V79C22 78 14 74 2 74Z" fill={L} />
      <path d="M34 47l7-12 6 11 8-9 4 12M70 32l-9-3 8-6-6-7 10-1" fill={O} />
      <path d="M40 58a4 4 0 1 0 .1 0ZM54 58a3 3 0 1 0 .1 0ZM48 68a3 3 0 1 0 .1 0Z" fill={M} />
      {eye(84, 20, 3.6)}
      {line("M88 28h7", M, 2.8)}
    </>
  ),
  rabbit: (
    <>
      {both(
        <>
          <ellipse cx="34" cy="26" rx="11" ry="25" fill={W} transform="rotate(-10 34 26)" />
          <ellipse cx="34" cy="28" rx="5" ry="18" fill={P} transform="rotate(-10 34 28)" />
        </>,
      )}
      <path d="M50 38c18 0 30 12 30 27S68 92 50 92 20 80 20 65s12-27 30-27Z" fill={W} />
      {both(
        <>
          {eye(37, 60, 4.4)}
          <ellipse cx="30" cy="73" rx="6.500" ry="4.500" fill={P} />
        </>,
      )}
      <path d="M45 67h10l-5 6Z" fill={R} />
      {line("M50 73v4m-6 3q6 1 6-3 0 4 6 3", D, 2.6)}
    </>
  ),
  jellyfish: (
    <>
      {line("M26 52c-6 12 6 18 0 34M42 54c-6 14 6 20 0 38M58 54c6 14-6 20 0 38M74 52c6 12-6 18 0 34", T, 5)}
      <path d="M12 48a38 40 0 0 1 76 0c-6 10-14 10-19 2-5 8-14 8-19 0-5 8-14 8-19 0-5 8-13 8-19-2Z" fill={P} />
      {line("M26 34a26 26 0 0 1 16-16", W, 6, { opacity: 0.8 })}
      {both(eye(40, 40, 3.8))}
      {line("M46 46q4 3 8 0", D, 2.8)}
    </>
  ),
  lobster: (
    <>
      {both(
        <>
          {line("M42 44L24 34M40 54L20 54M42 64L24 74M46 24C38 14 28 6 14 6", W, 4)}
          <path d="M26 36C8 34 2 18 10 8c4 6 8 8 12 6 0-4 2-8 6-10 10 10 10 24-2 32Z" fill={W} />
        </>,
      )}
      <path d="M50 24c10 0 14 10 14 22s-6 22-14 22-14-10-14-22 4-22 14-22Z" fill={W} />
      <path d="M39 68h22l-3 8H42ZM42 78h16l-2 7H44Z" fill={T} />
      <path d="M50 84l16 4-6 10-10-4-10 4-6-10Z" fill={W} />
      {line("M40 46h20M41 56h18", T, 4)}
      {both(eye(45, 32, 2.8))}
    </>
  ),
  seahorse: (
    <>
      <path d="M64 44c10-4 18 2 20 12-8 4-18 2-22-4Z" fill={O} />
      {line("M50 26c18 8 18 24 8 34S44 82 56 88c8 4 14-4 9-10", G, 15)}
      {line("M42 22H20", G, 9)}
      <circle cx="48" cy="21" r="14" fill={G} />
      <path d="M44 9l2-8 6 5 6-4 1 9Z" fill={O} />
      {line("M58 42l-8 3M58 52l-10 1M50 62l-8-2M47 72l-7 1", O, 4)}
      {eye(46, 19, 4)}
    </>
  ),
  porcupine: (
    <>
      {Array.from({ length: 13 }, (_, i) => (
        <path key={i} d="M60 70V14" stroke={i % 2 ? T : W} strokeWidth="5" strokeLinecap="round" transform={`rotate(${-72 + i * 12} 60 70)`} />
      ))}
      <path d="M26 72a34 30 0 0 1 68 0c0 8-4 14-12 14H38c-8 0-12-6-12-14Z" fill={B} />
      <path d="M44 56C28 52 14 62 4 78c0 6 6 8 12 8h30Z" fill={G} />
      <circle cx="6" cy="78" r="4.500" fill={R} />
      {eye(28, 68, 3.8)}
      {line("M36 88v5M54 88v5M80 88v5", G, 7)}
    </>
  ),
  worm: (
    <>
      <path d="M0 96V84q50-14 100 0v12Z" fill={B} />
      {line("M16 76c14 0 10-40 28-40s12 40 28 40 8-30 14-42", P, 16)}
      {line("M22 70l7 4M30 50l10 3M50 50l9-3M62 70l6-7M76 64l9 3", R, 3.4, { opacity: 0.6 })}
      {eye(84, 30, 3)}
      {eye(91, 33, 3)}
    </>
  ),
  dog: (
    <>
      <path d="M24 28c10-14 42-14 52 0v30c0 20-12 32-26 32S24 78 24 58Z" fill={W} />
      <path d="M50 18c12 0 20 3 26 10v26c-14 4-22-8-26-36Z" fill={O} />
      {both(<path d="M30 20C12 10 2 26 6 54c10 6 20-4 26-22Z" fill={B} />)}
      <path d="M44 76h12v10c0 8-12 8-12 0Z" fill={R} />
      <path d="M50 58c-10 0-18 6-18 14s10 8 18 4c8 4 18 4 18-4s-8-14-18-14Z" fill={T} />
      <path d="M41 58h18c0 7-5 10-9 10s-9-3-9-10Z" fill={D} />
      {both(eye(37, 45, 4.4))}
    </>
  ),
  cat: cat(O, W),
  tiger: cat(O, D),
  cheetah: (
    <>
      {cat(G, null)}
      <path d="M50 28a3.400 3.400 0 1 0 .1 0ZM40 35a3 3 0 1 0 .1 0ZM60 35a3 3 0 1 0 .1 0ZM22 58a3 3 0 1 0 .1 0ZM78 58a3 3 0 1 0 .1 0ZM27 68a3 3 0 1 0 .1 0ZM73 68a3 3 0 1 0 .1 0Z" fill={B} />
      {line("M35 58c0 6 1 10 3 14M65 58c0 6-1 10-3 14", B, 3.4)}
    </>
  ),
  /* ---- the body ---- */
  bone: (
    <g transform="rotate(-38 50 50)">
      <path d="M24 42a11.500 11.500 0 1 0-12 8 11.500 11.500 0 1 0 12 8h52a11.500 11.500 0 1 0 12-8 11.500 11.500 0 1 0-12-8Z" fill={W} />
      <path d="M12 50a11.500 11.500 0 1 0 12 8h52a11.500 11.500 0 1 0 12-8c-8 2-14 0-18 1H30c-6 0-10 1-18-1Z" fill={T} />
    </g>
  ),
  heart: (
    <>
      <path d="M50 92C18 68 4 52 4 34 4 17 17 8 30 8c9 0 16 5 20 12C54 13 61 8 70 8c13 0 26 9 26 26 0 18-14 34-46 58Z" fill={R} />
      {line("M15 34a16 16 0 0 1 10-14", W, 6, { opacity: 0.7 })}
      {line("M8 52h24l7-16 12 32 9-22 4 6h28", W, 5)}
    </>
  ),
  brain: (
    <>
      {both(
        <>
          <path d="M49 16C38 4 22 10 22 22 8 24 2 40 11 51 4 64 12 78 26 78c3 12 18 16 23 6Z" fill={P} />
          {line("M36 20c2 8-2 12-8 12M14 40c8-2 14 2 14 9M49 40c-8 0-12 5-10 12M20 62c6-6 14-4 16 3M49 66c-8 0-10 6-8 12", R, 4, { opacity: 0.75 })}
        </>,
      )}
      {line("M50 18v66", R, 3.4, { opacity: 0.75 })}
    </>
  ),
  tooth: (
    <>
      <path d="M50 18C62 6 90 6 90 32c0 24-9 32-13 52-2 12-14 12-16 0-3-17-19-17-22 0-2 12-14 12-16 0C19 64 10 56 10 32 10 6 38 6 50 18Z" fill={W} />
      <path d="M90 32c0 24-9 32-13 52-2 12-14 12-16 0-1-6-4-10-7-12 18-4 24-22 24-40 0-9-1-15-4-20 9 3 16 9 16 20Z" fill={T} />
      <path d="M26 20l2.800 7 7 2.800-7 2.800-2.800 7-2.800-7-7-2.800 7-2.800Z" fill={G} />
    </>
  ),
  eye: (
    <>
      {line("M22 24l-6-10M38 16L35 4M62 16l3-12M78 24l6-10", W, 5)}
      <path d="M2 52C18 28 33 20 50 20s32 8 48 32C82 76 67 84 50 84S18 76 2 52Z" fill={W} />
      <path d="M98 52C82 76 67 84 50 84c-14 0-28-6-41-20 26 10 58 8 89-12Z" fill={T} />
      <circle cx="50" cy="51" r="21" fill={N} />
      <circle cx="50" cy="51" r="13" fill={S} />
      <circle cx="50" cy="51" r="8" fill={N} />
      <circle cx="57" cy="43" r="5" fill={W} />
    </>
  ),
  hand: (
    <>
      {line("M31 56V26M45 52V13M60 54V17M74 60V32", W, 12.5)}
      {line("M28 74L11 56", W, 12.5)}
      <path d="M25 52h55.500v18c0 16-11 25-27 25S25 85 25 70Z" fill={W} />
      <path d="M80.500 60v10c0 16-11 25-27 25-9 0-16-3-21-8 22 4 40-6 48-27Z" fill={T} />
      {line("M40 72c8-8 18-9 28-5M44 82c6-4 12-5 18-4", T, 3.6)}
    </>
  ),
  fingerprint: (
    <>
      {line("M13 76C5 36 22 8 50 8s45 28 37 68M26 86c-8-34 4-62 24-62s32 28 24 62M39 92c-6-30 0-52 11-52s17 22 11 52M50 56v36", W, 5.6)}
      {line("M13 76C5 36 22 8 50 8", G, 5.6)}
    </>
  ),
  blood: drop(R, "#e8305a"),
  candy: (
    <>
      {line("M50 60v36", W, 7)}
      <circle cx="50" cy="36" r="32" fill={R} />
      {line("M50 36c0-8 12-6 11 3S42 50 38 38s10-24 25-18 18 24 6 36", W, 6.5)}
      {line("M27 27a26 26 0 0 1 9-10", W, 5, { opacity: 0.6 })}
    </>
  ),
  mouth: (
    <>
      <path d="M4 40c14-22 32-26 46-14 14-12 32-8 46 14-8 34-24 50-46 50S12 74 4 40Z" fill={R} />
      <path d="M16 42c22-8 46-8 68 0-6 24-18 36-34 36S22 66 16 42Z" fill={D} />
      <path d="M18 42c21-8 43-8 64 0l-3 9c-20-6-38-6-58 0Z" fill={W} />
      <path d="M28 66c10-12 34-12 44 0-5 8-12 12-22 12s-17-4-22-12Z" fill={P} />
    </>
  ),
  dumbbell: (
    <g transform="rotate(-28 50 50)">
      <path d="M26 45h48v10H26Z" fill={W} />
      <path d="M15 26h12a4 4 0 0 1 4 4v40a4 4 0 0 1-4 4H15a4 4 0 0 1-4-4V30a4 4 0 0 1 4-4ZM73 26h12a4 4 0 0 1 4 4v40a4 4 0 0 1-4 4H73a4 4 0 0 1-4-4V30a4 4 0 0 1 4-4Z" fill={R} />
      <path d="M4 36h7v28H4a4 4 0 0 1-4-4V40a4 4 0 0 1 4-4ZM89 36h7a4 4 0 0 1 4 4v20a4 4 0 0 1-4 4h-7Z" fill={G} />
      {line("M18 33v18M76 33v18", W, 4, { opacity: 0.6 })}
    </g>
  ),
  person: (
    <>
      <path d="M8 96c0-28 18-40 42-40s42 12 42 40Z" fill={G} />
      <path d="M50 56c24 0 42 12 42 40H64c4-16-2-32-14-40Z" fill={O} />
      <path d="M41 48h18v14c-5 6-13 6-18 0Z" fill={T} />
      <circle cx="50" cy="31" r="23" fill={W} />
      <path d="M27 30C26 12 38 4 52 6c14 1 23 11 21 24-10 0-18-4-24-11-5 6-12 10-22 11Z" fill={O} />
    </>
  ),
  lungs: (
    <>
      {both(
        <>
          {line("M50 34L38 48", W, 7)}
          <path d="M44 34c2 20 2 32 0 46-4 14-34 18-38 2C2 62 12 34 30 26c8-3 13 0 14 8Z" fill={P} />
          {line("M36 44c-4 12-12 18-20 22M35 58c-2 8-6 14-12 18", R, 4, { opacity: 0.7 })}
        </>,
      )}
      {line("M50 6v30", W, 9)}
    </>
  ),
  razor: (
    <g transform="rotate(34 50 50)">
      <path d="M44 40h12l3 46a9 9 0 0 1-18 0Z" fill={O} />
      <path d="M44 40h6v55a9 9 0 0 1-9-9Z" fill={G} />
      <path d="M20 12h60a5 5 0 0 1 5 5v14a10 10 0 0 1-10 10H25a10 10 0 0 1-10-10V17a5 5 0 0 1 5-5Z" fill={W} />
      <path d="M22 19h56M22 28h56" stroke={T} strokeWidth="4.500" strokeLinecap="round" />
    </g>
  ),
  /* ---- history ---- */
  painting: (
    <>
      <path d="M14 6h72a5 5 0 0 1 5 5v78a5 5 0 0 1-5 5H14a5 5 0 0 1-5-5V11a5 5 0 0 1 5-5Z" fill={G} />
      <path d="M9 86V89a5 5 0 0 0 5 5h72a5 5 0 0 0 5-5V11l-9 9v65H18Z" fill={O} />
      <path d="M19 16h62v68H19Z" fill={S} />
      <path d="M19 56c14-12 22 2 34-8 10-8 18-4 28 0v36H19Z" fill={L} />
      <path d="M32 84c-6-34 0-56 18-56s24 22 18 56Z" fill={B} />
      <path d="M26 84c2-16 12-22 24-22s22 6 24 22Z" fill={M} />
      <path d="M44 52h12v14c-4 4-8 4-12 0Z" fill="#ffd9ae" />
      <ellipse cx="50" cy="44" rx="11" ry="14" fill="#ffe3bf" />
    </>
  ),
  hat: (
    <>
      <path d="M2 74C8 36 30 14 50 14s42 22 48 60c-16 10-32 2-48 2S18 84 2 74Z" fill={N} />
      {line("M4 74C10 38 31 16 50 16s40 22 46 58", G, 5)}
      <path d="M2 74c16 10 32 2 48 2s32 8 48-2c-2-6-3-9-4-12-14 6-30 0-44 0S20 68 6 62c-1 3-2 6-4 12Z" fill={G} />
      <circle cx="62" cy="42" r="14" fill={R} />
      <circle cx="62" cy="42" r="9" fill={W} />
      <circle cx="62" cy="42" r="4.500" fill={N} />
    </>
  ),
  magnifier: (
    <>
      {line("M64 64l26 26", O, 14)}
      {line("M70 70l20 20", G, 5)}
      <circle cx="41" cy="41" r="32" fill={S} opacity="0.55" />
      <circle cx="41" cy="41" r="32" fill="none" stroke={W} strokeWidth="9" />
      {line("M24 40a18 18 0 0 1 14-16", W, 6)}
    </>
  ),
  clock: (
    <>
      <circle cx="50" cy="50" r="45" fill={G} />
      <circle cx="50" cy="50" r="36" fill={W} />
      <path d="M50 19v7M50 74v7M19 50h7M74 50h7" stroke={O} strokeWidth="5.500" strokeLinecap="round" />
      {line("M50 28v22l15 11", D, 6.5)}
      <circle cx="50" cy="50" r="5" fill={R} />
    </>
  ),
  stones: (
    <>
      <circle cx="66" cy="34" r="22" fill={G} />
      <path d="M2 94q48-18 96 0Z" fill={L} />
      <path d="M10 36h15v52H10ZM36 36h15v52H36Z" fill={W} />
      <path d="M18 36h7v52h-7ZM44 36h7v52h-7Z" fill={T} />
      <path d="M4 22h54v15H4Z" fill={W} />
      <path d="M4 31h54v6H4Z" fill={T} />
      <path d="M66 50h11v38H66ZM84 50h11v38H84Z" fill={W} />
      <path d="M62 38h37v13H62Z" fill={W} />
      <path d="M62 46h37v5H62ZM72 51h5v37h-5ZM90 51h5v37h-5Z" fill={T} />
    </>
  ),
  pisa: (
    <>
      <ellipse cx="46" cy="93" rx="38" ry="5" fill={L} />
      <g transform="rotate(8 46 92)">
        <path d="M36 4h20v14H36Z" fill={W} />
        <path d="M28 18h36v74H28Z" fill={W} />
        <path d="M50 18h14v74H50Z" fill={T} />
        <path d="M25 17h42M25 33h42M25 49h42M25 65h42" stroke={G} strokeWidth="4.500" strokeLinecap="round" />
        <path d="M34 28v-3a3 3 0 0 1 6 0v3ZM43 28v-3a3 3 0 0 1 6 0v3ZM52 28v-3a3 3 0 0 1 6 0v3ZM34 45v-4a3 3 0 0 1 6 0v4ZM43 45v-4a3 3 0 0 1 6 0v4ZM52 45v-4a3 3 0 0 1 6 0v4ZM34 61v-4a3 3 0 0 1 6 0v4ZM43 61v-4a3 3 0 0 1 6 0v4ZM52 61v-4a3 3 0 0 1 6 0v4ZM40 92V78a6 6 0 0 1 12 0v14Z" fill={O} />
      </g>
    </>
  ),
  taj: (
    <>
      <path d="M50 4v8" stroke={G} strokeWidth="4" strokeLinecap="round" />
      <path d="M32 46C18 28 40 22 50 9c10 13 32 19 18 37Z" fill={W} />
      <path d="M50 9c10 13 32 19 18 37H54c10-14 6-26-4-37Z" fill={T} />
      <path d="M20 46h60v42H20Z" fill={W} />
      <path d="M39 88V66c0-7 11-12 11-12s11 5 11 12v22Z" fill={O} />
      <path d="M26 58h8v11h-8ZM66 58h8v11h-8ZM26 74h8v10h-8ZM66 74h8v10h-8Z" fill={T} />
      <path d="M4 34h8v54H4ZM88 34h8v54h-8Z" fill={W} />
      <path d="M3 34a5 6 0 0 1 10 0ZM87 34a5 6 0 0 1 10 0Z" fill={G} />
      <path d="M0 87h100v7H0Z" fill={T} />
    </>
  ),
  firework: (
    <>
      {Array.from({ length: 12 }, (_, i) => (
        <g key={i} transform={`rotate(${i * 30} 50 46)`}>
          <path d={i % 2 ? "M50 34V22" : "M50 34V12"} stroke={[G, W, R][i % 3]} strokeWidth="5" strokeLinecap="round" />
          <circle cx="50" cy={i % 2 ? 14 : 3.500} r="3" fill={[G, W, R][i % 3]} />
        </g>
      ))}
      <circle cx="50" cy="46" r="6" fill={O} />
    </>
  ),
  /* ---- places ---- */
  torii: (
    <>
      <circle cx="50" cy="46" r="26" fill={W} opacity="0.9" />
      <path d="M20 26h11v66H20ZM69 26h11v66H69Z" fill={R} />
      <path d="M12 40h76v9H12ZM45 26h10v16H45Z" fill={R} />
      <path d="M2 12q48 14 96 0v12q-48 12-96 0Z" fill={R} />
      <path d="M2 12q48 14 96 0v5q-48 13-96 0Z" fill={G} />
      <path d="M17 88h17v6H17ZM66 88h17v6H66Z" fill={G} />
    </>
  ),
  palm: (
    <>
      <circle cx="78" cy="26" r="13" fill={G} />
      {line("M40 82c4-20 4-34-2-50", B, 9)}
      <path d="M38 32C28 14 12 14 4 28c12-4 22-2 34 4ZM38 32C36 12 50 2 64 8 54 14 44 20 38 32ZM38 32c14-12 30-8 36 8-12-6-22-10-36-8ZM38 32C22 32 12 42 14 58 20 46 28 38 38 32Z" fill={L} />
      <path d="M36 30a5 5 0 1 0 .1 0ZM45 33a5 5 0 1 0 .1 0Z" fill={O} />
      <path d="M8 88c8-14 66-14 78 0Z" fill={G} />
      {line("M2 90q8-6 16 0t16 0 16 0 16 0 16 0 16 0", W, 5)}
    </>
  ),
  /* ---- numbers and words ---- */
  zero: numeral("0", 84),
  one: numeral("1", 84),
  pi: numeral("π", 92),
  infinite: numeral("∞", 88),
  zeros: numeral("000", 50),
  nines: numeral("0.9", 52),
  square: (
    <>
      <path d="M18 18h64v64H18Z" fill={G} stroke={G} strokeWidth="6" strokeLinejoin="round" />
      <path d="M50 15h35v70H50Z" fill={O} opacity="0.6" />
      {line("M28 40V28h12M72 60v12H60M60 28h12v12M40 72H28V60", W, 5)}
    </>
  ),
  triangle: (
    <>
      <path d="M50 12L93 84H7Z" fill={G} stroke={G} strokeWidth="8" strokeLinejoin="round" />
      <path d="M50 12L93 84H50Z" fill={O} opacity="0.6" stroke={O} strokeOpacity="0" />
      {line("M26 84a22 22 0 0 0-10-18M74 84a22 22 0 0 1 10-18M39 30a22 22 0 0 0 22 0", W, 5)}
    </>
  ),
  cake: (
    <>
      {[32, 50, 68].map((x, i) => (
        <g key={x}>
          <path d={`M${x} 22v18`} stroke={[W, G, W][i]} strokeWidth="6" strokeLinecap="round" />
          <path d={`M${x} 3c5 6 5 13 0 13s-5-7 0-13Z`} fill={O} />
        </g>
      ))}
      <path d="M12 44a8 8 0 0 1 8-8h60a8 8 0 0 1 8 8v42H12Z" fill={P} />
      <path d="M12 44a8 8 0 0 1 8-8h60a8 8 0 0 1 8 8v10c0 8-12 8-13 0-1 8-12 8-13 0-1 8-12 8-12 0-1 8-12 8-13 0-1 8-12 8-12 0-1 8-13 8-13 0Z" fill={W} />
      <path d="M12 70h76v6H12Z" fill={R} />
      <path d="M3 84h94v4a6 6 0 0 1-6 6H9a6 6 0 0 1-6-6Z" fill={T} />
    </>
  ),
  wifi: (
    <>
      {line("M6 42a62 62 0 0 1 88 0", W, 10)}
      {line("M21 58a41 41 0 0 1 58 0", T, 10)}
      {line("M36 73a20 20 0 0 1 28 0", W, 10)}
      <circle cx="50" cy="87" r="7.500" fill={G} />
    </>
  ),
  keys: (
    <>
      {["Q", "W", "E", "R", "T", "Y"].map((c, i) => {
        const x = 2 + (i % 3) * 33;
        const y = i < 3 ? 16 : 52;
        return (
          <g key={c}>
            <rect x={x} y={y + 4} width="30" height="30" rx="7" fill={T} />
            <rect x={x} y={y} width="30" height="30" rx="7" fill={i === 0 ? G : W} />
            <text x={x + 15} y={y + 22} textAnchor="middle" fontSize="20" fontWeight="800" fontFamily="var(--font-display)" fill={i === 0 ? B : N}>
              {c}
            </text>
          </g>
        );
      })}
    </>
  ),
  apple: (
    <>
      {line("M50 26c0-9 3-15 9-19", B, 6)}
      <path d="M54 20c4-12 16-16 28-12-3 13-15 19-28 12Z" fill={L} />
      <path d="M50 28c12-10 42-8 42 24 0 24-16 42-28 42-6 0-8-3-14-3s-8 3-14 3C24 94 8 76 8 52c0-32 30-34 42-24Z" fill={R} />
      {line("M21 50a18 18 0 0 1 9-13", W, 6, { opacity: 0.7 })}
    </>
  ),
};
export type Own = keyof typeof OWN;
export type Picture = Own | MomentName;

/** The card's colour under each picture. Green and red are kept for the two answers. */
const HUE: Partial<Record<HueId, Picture[]>> = {
  indigo: ["moon", "comet", "galaxy", "planet", "rocket", "candle", "firework", "clock", "stones", "tiger", "bat", "infinite", "wifi", "film"],
  violet: ["sun", "banana", "storm", "honey", "bee", "giraffe", "cheetah", "square", "pi", "bulb", "sunflower", "crown", "temple", "painting", "camel", "mosquito", "coins", "pineapple", "music", "atom", "owl"],
  blue: ["wave", "shark", "goldfish", "globe", "peak", "drop", "cactus", "flag", "swords", "starfish", "cat", "steamer", "ketchup", "zero", "nines", "pisa", "medal", "palm", "carrot", "worm", "keys", "torch"],
  ice: ["iceberg", "penguin", "polar", "cloud", "elephant", "strawberry", "tomato", "tooth", "ostrich", "bone", "torii", "apple", "ship", "plane", "bridge", "chilli", "wall", "letter", "thermometer", "lobster", "book"],
  teal: ["flask", "whale", "jellyfish", "octopus", "heart", "blood", "butterfly", "candy", "flamingo", "spider", "mouth", "seahorse", "salad", "rice", "virus", "compass", "quake", "balloon", "lungs", "brain", "cow", "panda", "chocolate"],
  orchid: ["diamond", "tree", "dino", "snake", "turtle", "bamboo", "flytrap", "mushroom", "cake", "fingerprint", "magnifier", "hat", "triangle", "one", "zeros", "laptop", "taj", "eiffel", "koala", "eye", "bird"],
  pink: ["feather", "cutlery", "coffee", "cookie", "dog", "rabbit", "hand", "person", "razor", "dumbbell", "paw", "scroll", "church", "castle", "tower"],
  amber: ["peanut", "ant", "porcupine", "volcano", "flame", "pyramid"],
};

/** The first line that fits wins. */
const RULES: [RegExp, Picture][] = [
  [/Atoms/, "atom"],
  [/Halley|Shooting stars|comet's tail|neutron star|Stars twinkle/, "comet"],
  [/Milky Way is/, "galaxy"],
  [/Great Wall/, "wall"],
  [/Cleopatra|Great Pyramid was|Tutankhamun|Rosetta/, "pyramid"],
  [/Olympus Mons|Vesuvius|inner core/, "volcano"],
  [/Gagarin|Astronauts|Space Station|empty space\.$/, "rocket"],
  [/Moon gives|far side|same face|slowly drifting|wider than the Moon/, "moon"],
  [/^The Sun is|Sunlight|fit inside the Sun|Summer|closest to the Sun in January|99%/, "sun"],
  [/planet|Mars|Mercury is shorter|Uranus|Venus has|day on Venus|Jupiter|Neptune/, "planet"],
  [/raindrops|Clouds are|rainbow|gas in the air/, "cloud"],
  [/Lightning|Thunder|Light travels/, "storm"],
  [/Everest|Fuji|Machu/, "peak"],
  [/Pacific|Dead Sea|Mediterranean|Nile|Baikal|coastline/, "wave"],
  [/Diamonds/, "diamond"],
  [/Helium/, "balloon"],
  [/boils|Mercury is a metal/, "thermometer"],
  [/freezes|Antarctica|Greenland|Arctic is land/, "iceberg"],
  [/Sahara/, "cactus"],
  [/perfect sphere|largest country by|Equator|Africa|Medieval Europeans|Australia is both/, "globe"],
  [/Earthquakes/, "quake"],
  [/sodium|Einstein|Marie Curie|Glass is/, "flask"],
  [/faster in water|blue whale|Dolphins/, "whale"],
  [/church windows|Vatican/, "church"],
  [/pure water|60% water/, "drop"],
  [/more trees/, "tree"],
  [/Bananas/, "banana"],
  [/Stainless/, "cutlery"],
  [/feather falls/, "feather"],
  [/coin dropped|Alaska|Louisiana/, "coins"],
  [/Tomatoes/, "tomato"],
  [/Strawberries/, "strawberry"],
  [/Peanuts|Cashew/, "peanut"],
  [/Bamboo/, "bamboo"],
  [/Pineapples/, "pineapple"],
  [/Coffee/, "coffee"],
  [/Rice/, "rice"],
  [/Honey can/, "honey"],
  [/chocolate/, "chocolate"],
  [/Chilli/, "chilli"],
  [/salad/, "salad"],
  [/cookies|dozen/, "cookie"],
  [/sunflowers/, "sunflower"],
  [/flytraps/, "flytrap"],
  [/Mushrooms/, "mushroom"],
  [/Carrots/, "carrot"],
  [/Ketchup/, "ketchup"],
  [/Bats/, "bat"],
  [/Ostriches/, "ostrich"],
  [/Flamingos/, "flamingo"],
  [/Goldfish|Barrier Reef/, "goldfish"],
  [/Sharks/, "shark"],
  [/Penguins/, "penguin"],
  [/Koalas/, "koala"],
  [/pandas/, "panda"],
  [/Polar bears/, "polar"],
  [/Spiders/, "spider"],
  [/Camels/, "camel"],
  [/Starfish/, "starfish"],
  [/cheetah/, "cheetah"],
  [/Insects have|Butterflies/, "butterfly"],
  [/Bulls|cow's/, "cow"],
  [/crows|Hummingbirds|woodpecker|falcons/, "bird"],
  [/Octopuses/, "octopus"],
  [/Porcupines/, "porcupine"],
  [/worm/, "worm"],
  [/Jellyfish/, "jellyfish"],
  [/seahorses/, "seahorse"],
  [/Dogs/, "dog"],
  [/Owls/, "owl"],
  [/osquitoes/, "mosquito"],
  [/honeybee/, "bee"],
  [/Ants/, "ant"],
  [/Lobsters/, "lobster"],
  [/Rabbits/, "rabbit"],
  [/platypus/, "paw"],
  [/Cats/, "cat"],
  [/dinosaurs/, "dino"],
  [/elephants/, "elephant"],
  [/turtles/, "turtle"],
  [/Snakes/, "snake"],
  [/Giraffes/, "giraffe"],
  [/Tigers/, "tiger"],
  [/bones|bone in|thigh bone|tailbone/, "bone"],
  [/brain/, "brain"],
  [/red blood cells/, "blood"],
  [/veins|heart/, "heart"],
  [/teeth|enamel/, "tooth"],
  [/dim light/, "eye"],
  [/Skin is|nails|knuckles|Goosebumps/, "hand"],
  [/fingerprints/, "fingerprint"],
  [/chewing gum|Sugar/, "candy"],
  [/tongue|Hiccups/, "mouth"],
  [/Muscle/, "dumbbell"],
  [/lung/, "lungs"],
  [/Shaved/, "razor"],
  [/Vikings|World War|Hundred Years/, "swords"],
  [/Titanic/, "steamer"],
  [/Berlin Wall/, "wall"],
  [/Statue of Liberty/, "torch"],
  [/Olympic Games/, "medal"],
  [/Mona Lisa/, "painting"],
  [/Napoleon/, "hat"],
  [/Columbus|Pirates/, "ship"],
  [/Great Fire/, "flame"],
  [/Big Ben|jiffy/, "clock"],
  [/Beethoven/, "music"],
  [/Frankenstein|Oxford/, "book"],
  [/Gunpowder/, "firework"],
  [/Paper was/, "scroll"],
  [/Queen Victoria/, "crown"],
  [/Taj Mahal/, "taj"],
  [/Black Death/, "virus"],
  [/Caesar|Romans/, "temple"],
  [/Eiffel/, "eiffel"],
  [/women vote/, "letter"],
  [/Iron maidens/, "castle"],
  [/Wright/, "plane"],
  [/Pisa/, "pisa"],
  [/Stonehenge/, "stones"],
  [/Edison/, "bulb"],
  [/Sherlock/, "magnifier"],
  [/Istanbul|Venice/, "bridge"],
  [/London is|Rome is|Madrid/, "compass"],
  [/Brazil borders/, "palm"],
  [/Japan/, "torii"],
  [/Zero/, "zero"],
  [/prime numbers/, "infinite"],
  [/number 1/, "one"],
  [/Pi is/, "pi"],
  [/googol/, "zeros"],
  [/square/, "square"],
  [/triangle/, "triangle"],
  [/23 people/, "cake"],
  [/0\.999/, "nines"],
  [/Wi-Fi/, "wifi"],
  [/QWERTY/, "keys"],
  [/Snow White/, "apple"],
  [/Darth Vader/, "film"],
  [/body|liver|stomach/, "person"],
];

export function pictureOf(text: string): Picture {
  return RULES.find(([rule]) => rule.test(text))?.[1] ?? "flag";
}

const HUE_OF = new Map(Object.entries(HUE).flatMap(([hue, names]) => names.map((n) => [n, hue as HueId] as const)));
export const hueOf = (picture: Picture): HueId => HUE_OF.get(picture) ?? "blue";

export function Drawing({ of, className }: { of: Picture; className?: string }) {
  if (!(of in OWN)) return <Moment of={of as MomentName} className={className} />;
  return (
    <svg className={className} viewBox="0 0 100 100" aria-hidden>
      {OWN[of as Own]}
    </svg>
  );
}
