/**
 * Bright versions of the seven league stones, for coloured backgrounds: node scripts/gems/lit-stills.mjs
 * The rendered stills (render-stills.cjs) are made for a near-black page and look almost black on a lit one. Here
 * each stone's own light and shade is kept, but painted from a deep tone of its colour up to white.
 * Writes <id>-lit.webp (512), -lit-256 and -lit-96 for the whole stone, and <id>-lit-<0|1|2>-256 and -96 for one with
 * that many of its three pieces: the pieces won are solid, the rest is the same stone as thin, see-through glass.
 */
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";

const dir = path.join(import.meta.dirname, "../../public/gems");
/** Shade, body, light. White is the top of every scale. */
const TONES = {
  quartz: ["#8a84b4", "#cfcbe6", "#f6f4ff"],
  topaz: ["#b4500a", "#ff9a1f", "#ffdf8a"],
  amethyst: ["#5a1cc0", "#a855ff", "#e6c4ff"],
  emerald: ["#04704a", "#18c981", "#a8ffd6"],
  sapphire: ["#1230b4", "#3f7bff", "#b4d4ff"],
  ruby: ["#9c0632", "#ff3560", "#ffb3c0"],
  diamond: ["#5aa2d8", "#b4e6ff", "#f2fcff"],
};
/** How solid the missing pieces are. */
const GLASS = 0.68;
/** And how much white is mixed in, so a violet stone still shows on a violet page. */
const FROST = 0.22;
/** The pieces won so far, cut along the same lines as in the renders (640 x 640). */
const PIECES = {
  1: { won: "M0,0 H258 V132 L318,165 V472 L0,640Z", cut: "M258,128 L318,165 V472" },
  2: { won: "M0,0 H400 V132 L432,185 L420,215 L468,310 L445,365 L320,472 L0,640Z", cut: "M398,128 L432,185 L420,215 L468,310 L445,365 L320,472" },
};
const svg = (body) => `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="640">${body}</svg>`;
const write = async (png, name, sizes) => {
  for (const px of sizes) await sharp(png).resize(px, px).webp({ quality: px > 96 ? 84 : 86 }).toFile(path.join(dir, `${name}${px === 512 ? "" : `-${px}`}.webp`));
};
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));

for (const [id, tones] of Object.entries(TONES)) {
  const stops = [...tones.map(rgb), [255, 255, 255]];
  const at = [0, 0.4, 0.74, 1];
  const { data, info } = await sharp(path.join(dir, `${id}-3.webp`)).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  // How light the stone's own pixels are, from its darkest to its lightest few percent.
  const lum = new Float32Array(info.width * info.height);
  const seen = [];
  for (let i = 0; i < lum.length; i++) {
    const o = i * 4;
    lum[i] = Math.max(data[o], data[o + 1], data[o + 2]) * 0.6 + (data[o] + data[o + 1] + data[o + 2]) * 0.1333;
    if (data[o + 3] > 200) seen.push(lum[i]);
  }
  seen.sort((a, b) => a - b);
  const lo = seen[Math.floor(seen.length * 0.02)];
  const hi = seen[Math.floor(seen.length * 0.985)];
  for (let i = 0; i < lum.length; i++) {
    const t = Math.pow(Math.min(1, Math.max(0, (lum[i] - lo) / (hi - lo))), 0.62);
    const k = t < at[1] ? 0 : t < at[2] ? 1 : 2;
    const f = (t - at[k]) / (at[k + 1] - at[k]);
    for (let c = 0; c < 3; c++) data[i * 4 + c] = Math.round(stops[k][c] + (stops[k + 1][c] - stops[k][c]) * f);
  }
  const img = sharp(data, { raw: { width: info.width, height: info.height, channels: 4 } });
  const png = await img.png().toBuffer();
  await write(png, `${id}-lit`, [512, 256, 96]);
  for (let i = 0; i < data.length; i += 4) for (let c = 0; c < 3; c++) data[i + c] += Math.round((255 - data[i + c]) * FROST);
  const pale = await sharp(data, { raw: { width: info.width, height: info.height, channels: 4 } })
    .composite([{ input: Buffer.from([255, 255, 255, Math.round(255 * GLASS)]), raw: { width: 1, height: 1, channels: 4 }, tile: true, blend: "dest-in" }])
    .png()
    .toBuffer();
  await write(pale, `${id}-lit-0`, [256, 96]);
  for (const [n, { won, cut }] of Object.entries(PIECES)) {
    const only = (d) => sharp(png).composite([{ input: Buffer.from(svg(`<path d="${d}" fill="#fff"/>`)), blend: "dest-in" }]).png().toBuffer();
    // The bright edge where the next piece will go, kept inside the stone.
    const edge = await sharp(Buffer.from(svg(`<path d="${cut}" fill="none" stroke="#fff" stroke-width="9" stroke-linejoin="round"/>`)))
      .composite([{ input: png, blend: "dest-in" }])
      .png()
      .toBuffer();
    await write(await sharp(pale).composite([{ input: await only(won) }, { input: edge }]).png().toBuffer(), `${id}-lit-${n}`, [256, 96]);
  }
}
console.log(fs.readdirSync(dir).filter((f) => f.includes("lit")).map((f) => `${f} ${fs.statSync(path.join(dir, f)).size}`).join("\n"));
