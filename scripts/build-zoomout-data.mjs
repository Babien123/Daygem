/**
 * Zoom Out data: for each country in the pool, two starting spots on its border, each with a
 * small high-detail patch (Natural Earth 50m, same Equal Earth projection as world.json) that is
 * drawn over the 110m world map while the camera is still close. Deterministic.
 * Run: node scripts/build-zoomout-data.mjs  →  src/games/zoomout/patches.json
 */
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { geoArea, geoEqualEarth, geoPath } from "d3-geo";
import { feature } from "topojson-client";

const require = createRequire(import.meta.url);
const root = path.resolve(import.meta.dirname, "..");
const read = (f) => JSON.parse(fs.readFileSync(path.join(root, "src/games/data", f), "utf8"));
const world = read("world.json");
const atlas = read("atlas.json");
const a50 = require("world-atlas/countries-50m.json");
const fc = feature(a50, a50.objects.countries).features.filter((f) => f.properties.name !== "Antarctica");
const displayName = (n) => ({ "United States of America": "United States", "Dem. Rep. Congo": "DR Congo" })[n] ?? n;
for (const f of fc) f.properties.name = displayName(f.properties.name);

// Transcontinental countries the atlas leaves without a continent get one here (only used to pick wrong options).
const EXTRA = { Russia: "Europe", Turkey: "Asia", Kazakhstan: "Asia", Georgia: "Asia", Azerbaijan: "Asia", Armenia: "Asia" };
// Left out: shapes the map splits in a way players won't recognise (Somalia without Somaliland, Serbia without Kosovo).
const SKIP = new Set(["Somalia", "Serbia"]);
const pool = atlas.filter((c) => !SKIP.has(c.name) && (c.cont || EXTRA[c.name]) && c.area >= 28000);

const proj = geoEqualEarth().scale(world.scale).translate(world.translate);

function hash(s) {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) (h ^= s.charCodeAt(i)), (h = Math.imul(h, 0x01000193));
  return h >>> 0;
}

function mainRing(f) {
  const polys = f.geometry.type === "Polygon" ? [f.geometry.coordinates] : f.geometry.coordinates;
  let best = null;
  let bestA = -1;
  for (const p of polys) {
    const a = geoArea({ type: "Polygon", coordinates: p });
    if (a > bestA) (bestA = a), (best = p[0]);
  }
  return best;
}

function allPoints(f) {
  const polys = f.geometry.type === "Polygon" ? [f.geometry.coordinates] : f.geometry.coordinates;
  return polys.flatMap((p) => p[0]);
}

/** Douglas-Peucker on one ring of [x, y] points. */
function simplify(pts, tol) {
  if (pts.length < 4) return pts;
  const keep = new Uint8Array(pts.length);
  keep[0] = keep[pts.length - 1] = 1;
  const stack = [[0, pts.length - 1]];
  while (stack.length) {
    const [a, b] = stack.pop();
    const [ax, ay] = pts[a];
    const [bx, by] = pts[b];
    const dx = bx - ax, dy = by - ay;
    const len = Math.hypot(dx, dy);
    let far = -1, fd = 0;
    for (let i = a + 1; i < b; i++) {
      // A closed ring starts and ends on the same point: measure from that point instead.
      const d = len > 1e-9 ? Math.abs((pts[i][0] - ax) * dy - (pts[i][1] - ay) * dx) / len : Math.hypot(pts[i][0] - ax, pts[i][1] - ay);
      if (d > fd) (fd = d), (far = i);
    }
    if (fd > tol) (keep[far] = 1), stack.push([a, far], [far, b]);
  }
  return pts.filter((_, i) => keep[i]);
}

