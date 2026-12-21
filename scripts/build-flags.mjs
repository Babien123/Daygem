#!/usr/bin/env node
/**
 * Copies the flags the flag games use into public/flags/<code>.svg and writes their true
 * proportions (width / height) to src/games/flags/ratios.json.
 *
 * Source: the public-domain `svg-country-flags` npm package (true aspect ratios, from Wikimedia).
 * It is not a dependency; fetch it once and pass its svg folder:
 *
 *   cd /tmp && npm pack svg-country-flags && tar xzf svg-country-flags-*.tgz
 *   node scripts/build-flags.mjs /tmp/package/svg [path/to/svgo]
 *
 * With an svgo binary as the second argument the files are minified (about half the size).
 */
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync, copyFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const [src, svgo] = process.argv.slice(2);
if (!src) {
  console.error("usage: node scripts/build-flags.mjs <svg-country-flags/svg> [svgo]");
  process.exit(1);
}

const data = readFileSync(join(root, "src/games/flags/data.ts"), "utf8");
const codes = [...data.matchAll(/\{ c: "([a-z]{2})"/g)].map((m) => m[1]);
const out = join(root, "public/flags");
mkdirSync(out, { recursive: true });

const ratios = {};
for (const c of codes) {
  const from = join(src, `${c}.svg`);
  const to = join(out, `${c}.svg`);
  copyFileSync(from, to);
  if (svgo) execFileSync(svgo, ["--multipass", "--quiet", "-i", to, "-o", to]);
  const svg = readFileSync(to, "utf8");
  const head = svg.slice(0, svg.indexOf(">"));
  const vb = head.match(/viewBox="([^"]+)"/);
  const w = head.match(/\swidth="([\d.]+)/);
  const h = head.match(/\sheight="([\d.]+)/);
  let r;
  if (w && h) r = Number(w[1]) / Number(h[1]);
  else if (vb) {
    const [, , vw, vh] = vb[1].split(/[\s,]+/).map(Number);
    r = vw / vh;
  }
  if (!r || !Number.isFinite(r)) throw new Error(`no size for ${c}`);
  ratios[c] = Math.round(r * 1000) / 1000;
}
writeFileSync(join(root, "src/games/flags/ratios.json"), JSON.stringify(ratios) + "\n");
console.log(`${codes.length} flags -> public/flags, ratios.json written`);
