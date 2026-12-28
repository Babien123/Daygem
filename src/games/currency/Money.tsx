import type { ReactNode } from "react";
import type { Region } from "./data";
import s from "./Currency.module.css";

/**
 * The money on the table: a banknote printed for the country, a gold coin for the rounds asked the
 * other way round, and the stacks of coins earned so far. All of it is SVG, so the pale paper stays
 * pale on phones that darken pages by themselves.
 */

/**
 * Every part of the world prints its notes on its own paper: a pale sheet with the colour laid over it.
 * (Pale colours stay out of the gradient itself, where phones that force dark pages turn them black.)
 */
const PAPER: Record<Region, { paper: string; tint: string; ink: string }> = {
  europe: { paper: "#e4f1ff", tint: "#4a90f2", ink: "#153a9c" },
  asia: { paper: "#ffe9f2", tint: "#ee5096", ink: "#93165c" },
  africa: { paper: "#fff0d4", tint: "#f58522", ink: "#8f3a06" },
  americas: { paper: "#efffcf", tint: "#40b066", ink: "#0c5a3a" },
  oceania: { paper: "#f0e7ff", tint: "#8054ec", ink: "#43209f" },
  mideast: { paper: "#d8fff5", tint: "#1cb0a4", ink: "#0b5a5f" },
};

const EDGE = "M6 22Q93 2 180 22T354 22V192Q267 212 180 192T6 192Z";

/** The woven rings of a banknote: the same wave drawn a few times, each a step on from the last. */
const weave = (radius: number, wave: number, petals: number, turns: number) =>
  Array.from({ length: turns }, (_, n) => {
    let d = "";
    for (let i = 0; i < 168; i++) {
      const a = (i / 168) * Math.PI * 2;
      const r = radius + wave * Math.sin(petals * a + (n / turns) * Math.PI * 2);
      d += `${i ? "L" : "M"}${(Math.cos(a) * r).toFixed(1)} ${(Math.sin(a) * r).toFixed(1)}`;
    }
    return d + "Z";
  }).join("");
const ROSETTE = weave(66, 20, 14, 6) + weave(34, 12, 7, 5);
const WAVES = Array.from({ length: 9 }, (_, i) => `M0 ${40 + i * 17}q30-${8 + i} 60 0t60 0 60 0 60 0 60 0 60 0`).join("");

/** How wide a word is set at size 1: an m takes three times the room of an i. */
const wide = (text: string) => [...text].reduce((sum, c) => sum + (/[mwMW]/.test(c) ? 0.9 : /[iljtfrI .]/.test(c) ? 0.36 : /[A-Z]/.test(c) ? 0.68 : 0.57), 0);

/** Long names go on two lines, split where the halves are most alike. */
function lines(name: string): string[] {
  const words = name.split(" ");
  if (words.length < 2 || name.length < 10) return [name];
  let best = [name];
  let size = Infinity;
  for (let i = 1; i < words.length; i++) {
    const two = [words.slice(0, i).join(" "), words.slice(i).join(" ")];
    const longest = Math.max(two[0]!.length, two[1]!.length);
    if (longest < size) [best, size] = [two, longest];
  }
  return best;
}

