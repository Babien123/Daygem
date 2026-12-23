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
// The light behind the pages is a blurred poster. Blurring a whole SVG costs a phone seconds per change of
// game, so each poster also gets a tiny picture (a few hundred bytes) that is cheap to scale up and blur.
try {
  const sharp = (await import("sharp")).default;
  await Promise.all(
    covers.map(({ id }) =>
      sharp(path.join(posterDir, `${id}.svg`)).resize(36, 48, { fit: "fill" }).webp({ quality: 70 }).toFile(path.join(posterDir, `${id}.glow.webp`)),
    ),
  );
} catch (e) {
  console.warn(`build-covers: no glow pictures (${e.message}); the pages keep their plain light`);
}
console.log(`build-covers: wrote ${covers.length} covers (${(bytes / 1024).toFixed(0)} KB) to public/covers and as many posters (${(posterBytes / 1024).toFixed(0)} KB) to public/posters`);
