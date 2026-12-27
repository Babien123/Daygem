/**
 * The pictures on the category tiles (Games, category pages, start screens): small full-colour objects in the
 * same style as the game covers, lit from the top left, with a darker side under them for thickness.
 * Writes public/category-art/<id>.webp (144 px). Run by hand after a change (`node scripts/build-category-art.mjs`); the files
 * are committed. WebP on purpose: browsers that darken pages by themselves repaint SVG, even in an <img> (white parts
 * went black or grey), but leave photos and pictures like these alone.
 * No filters, no text elements: sixteen of them are on screen at once on a phone.
 */
import { mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const out = new URL("../public/category-art/", import.meta.url);
mkdirSync(out, { recursive: true });

/** A top-to-bottom gradient. */
const lin = (id, a, b, x2 = 0.35, y2 = 1) => `<linearGradient id="${id}" x1="0" y1="0" x2="${x2}" y2="${y2}"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`;
const rad = (id, a, b, c) => `<radialGradient id="${id}" cx=".34" cy=".28" r=".85"><stop stop-color="${a}"/><stop offset=".5" stop-color="${b}"/><stop offset="1" stop-color="${c}"/></radialGradient>`;
const ground = (rx = 18, cy = 58) => `<ellipse cx="32" cy="${cy}" rx="${rx}" ry="3.4" fill="#0a0530" opacity=".34"/>`;
const stroke = (d, c, w) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
/** A rounded block with a side: x, y, width, height, face, side, turn. */
const block = (x, y, w, h, r, face, side, turn, inner = "") =>
  `<g transform="rotate(${turn} ${x + w / 2} ${y + h / 2})"><rect x="${x}" y="${y + 4}" width="${w}" height="${h}" rx="${r}" fill="${side}"/><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${face}"/><path d="M${x + r} ${y + 1.6}H${x + w - r}" stroke="#fff" stroke-width="1.8" stroke-linecap="round" opacity=".85"/>${inner}</g>`;

const flame = "M35 4c2 9-3 14-8 19.5C21 30 14 35 14 44a18 18 0 0 0 36 0c0-8.5-4-14-8-18-.6 4-2.2 6.5-5 8 1.5-11 1-21-2-30Z";
const heart = "M32 54S9 41 6.5 25.5C4.8 15.5 11.5 8.5 19.5 8.5c5.5 0 10 3 12.5 7.8 2.5-4.8 7-7.8 12.5-7.8 8 0 14.7 7 13 17C55 41 32 54 32 54Z";
const bolt = "M38 3 13 35.5h15L23.5 60 51 25.5H35.5L38 3Z";
const puzzle = "M14 20h9.5c1.6 0 2-1.5 1.2-2.9a7 7 0 1 1 12.6 0c-.8 1.4-.4 2.9 1.2 2.9H48a3 3 0 0 1 3 3v8.3c0 1.6-1.5 2-2.9 1.2a7 7 0 1 0 0 12.6c1.4-.8 2.9-.4 2.9 1.2V52a3 3 0 0 1-3 3H14a3 3 0 0 1-3-3V23a3 3 0 0 1 3-3Z";

const art = {
  recent: `<defs>${lin("rim", "#ffe48a", "#f59a1b")}${rad("face", "#ffffff", "#e8f4ff", "#a9d2ff")}</defs>${ground()}
    <circle cx="32" cy="34" r="25" fill="#b85c08"/><circle cx="32" cy="30.5" r="25" fill="url(#rim)"/><circle cx="32" cy="30.5" r="19" fill="url(#face)"/>
    <path d="M32 14.5v3M32 43.5v3M16 30.5h3M45 30.5h3" stroke="#5a8fd8" stroke-width="2.6" stroke-linecap="round"/>
    ${stroke("M32 19.5v11l8 5", "#1d3a9e", 4.4)}<circle cx="32" cy="30.5" r="3.2" fill="#ff4d6d"/>
    <path d="M14 20a21 21 0 0 1 10-9.5" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" opacity=".9"/>`,
  trending: `<defs>${lin("f", "#fff07a", "#ff8a00")}${lin("g", "#ffffff", "#ffe14d")}</defs>${ground(16)}
    <path d="${flame}" fill="#a81408" transform="translate(0 2.5)"/><path d="${flame}" fill="url(#f)"/>
    <path d="M32 31c1 6-9 9-9 17a9.5 9.5 0 0 0 19 0c0-7-6-10-10-17Z" fill="url(#g)"/>
    <path d="M18.5 41c.7-4.5 3.5-8 7-11.5" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" opacity=".85"/>`,
  favorites: `<defs>${rad("h", "#ff9db4", "#ff3b66", "#d40f4c")}</defs>${ground(15)}
    <path d="${heart}" fill="#7d0637" transform="translate(0 4)"/><path d="${heart}" fill="url(#h)"/>
    <path d="M13 24c-.4-5.5 2.7-9 7-9.3" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".95"/>`,
  geography: `<defs>${rad("sea", "#a6f3ff", "#2fb4ff", "#1456d8")}${lin("land", "#c8ff7a", "#22b559")}<clipPath id="c"><circle cx="32" cy="30" r="25"/></clipPath></defs>${ground()}
    <circle cx="32" cy="33.5" r="25" fill="#0b2f8f"/><circle cx="32" cy="30" r="25" fill="url(#sea)"/>
    <g clip-path="url(#c)"><g fill="#0c5a86" opacity=".5" transform="translate(0 1.8)"><path d="M10 14c7-9 17-9 21-7 3 2 0 5-3 6-4 1.5-2 5-6 7-3 1.5-3 5 1 6 6 1 10 4 8 9.5-1.5 4-5 5-5.5 10-.4 4-4 3-6-1-2-4-1.5-7-5-10.5S7 30 6 26c-.7-4 1-8 4-12Z"/></g>
    <path d="M10 14c7-9 17-9 21-7 3 2 0 5-3 6-4 1.5-2 5-6 7-3 1.5-3 5 1 6 6 1 10 4 8 9.5-1.5 4-5 5-5.5 10-.4 4-4 3-6-1-2-4-1.5-7-5-10.5S7 30 6 26c-.7-4 1-8 4-12Z" fill="url(#land)"/>
    <path d="M40 20c4-5 12-6 18-1l2 13c-1 6-4 11-8 14-4 2-6-1-6-5s-3-4-5-7-3-10-1-14Z" fill="url(#land)"/></g>
    <path d="M13 21a21 21 0 0 1 11-10" fill="none" stroke="#fff" stroke-width="3.2" stroke-linecap="round" opacity=".9"/>`,
  memory: `<defs>${lin("w", "#ffffff", "#dfe3ff")}${lin("p", "#ff9be8", "#f02fa8")}${lin("s", "#ffe98a", "#ff9d1c")}</defs>${ground(20)}
    ${block(8, 11, 27, 37, 6, "url(#p)", "#8a0f6c", -13, `<path d="M21.5 21l7 9-7 9-7-9Z" fill="#fff" opacity=".9"/>`)}
    ${block(28, 13, 27, 37, 6, "url(#w)", "#8f8ad8", 11, `<path d="M41.5 21.5l3.2 6.6 7.2 1-5.2 5 1.3 7.2-6.5-3.5-6.5 3.5 1.3-7.2-5.2-5 7.2-1Z" fill="url(#s)"/>`)}`,
  reaction: `<defs>${lin("b", "#fffbb0", "#ffb300")}</defs>${ground(13, 60)}
    <path d="${bolt}" fill="#a33a00" transform="translate(3 2.5)"/><path d="${bolt}" fill="url(#b)"/>
    <path d="M34.5 11.5 20 31" stroke="#fff" stroke-width="3" stroke-linecap="round"/>`,
  logic: `<defs>${lin("z", "#ffee8c", "#ff9f1a")}</defs>${ground(20)}
    <path d="${puzzle}" fill="#a84f00" transform="translate(0 3.5)"/><path d="${puzzle}" fill="url(#z)"/>
    <path d="M15.5 24H25M29.5 9.5c1.5-1 3.5-.8 4.5 0" fill="none" stroke="#fff" stroke-width="2.8" stroke-linecap="round" opacity=".95"/>`,
  spatial: `<defs>${lin("t", "#fff3a0", "#ffc02e")}${lin("l", "#ff86b8", "#e5267b", 0, 1)}${lin("r", "#8a7bff", "#4a2be0", 0, 1)}</defs>${ground(19)}
    <path d="M32 5 55 17.5 32 30 9 17.5Z" fill="url(#t)"/><path d="M9 17.5 32 30v27L9 44.5Z" fill="url(#l)"/><path d="M55 17.5 32 30v27l23-12.5Z" fill="url(#r)"/>
    <path d="M10 17.7 32 29.7l22-12M32 30v26" fill="none" stroke="#fff" stroke-width="1.8" stroke-linejoin="round" opacity=".75"/>`,
  observation: `<defs>${lin("w", "#ffffff", "#d9dcff")}${rad("i", "#9dfff0", "#12c4d6", "#0a5fc0")}</defs>${ground(19, 55)}
    <path d="M3 34C10 21 20 14.5 32 14.5S54 21 61 34C54 47 44 53.5 32 53.5S10 47 3 34Z" fill="#3a138f"/>
    <path d="M3 30.5C10 17.5 20 11 32 11s22 6.5 29 19.5C54 43.5 44 50 32 50S10 43.5 3 30.5Z" fill="url(#w)"/>
    <circle cx="32" cy="30.5" r="14.5" fill="url(#i)"/><circle cx="32" cy="30.5" r="7" fill="#16104a"/><circle cx="27" cy="25" r="3.8" fill="#fff"/><circle cx="37" cy="36" r="1.8" fill="#fff" opacity=".8"/>`,
  estimation: `<defs>${lin("w", "#ffffff", "#ffe9cf")}</defs>${ground(21, 55)}
    <path d="M5 44a27 27 0 0 1 54 0v3a4 4 0 0 1-4 4H9a4 4 0 0 1-4-4Z" fill="#8f2f00"/><path d="M5 40a27 27 0 0 1 54 0v3a4 4 0 0 1-4 4H9a4 4 0 0 1-4-4Z" fill="url(#w)"/>
    <g fill="none" stroke-width="7"><path d="M13.5 39a18.5 18.5 0 0 1 5.4-13" stroke="#25c46a"/><path d="M18.9 26A18.5 18.5 0 0 1 39 21.9" stroke="#ffc21a"/><path d="M39 21.9A18.5 18.5 0 0 1 50.5 39" stroke="#ff3f5e"/></g>
    <path d="M29.5 38 43 23.5 34.5 41.5Z" fill="#2a1a6e"/><circle cx="32" cy="40" r="4.6" fill="#2a1a6e"/><circle cx="31" cy="39" r="1.5" fill="#fff"/>`,
  knowledge: `<defs>${lin("a", "#ffffff", "#e4e9ff", 1, 0.4)}${lin("b", "#dfe6ff", "#ffffff", 1, 0.2)}</defs>${ground(23, 56)}
    <path d="M3 17c11-3 21-2 29 4 8-6 18-7 29-4v35c-11-3-21-2-29 4-8-6-18-7-29-4Z" fill="#1a3fc4"/><path d="M3 14.5c11-3 21-2 29 4 8-6 18-7 29-4V20H3Z" fill="#4f8bff"/>
    <path d="M7 12.5c10-2.5 18-1.5 25 4v35c-7-5.5-15-6.5-25-4Z" fill="url(#a)"/><path d="M57 12.5c-10-2.5-18-1.5-25 4v35c7-5.5 15-6.5 25-4Z" fill="url(#b)"/>
    ${stroke("M12.5 21c5-.6 9.5.2 14 2.8M12.5 29c5-.6 9.5.2 14 2.8M12.5 37c5-.6 9.5.2 14 2.8", "#8fa4e8", 2.6)}
    <path d="M42 11.3h8.5V32l-4.2-4-4.3 4Z" fill="#ff3f6c"/>`,
  words: `<defs>${lin("w", "#ffffff", "#ffe7b8")}${lin("o", "#ffd65c", "#ff8a1f")}</defs>${ground(23, 57)}
    ${block(5, 9, 30, 30, 7, "url(#w)", "#b98a3c", -9, stroke("M12.5 31.5 20 15.5l7.5 16M15.3 26h9.4", "#17653a", 4.6))}
    ${block(30, 21, 29, 29, 7, "url(#o)", "#a03c00", 8, stroke("M39.5 28.5v14h5.5a3.9 3.9 0 0 0 0-7.8h-5.5 4.5a3.1 3.1 0 0 0 0-6.2Z", "#fff", 4))}`,
  numbers: `<defs>${lin("w", "#ffffff", "#e6e0ff")}${lin("b", "#6fd0ff", "#2457ec")}</defs>${ground(23, 57)}
    ${block(5, 8, 31, 34, 7, "url(#w)", "#8674cf", -8, stroke("M13.5 16.5h14L18.5 34", "#e02464", 5.4))}
    ${block(32, 23, 26, 26, 7, "url(#b)", "#102a8c", 9, stroke("M45 29.5v13M38.5 36h13", "#fff", 4.8))}`,
  sound: `<defs>${lin("n", "#eaffff", "#35d6ff")}</defs>${ground(20)}
    <g transform="translate(0 3.5)" fill="#0c4ba0"><path d="M20 12 53 5v36h-6.5V18.5L26.5 23v25H20Z"/><ellipse cx="17" cy="48" rx="10" ry="8"/><ellipse cx="43.5" cy="41.5" rx="10" ry="8"/></g>
    <g fill="url(#n)"><path d="M20 12 53 5v36h-6.5V18.5L26.5 23v25H20Z"/><ellipse cx="17" cy="48" rx="10" ry="8"/><ellipse cx="43.5" cy="41.5" rx="10" ry="8"/></g>
    <path d="M23 14.3 50 8.6M10.5 46c1-2 3-3 5-3.2M37 39.5c1-2 3-3 5-3.2" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/>`,
  arcade: `<defs>${rad("k", "#fff6a8", "#ffc31f", "#f07a00")}${lin("b", "#7fb0ff", "#3b3ff0")}${lin("s", "#ffffff", "#b9c4ee", 1, 0)}</defs>${ground(23, 58)}
    <path d="M8 41h48v9a6 6 0 0 1-6 6H14a6 6 0 0 1-6-6Z" fill="#1c1590"/><rect x="8" y="35" width="48" height="16" rx="6" fill="url(#b)"/>
    <ellipse cx="28" cy="37.5" rx="11" ry="4" fill="#1c1590"/><rect x="25" y="17" width="6" height="21" rx="3" fill="url(#s)"/><circle cx="28" cy="15.5" r="11.5" fill="url(#k)"/>
    <ellipse cx="47" cy="38.5" rx="4.6" ry="2.9" fill="#a80f3c"/><ellipse cx="47" cy="37" rx="4.6" ry="2.9" fill="#ff4a73"/>
    <path d="M20.5 13a8 8 0 0 1 5.5-5" fill="none" stroke="#fff" stroke-width="2.8" stroke-linecap="round"/><path d="M14 38.5h4" stroke="#fff" stroke-width="2.2" stroke-linecap="round" opacity=".8"/>`,
  strategy: `<defs>${lin("g", "#fff0a0", "#ff9c1a", 0.8, 1)}</defs>${ground(20, 58)}
    <g transform="translate(0 3.5)" fill="#8f3f00"><path d="M14 6h8v5h6V6h8v5h6V6h8v13l-6 5 2.5 20h-29L20 24l-6-5Z"/><rect x="11" y="43" width="42" height="11" rx="4"/></g>
    <g fill="url(#g)"><path d="M14 6h8v5h6V6h8v5h6V6h8v13l-6 5 2.5 20h-29L20 24l-6-5Z"/><rect x="11" y="43" width="42" height="11" rx="4"/></g>
    <path d="M20.5 24h23M17.5 43.5h29" stroke="#b85a00" stroke-width="2" opacity=".6"/><path d="M16.5 9v9M24.5 27l-1.5 12M15 46.5h16" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" opacity=".9"/>`,
};

for (const [id, body] of Object.entries(art)) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="144" height="144" viewBox="0 0 64 64">${body}</svg>`;
  await sharp(Buffer.from(svg)).webp({ quality: 90, alphaQuality: 95 }).toFile(fileURLToPath(new URL(`${id}.webp`, out)));
}
console.log(`${Object.keys(art).length} category pictures`);