function Paper({ id, region }: { id: string; region: Region }) {
  const { paper, tint, ink } = PAPER[region];
  return (
    <>
      <defs>
        <linearGradient id={`${id}-tint`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={tint} stopOpacity="0" />
          <stop offset="0.5" stopColor={tint} stopOpacity="0.42" />
          <stop offset="1" stopColor={tint} stopOpacity="0.95" />
        </linearGradient>
        <linearGradient id={`${id}-fold`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0.2" stopColor={ink} stopOpacity="0" />
          <stop offset="0.5" stopColor={ink} stopOpacity="0.2" />
          <stop offset="0.76" stopColor={ink} stopOpacity="0" />
          <stop offset="1" stopColor={ink} stopOpacity="0.16" />
        </linearGradient>
        <clipPath id={`${id}-edge`}>
          <path d={EDGE} />
        </clipPath>
      </defs>
      <path d={EDGE} transform="translate(0 8)" fill={ink} />
      <path d={EDGE} fill={paper} />
      <path d={EDGE} fill={`url(#${id}-tint)`} />
      <g clipPath={`url(#${id}-edge)`} fill="none" stroke={ink}>
        <path d={WAVES} opacity="0.16" />
        <path d={ROSETTE} transform="translate(268 107)" strokeWidth="0.8" opacity="0.3" />
      </g>
      <path d={EDGE} fill={`url(#${id}-fold)`} />
      <path d="M18 32Q99 14 180 32T342 32V182Q261 200 180 182T18 182Z" fill="none" stroke={ink} strokeWidth="1.6" strokeDasharray="5 3.5" opacity="0.6" />
      <path d={EDGE} fill="none" stroke="#fff" strokeWidth="2.2" opacity="0.85" />
    </>
  );
}

/** Slams down on the money when the round is over. */
function Stamp({ right, x, y }: { right: boolean; x: number; y: number }) {
  const ink = right ? "#0a8f55" : "#d81e45";
  return (
    <g transform={`translate(${x} ${y}) rotate(-13)`}>
      <g className={s.stamp}>
        <rect x="-49" y="-20" width="98" height="40" rx="9" fill="#fff" stroke={ink} strokeWidth="4" />
        <rect x="-43" y="-14" width="86" height="28" rx="5" fill="none" stroke={ink} strokeWidth="1.4" />
        <text y="9" textAnchor="middle" fontSize="25" fontWeight="850" letterSpacing="1.5" fill={ink}>
          {right ? "PAID" : "VOID"}
        </text>
      </g>
    </g>
  );
}

export function Note({ region, country, worth, code, right }: { region: Region; country: string; worth: string; code?: string; right?: boolean }) {
  const { ink } = PAPER[region];
  const rows = lines(country);
  const size = Math.min(rows.length > 1 ? 38 : 50, 212 / Math.max(...rows.map(wide)));
  return (
    <svg className={s.paper} viewBox="0 0 360 214" role="img" aria-label={country}>
      <Paper id="note" region={region} />
      <g key={code ? "code" : "globe"} className={s.seal}>
        <circle cx="75" cy="110" r="41" fill={ink} opacity="0.25" />
        <circle cx="75" cy="107" r="41" fill={ink} stroke="#fff" strokeWidth="3" />
        {code ? (
          <text x="75" y="117" textAnchor="middle" fontSize="29" fontWeight="850" fill="#fff">
            {code}
          </text>
        ) : (
          <g fill="none" stroke="#fff" strokeWidth="1.8" opacity="0.9">
            <ellipse cx="75" cy="107" rx="15" ry="39" />
            <ellipse cx="75" cy="107" rx="30" ry="39" />
            <path d="M36 107h78M41 88h68M41 126h68" />
          </g>
        )}
      </g>
      <g textAnchor="middle" fill={ink}>
        <text x="231" y="58" fontSize="15" fontWeight="700" letterSpacing="0.4">
          Central bank
        </text>
        {rows.map((r, i) => (
          <text key={r} x="231" y={107 + size * 0.36 + (i - (rows.length - 1) / 2) * size * 0.98} fontSize={size} fontWeight="850" letterSpacing={-size * 0.02}>
            {r}
          </text>
        ))}
        <text x="42" y="56" fontSize="20" fontWeight="850">
          {worth}
        </text>
        <text x="318" y="174" fontSize="20" fontWeight="850">
          {worth}
        </text>
      </g>
      {right && (
        <g clipPath="url(#note-edge)">
          <path className={s.shine} d="M-120-20h70l-60 260h-70z" fill="#fff" opacity="0.55" />
        </g>
      )}
      {right !== undefined && <Stamp right={right} x={294} y={34} />}
    </svg>
  );
}

/** The last note paid, half hidden under the new one. */
export function Spare({ region, className }: { region: Region; className?: string }) {
  return (
    <svg className={className} viewBox="0 0 360 214" aria-hidden>
      <Paper id="spare" region={region} />
    </svg>
  );
}

const TEETH = Array.from({ length: 60 }, (_, i) => {
  const a = (i / 60) * Math.PI * 2;
  return `M${(Math.cos(a) * 99).toFixed(1)} ${(Math.sin(a) * 99).toFixed(1)}L${(Math.cos(a) * 106).toFixed(1)} ${(Math.sin(a) * 106).toFixed(1)}`;
}).join("");

export function Coin({ name, code, right }: { name: string; code?: string; right?: boolean }) {
  const rows = lines(name);
  const size = Math.min(rows.length > 1 ? 34 : 50, 150 / Math.max(...rows.map(wide)));
  const text = (dy: number, fill: string): ReactNode =>
    rows.map((r, i) => (
      <text key={r + dy} y={size * 0.36 + dy + (i - (rows.length - 1) / 2) * size * 0.95} fontSize={size} fontWeight="850" letterSpacing={-size * 0.02} fill={fill}>
        {r}
      </text>
    ));
  return (
    <svg className={s.coin} viewBox="-116 -112 232 232" role="img" aria-label={`${name}, used by one country only`}>
      <defs>
        <linearGradient id="coin-face" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0.05" stopColor="#f5a01c" stopOpacity="0" />
          <stop offset="0.5" stopColor="#f5a01c" stopOpacity="0.6" />
          <stop offset="1" stopColor="#ee9214" />
        </linearGradient>
        <linearGradient id="coin-rim" x1="1" y1="1" x2="0" y2="0">
          <stop offset="0" stopColor="#c96a08" />
          <stop offset="1" stopColor="#c96a08" stopOpacity="0" />
        </linearGradient>
        <path id="coin-arc" d="M-71 0A71 71 0 0 1 71 0" />
      </defs>
      <circle cy="7" r="108" fill="#a64f04" />
      <circle r="108" fill="#ffe27a" />
      <circle r="108" fill="url(#coin-rim)" />
      <path d={TEETH} stroke="#fff0b0" strokeWidth="2.6" strokeLinecap="round" opacity="0.8" />
      <circle r="93" fill="#ffee9c" />
      <circle r="93" fill="url(#coin-face)" stroke="#c4700c" strokeWidth="2.5" />
      <circle r="86" fill="none" stroke="#c4700c" strokeWidth="1.6" strokeDasharray="1.5 5" strokeLinecap="round" opacity="0.8" />
      <g textAnchor="middle">
        <text fontSize="14.5" fontWeight="750" fill="#9a4a04" letterSpacing="0.6">
          <textPath href="#coin-arc" startOffset="50%">
            One country only
          </textPath>
        </text>
        {text(2, "#fff6cf")}
        {text(0, "#8f4204")}
        <text y="66" fontSize="19" fontWeight="850" fill="#9a4a04">
          {code ?? "?"}
        </text>
      </g>
      <path d="M-78-42A88 88 0 0 1-30-82" fill="none" stroke="#fff" strokeWidth="7" strokeLinecap="round" opacity="0.85" />
      {right !== undefined && <Stamp right={right} x={58} y={-78} />}
    </svg>
  );
}

/** Coins earned, three to a stack. The newest one drops in from above. */
export function Stacks({ coins, from, side, className }: { coins: number; from: number; side?: "right"; className?: string }) {
  return (
    <svg className={className} data-side={side} viewBox="0 0 112 62" aria-hidden>
      {[0, 1].map((n) => {
        const first = from + n * 3;
        return (
          <g key={n} transform={`translate(${29 + n * 54} 48)`}>
            <ellipse cy="5" rx="26" ry="9" fill="#0a7f66" opacity="0.55" />
            {[0, 1, 2].map((i) =>
              first + i < coins ? (
                <g key={i} transform={`translate(${[0, 2, -1][i]} ${-i * 10})`}>
                  <g className={s.earned}>
                    <path d="M-24-3v7a24 8.5 0 0 0 48 0v-7z" fill="#d97a0c" />
                    <path d="M-15 3v7M-6 5v7M4 5v7M14 3v7" stroke="#ffcf5a" strokeWidth="2" />
                    <ellipse cy="-3" rx="24" ry="8.5" fill="#ffd34e" stroke="#fff3b8" strokeWidth="1.6" />
                    <ellipse cy="-3" rx="15" ry="4.8" fill="none" stroke="#e08a14" strokeWidth="1.6" />
                  </g>
                </g>
              ) : null,
            )}
          </g>
        );
      })}
    </svg>
  );
}