/** Absolute path data (M/L/Z) → simplified path data in hundredths of a map unit, relative, with implicit lineto. */
function compact(d, tol) {
  if (!d) return "";
  const rings = d.split("Z").map((r) => r.trim()).filter(Boolean).map((r) => r.replace(/^M/, "").split("L").map((p) => p.split(",").map(Number)));
  let outD = "";
  for (const ring of rings) {
    const s = simplify(ring, tol);
    if (s.length < 3) continue;
    const r2 = (v) => Math.round(v * 100);
    let qx = r2(s[0][0]), qy = r2(s[0][1]);
    outD += `M${qx} ${qy}l`;
    let first = true;
    for (let i = 1; i < s.length; i++) {
      const nx = r2(s[i][0]), ny = r2(s[i][1]);
      if (nx === qx && ny === qy) continue;
      const dx = nx - qx, dy = ny - qy;
      outD += (first || dx < 0 ? "" : " ") + dx + (dy < 0 ? "" : " ") + dy;
      first = false;
      (qx = nx), (qy = ny);
    }
    outD += "z";
  }
  return outD;
}

const out = [];
let bytes = 0;
for (const c of pool) {
  const f = fc.find((x) => x.properties.name === c.name);
  if (!f) throw new Error(`missing ${c.name}`);
  const ring = mainRing(f).filter(([lon, lat]) => Math.abs(lon) < 168 && Math.abs(lat) < 70);
  const [bx0, by0, bx1, by1] = c.box;
  const size = Math.max(bx1 - bx0, by1 - by0);
  const w0 = Math.min(8, Math.max(2.4, size * 0.18));
  const side = w0 * 3.4;
  // Vertices of the land neighbours, to tell a coast from a land border.
  const nbPts = fc.filter((g) => c.nb.includes(g.properties.name)).flatMap((g) => allPoints(g).map((q) => proj(q)));
  const onLandBorder = ([x, y]) => nbPts.some(([u, v]) => Math.abs(u - x) < 0.4 && Math.abs(v - y) < 0.4);
  const spots = [];
  for (let k = 0; spots.length < 2 && k < 80; k++) {
    const pt = ring[hash(`${c.name}:${k}`) % ring.length];
    const [x, y] = proj(pt);
    // Two spots that are well apart.
    if (spots.some((s) => Math.hypot(s.x - x, s.y - y) < size * 0.35)) continue;
    // The first spot is on a coast when the country has one (coastlines are far more telling
    // than a straight desert border); the second can be anywhere on the border.
    if (spots.length === 0 && k < 60 && onLandBorder([x, y]) && ring.some((q) => !onLandBorder(proj(q)))) continue;
    const ext = [[x - side / 2, y - side / 2], [x + side / 2, y + side / 2]];
    const p = geoEqualEarth().scale(world.scale).translate(world.translate).clipExtent(ext);
    const gen = geoPath(p).digits(3);
    const land = [];
    for (const g of fc) {
      const d = compact(gen(g), w0 / 260);
      if (d) land.push({ n: g.properties.name, d });
    }
    spots.push({ x: +x.toFixed(2), y: +y.toFixed(2), w: +w0.toFixed(2), side: +side.toFixed(2), land });
  }
  const entry = { name: c.name, label: c.label, cont: c.cont || EXTRA[c.name], area: c.area, nb: c.nb, box: c.box, spots };
  bytes += JSON.stringify(entry).length;
  out.push(entry);
}
fs.writeFileSync(path.join(root, "src/games/zoomout/patches.json"), JSON.stringify(out));
console.log(`${out.length} countries, ${(bytes / 1024).toFixed(0)} KB`);
const big = out.map((e) => [e.name, JSON.stringify(e).length]).sort((a, b) => b[1] - a[1]).slice(0, 8);
console.log(big);

// Cover: a stretch of Norway's coast (lit) and Sweden, pre-cut so the cover never loads the game data.
{
  const ext = [[503, 72], [527, 87]];
  const p = geoEqualEarth().scale(world.scale).translate(world.translate).clipExtent(ext);
  const gen = geoPath(p).digits(3);
  const land = [];
  for (const g of fc) {
    const d = compact(gen(g), 0.04);
    if (d) land.push({ n: g.properties.name, d });
  }
  fs.writeFileSync(path.join(root, "src/games/zoomout/cover.json"), JSON.stringify({ ext, land }));
  console.log("cover", JSON.stringify(land).length);
}
