/**
 * Posters: the tall (3:4) game art of the Console design, one static SVG per game in public/posters.
 *
 * A handful of flagship games have hand-drawn art (hand-art.mjs). Every other game gets a lit
 * stage in its category's colours with the game's own cover floating in it, so all 200 share one
 * look without 200 hand drawings. Called by build-covers.mjs, which already renders the covers.
 */
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { HAND_ART, VIGNETTE, fitPath, handArt } from "./hand-art.mjs";

/**
 * Hand-drawn art, one file per game: scripts/posters/art/<game id>.mjs (see art/README.md).
 * A game with a file there uses it; the first 17 still live in hand-art.mjs; the rest get the stage.
 */
const artDir = path.join(import.meta.dirname, "art");
const ART_FILES = new Map();
for (const f of fs.readdirSync(artDir).filter((x) => x.endsWith(".mjs"))) {
  ART_FILES.set(f.slice(0, -4), (await import(pathToFileURL(path.join(artDir, f)).href)).default);
}

/** Per category: mid and deep background, glow behind the art, colour of the fine lines, and the stage style. */
export const PALETTES = {
  geography: { a: "#1f7f95", b: "#0a2d49", glow: "#ffb24d", line: "#a9ecff", stage: "globe" },
  memory: { a: "#6a35cc", b: "#2a1068", glow: "#ff74d0", line: "#c9a8ff", stage: "rings" },
  reaction: { a: "#a81f36", b: "#3a0a16", glow: "#4ee6a0", line: "#ffb9ae", stage: "speed" },
  logic: { a: "#11806b", b: "#052e2b", glow: "#ffd166", line: "#9af0d4", stage: "grid" },
  spatial: { a: "#1b6f8a", b: "#07283a", glow: "#7df0ff", line: "#a8ecf4", stage: "floor" },
  observation: { a: "#4c40d4", b: "#150f52", glow: "#ffd86b", line: "#bdb6ff", stage: "rings" },
  estimation: { a: "#a8671a", b: "#371f07", glow: "#ffe3a3", line: "#ffd49a", stage: "arc" },
  knowledge: { a: "#2c4da6", b: "#0b1640", glow: "#ffd76a", line: "#b4c8ff", stage: "grid" },
  words: { a: "#3f8a2a", b: "#0f2e0d", glow: "#f1ff9a", line: "#c9f0a0", stage: "arc" },
  numbers: { a: "#c25a1c", b: "#3e1606", glow: "#ffe08a", line: "#ffc79a", stage: "grid" },
  sound: { a: "#ae2599", b: "#38093c", glow: "#7df9ff", line: "#ffb0f0", stage: "wave" },
  arcade: { a: "#c22b6c", b: "#3f0a2a", glow: "#ffd166", line: "#ffb3d2", stage: "floor" },
  strategy: { a: "#3c5196", b: "#0e1632", glow: "#ff9a6c", line: "#b9c6ee", stage: "floor" },
};

const R = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join("");
function rng(seedText) {
  let h = 2166136261;
  for (const ch of seedText) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0;
  return () => ((h = (Math.imul(h, 1664525) + 1013904223) >>> 0) / 4294967296);
}

const STAGES = {
  rings: (p) => `<g fill="none" stroke="${p.line}">${R(7, (i) => `<ellipse cx="150" cy="236" rx="${70 + i * 34}" ry="${(70 + i * 34) * 0.5}" stroke-width="${i < 2 ? 1.5 : 1}" opacity="${(0.3 - i * 0.04).toFixed(2)}"/>`)}</g>`,
  globe: (p) => `<g fill="none" stroke="${p.line}" stroke-width="1">${R(6, (i) => `<circle cx="150" cy="190" r="${46 + i * 44}" opacity="${(0.13 - i * 0.016).toFixed(3)}"/>`)}${R(5, (i) => `<ellipse cx="150" cy="190" rx="${30 + i * 56}" ry="270" opacity=".07"/>`)}<path d="M-10,108 Q150,68 310,108 M-10,280 Q150,320 310,280" opacity=".1"/></g>`,
  floor: (p) => `<g fill="none" stroke="${p.line}" stroke-width="1" opacity=".22">${R(11, (i) => `<path d="M150,150 L${-300 + i * 90},420"/>`)}${R(6, (i) => `<path d="M-10,${262 + i * i * 5.2} H310" opacity="${(0.35 + i * 0.12).toFixed(2)}"/>`)}</g>`,
  grid: (p) => `<g fill="none" stroke="${p.line}" stroke-width="1" opacity=".1">${R(8, (i) => `<path d="M${18 + i * 38},-10 V410"/>`)}${R(11, (i) => `<path d="M-10,${10 + i * 38} H310"/>`)}</g>`,
  speed: (p, r) => `<g stroke="${p.line}" stroke-linecap="round" opacity=".2">${R(16, (i) => `<path d="M${(-20 + r() * 200).toFixed(0)},${40 + i * 21} h${(40 + r() * 110).toFixed(0)}" stroke-width="${(r() * 2 + 1).toFixed(1)}"/>`)}</g>`,
  arc: (p) => `<g fill="none" stroke="${p.line}" stroke-linecap="round">${R(5, (i) => `<path d="M${-40 + i * 26},330 A${190 - i * 26},${190 - i * 26} 0 0 1 ${340 - i * 26},330" stroke-width="1.2" opacity="${(0.1 + i * 0.035).toFixed(3)}" stroke-dasharray="${i % 2 ? "2 7" : "none"}"/>`)}</g>`,
  wave: (p) => `<g fill="none" stroke="${p.line}" stroke-linecap="round" stroke-width="1.4">${R(6, (i) => `<path d="M-10,${262 + i * 14} C40,${232 + i * 14} 80,${292 + i * 14} 150,${262 + i * 14} S260,${232 + i * 14} 310,${262 + i * 14}" opacity="${(0.34 - i * 0.045).toFixed(2)}"/>`)}</g>`,
};

