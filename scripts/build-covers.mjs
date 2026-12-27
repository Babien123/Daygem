/**
 * Pre-renders every game's cover to a static SVG file: public/covers/<game id>.svg, and its tall
 * Console poster to public/posters/<game id>.svg (see scripts/posters/poster.mjs).
 *
 * Covers are pure, deterministic SVG drawings. Shipping them as React code meant every page
 * that showed a game card downloaded, parsed and hydrated that cover's JavaScript (geography
 * covers carry 20-80 KB of map paths each), which is what slowed the first load on phones.
 * As files they are plain images: cached by the browser, lazy-loaded off screen, no JS at all.
 *
 * Runs automatically before `next build` and `next dev` (npm prebuild / predev). The output is
 * not committed (see .gitignore). A cover must render to a single <svg> root; the script fails
 * loudly otherwise so a broken cover never reaches production.
 */
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { build } from "esbuild";
import crypto from "node:crypto";
import { posterSvg } from "./posters/poster.mjs";

const root = path.resolve(import.meta.dirname, "..");
const gamesDir = path.join(root, "src/games");
const outDir = path.join(root, "public/covers");
const tmp = path.join(root, "node_modules/.cache/daygem-covers");

// parts.ts lazily imports every game's view and cover. For rendering we only want the covers,
// loaded statically, so registry.ts gets a generated stand-in for "./parts".
const partsSrc = fs.readFileSync(path.join(gamesDir, "parts.ts"), "utf8");
const parts = [...partsSrc.matchAll(/export const (\w+)\s*=\s*lazyPart\(\s*\(\)\s*=>\s*import\("([^"]+)"\)\s*,\s*"(\w+)"\s*\)/g)].map((m) => ({
  local: m[1],
  from: m[2],
  name: m[3],
}));
if (parts.length === 0) throw new Error("build-covers: found no lazyPart lines in src/games/parts.ts");
const stub = parts
  .map((p, i) =>
    p.local.endsWith("Cover")
      ? `import { ${p.name} as c${i} } from ${JSON.stringify(p.from)};\nexport const ${p.local} = c${i};`
      : `export const ${p.local} = function ${p.local}() { return null; };`,
  )
  .join("\n");

const partsStub = {
  name: "parts-stub",
  setup(b) {
    b.onResolve({ filter: /^\.\/parts$/ }, (args) => (args.importer.startsWith(gamesDir) ? { path: "parts-stub", namespace: "stub", pluginData: { dir: gamesDir } } : undefined));
    b.onLoad({ filter: /.*/, namespace: "stub" }, () => ({ contents: stub, loader: "ts", resolveDir: gamesDir }));
  },
};

const entry = `
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { CATALOG } from "@/games/registry";
export function render() {
  return CATALOG.filter((g) => g.Cover).map((g) => ({ id: g.id, category: g.category, markup: renderToStaticMarkup(createElement(g.Cover)) }));
}
`;

fs.mkdirSync(tmp, { recursive: true });
const outfile = path.join(tmp, "render.mjs");
await build({
  stdin: { contents: entry, resolveDir: root, loader: "ts" },
  bundle: true,
  platform: "node",
  format: "esm",
  outfile,
  tsconfig: path.join(root, "tsconfig.json"),
  jsx: "automatic",
  loader: { ".css": "empty" },
  define: { "process.env.NODE_ENV": '"production"' },
  // React stays external so the server renderer and the covers share one copy.
  external: ["react", "react-dom", "react/*", "react-dom/*"],
  plugins: [partsStub],
  logLevel: "error",
});
const { render } = await import(`${pathToFileURL(outfile).href}?t=${Date.now()}`);

