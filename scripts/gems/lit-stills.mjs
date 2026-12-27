/**
 * Bright versions of the seven league stones, for coloured backgrounds: node scripts/gems/lit-stills.mjs
 * The rendered stills (render-stills.cjs) are made for a near-black page and look almost black on a lit one. Here
 * each stone's own light and shade is kept, but painted from a deep tone of its colour up to white.
 * Writes public/gems/<id>-lit.webp (512) and <id>-lit-96.webp.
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
  await img.clone().resize(512, 512).webp({ quality: 84 }).toFile(path.join(dir, `${id}-lit.webp`));
  await img.clone().resize(96, 96).webp({ quality: 86 }).toFile(path.join(dir, `${id}-lit-96.webp`));
}
console.log(fs.readdirSync(dir).filter((f) => f.includes("lit")).map((f) => `${f} ${fs.statSync(path.join(dir, f)).size}`).join("\n"));