/** Where the cover floats in the poster: full width, in the upper two thirds. */
const COVER = { x: 6, y: 78, w: 288, h: 188 };

/**
 * @param {{ id: string, category: keyof typeof PALETTES, cover?: string, shapes?: object }} game
 *   `cover` is the game's rendered cover: a single <svg> root.
 */
export function posterSvg({ id, category, cover, shapes }) {
  const head = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 400" preserveAspectRatio="xMidYMid slice">`;
  const vignette = `<defs>${VIGNETTE}</defs><rect width="300" height="400" fill="url(#vg)"/></svg>`;
  const p = PALETTES[category];
  const r = rng(`poster:${id}`);
  const own = ART_FILES.get(id);
  if (own) return head + own({ id, category, palette: p, rnd: r, repeat: R, shapes, fitPath }) + vignette;
  if (HAND_ART.includes(id)) return head + handArt(id, shapes) + vignette;

  const tilt = (r() * 2 - 1) * 26; // where the light comes from
  const cx = 150 + tilt * 0.6;
  // The cover's root <svg> is re-seated in the poster: its own size and style go, its viewBox stays.
  const art = cover
    ? cover.replace(/^<svg([^>]*)>/, (_, attrs) => `<svg x="${COVER.x}" y="${COVER.y}" width="${COVER.w}" height="${COVER.h}" overflow="visible"${attrs.replace(/\s(x|y|width|height|style|xmlns|overflow)="[^"]*"/g, "")}>`)
    : "";
  return (
    head +
    `<defs>
<radialGradient id="p-bg" cx="${(cx / 3).toFixed(0)}%" cy="42%" r="82%"><stop offset="0" stop-color="${p.a}"/><stop offset=".52" stop-color="${p.b}"/><stop offset="1" stop-color="#05060b"/></radialGradient>
<linearGradient id="p-beam" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#fff" stop-opacity=".42"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
<radialGradient id="p-glow"><stop offset="0" stop-color="${p.glow}" stop-opacity=".5"/><stop offset=".55" stop-color="${p.glow}" stop-opacity=".12"/><stop offset="1" stop-color="${p.glow}" stop-opacity="0"/></radialGradient>
<radialGradient id="p-shadow"><stop offset="0" stop-color="#02030a" stop-opacity=".75"/><stop offset="1" stop-color="#02030a" stop-opacity="0"/></radialGradient>
<linearGradient id="p-fade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".1" stop-color="#fff"/><stop offset=".84" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
<mask id="p-mask"><rect x="-20" y="${COVER.y - 34}" width="340" height="${COVER.h + 68}" fill="url(#p-fade)"/></mask>
</defs>
<rect width="300" height="400" fill="url(#p-bg)"/>
${STAGES[p.stage](p, r)}
${R(30, () => `<circle cx="${(r() * 300).toFixed(0)}" cy="${(r() * 400).toFixed(0)}" r="${(r() * 1.2 + 0.3).toFixed(1)}" fill="#fff" opacity="${(r() * 0.45 + 0.08).toFixed(2)}"/>`)}
<path d="M${(cx - 62).toFixed(0)},210 L${(cx + 62).toFixed(0)},210 L${(cx + 96 + tilt).toFixed(0)},-10 L${(cx - 96 + tilt).toFixed(0)},-10Z" fill="url(#p-beam)" opacity=".34"/>
<ellipse cx="150" cy="${COVER.y + COVER.h / 2}" rx="170" ry="128" fill="url(#p-glow)"/>
<ellipse cx="150" cy="${COVER.y + COVER.h + 16}" rx="128" ry="22" fill="url(#p-shadow)"/>
<g mask="url(#p-mask)">${art}</g>` +
    vignette
  );
}