// Category colours: a cover in an <img> can't see the page's CSS variables, so resolve them here.
const tokens = fs.readFileSync(path.join(root, "src/design/tokens.css"), "utf8");
const vars = Object.fromEntries([...tokens.matchAll(/(--[\w-]+):\s*([^;]+);/g)].map((m) => [m[1], m[2].trim()]));
// Variables a cover sets on itself (style="--x:#123") count too.
const resolveVars = (s) => {
  const own = Object.fromEntries([...s.matchAll(/(--[\w-]+):([^;"]+)/g)].map((m) => [m[1], m[2].trim()]));
  return s.replace(/var\((--[\w-]+)\)/g, (all, name) => {
    const v = own[name] ?? vars[name];
    if (v === undefined) throw new Error(`build-covers: unknown CSS variable ${name}`);
    return v;
  });
};

fs.rmSync(outDir, { recursive: true, force: true });
fs.mkdirSync(outDir, { recursive: true });
let bytes = 0;
const covers = render();
const bad = covers.filter(({ markup }) => !markup.trim().startsWith("<svg") || !markup.trim().endsWith("</svg>")).map((c) => c.id);
if (bad.length) throw new Error(`build-covers: these covers must render a single <svg> root: ${bad.join(", ")}`);
const posterDir = path.join(root, "public/posters");
fs.rmSync(posterDir, { recursive: true, force: true });
fs.mkdirSync(posterDir, { recursive: true });
const shapes = JSON.parse(fs.readFileSync(path.join(gamesDir, "data/cover-shapes.json"), "utf8"));
let posterBytes = 0;
for (const { id, category, markup } of covers) {
  // The tall Console poster of the same game: the cover floating in its category's lit stage.
  const poster = posterSvg({ id, category, cover: resolveVars(markup.trim()), shapes });
  fs.writeFileSync(path.join(posterDir, `${id}.svg`), poster);
  posterBytes += poster.length;

  let svg = markup.trim();
  if (/currentColor/.test(svg)) throw new Error(`build-covers: the ${id} cover uses currentColor, which an <img> can't inherit; use a fixed colour`);
  svg = resolveVars(svg);
  // The card's box sizes the image; the inline 100% style only made sense inside the page.
  svg = svg.replace(/^(<svg[^>]*?)\sstyle="[^"]*"/, "$1").replace(/^(<svg[^>]*?)\sxmlns="[^"]*"/, "$1");
  // Inline, a cover drew past its viewBox to the edges of the card (maps fill the letterbox).
  // An image clips at the viewBox, so nest the drawing in a full-size <svg> that lets it overflow.
  svg = /^<svg[^>]*\sviewBox=/.test(svg)
    ? `<svg xmlns="http://www.w3.org/2000/svg" width="100%" height="100%"><svg width="100%" height="100%" overflow="visible"${svg.slice(4)}</svg>`
    : svg.replace(/^<svg/, '<svg xmlns="http://www.w3.org/2000/svg"');
  fs.writeFileSync(path.join(outDir, `${id}.svg`), svg);
  bytes += svg.length;
}
// Pages show the posters as pictures, not as SVG: a phone needs about a second to draw one big SVG poster
// with its glows, and a few milliseconds for a picture. Four per poster: large (the home screen, a game's
// own page), small (walls and shelves), "glow", a tiny one, and "wash", the soft light behind the pages.
// Rendered pictures are kept in node_modules/.cache by the SVG's hash, so only changed posters are redrawn.
const fontDir = path.join(root, "scripts/posters/fonts");
const cacheDir = path.join(root, "node_modules/.cache/daygem-posters");
fs.mkdirSync(cacheDir, { recursive: true });
// The posters' lettering is set in Arial; the build machine may have no fonts at all, so ours come along.
const fontConf = path.join(cacheDir, "fonts.conf");
fs.writeFileSync(
  fontConf,
  `<?xml version="1.0"?><!DOCTYPE fontconfig SYSTEM "fonts.dtd"><fontconfig><dir>${fontDir}</dir><cachedir>${path.join(cacheDir, "fc")}</cachedir>` +
    ["Arial", "Helvetica", "sans-serif"].map((f) => `<alias binding="same"><family>${f}</family><prefer><family>Liberation Sans</family></prefer></alias>`).join("") +
    `</fontconfig>`,
);
process.env.FONTCONFIG_FILE = fontConf;
const sharp = (await import("sharp")).default;
const SIZES = [
  ["", 720, 82],
  [".s", 360, 80],
  [".glow", 36, 70],
  // The page light. Blurred here, once, instead of by every phone for every frame.
  [".wash", 72, 92],
];
const RENDER = "v1"; // bump to redraw every picture
let drawn = 0;
let pictureBytes = 0;
const queue = covers.map((c) => c.id);
await Promise.all(
  Array.from({ length: 4 }, async () => {
    for (let id = queue.pop(); id; id = queue.pop()) {
      const svg = fs.readFileSync(path.join(posterDir, `${id}.svg`));
      const key = crypto.createHash("sha1").update(RENDER).update(svg).digest("hex");
      for (const [suffix, width, quality] of SIZES) {
        const cached = path.join(cacheDir, `${key}${suffix}.webp`);
        if (!fs.existsSync(cached)) {
          const tmp = `${cached}.${process.pid}.tmp`;
          const picture = sharp(svg, { density: (72 * Math.max(width, 360)) / 300 }).resize(width, (width * 4) / 3, { fit: "fill" });
          if (suffix === ".wash") picture.blur(6.2).modulate({ saturation: 1.35 });
          await picture.webp({ quality }).toFile(tmp);
          fs.renameSync(tmp, cached);
          drawn++;
        }
        const out = path.join(posterDir, `${id}${suffix}.webp`);
        fs.copyFileSync(cached, out);
        if (suffix !== ".glow" && suffix !== ".wash") pictureBytes += fs.statSync(out).size;
      }
    }
  }),
);
console.log(`build-covers: ${covers.length} posters as pictures (${(pictureBytes / 1024).toFixed(0)} KB, ${drawn} drawn now, the rest from cache)`);
console.log(`build-covers: wrote ${covers.length} covers (${(bytes / 1024).toFixed(0)} KB) to public/covers and as many posters (${(posterBytes / 1024).toFixed(0)} KB) to public/posters`);
