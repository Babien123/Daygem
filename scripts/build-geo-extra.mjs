/**
 * Data for the third batch of geography games: Antipode, Crossing, Drop In, Flipped, Landlocked.
 * Run: node scripts/build-geo-extra.mjs
 *
 * Writes (all small, so each game only downloads what it draws):
 *   src/games/data/antipode.json   per city: its antipode, which country it falls in, else the nearest land
 *   src/games/data/crossing.json   lines over the globe (parallels, meridians, flights) with the countries
 *                                  they clearly cross and countries they clearly miss
 *   src/games/data/dropin.json     the main landmass of each Drop In country, in world.json map units
 *   src/games/data/dropin-land.json  the borderless land layer Drop In draws under the piece
 *   src/games/data/flipped.json    how much each silhouette differs from its mirror image
 *   src/games/data/cover-{crossing,dropin,landlocked,flipped}.json  the small cut-outs the covers draw
 *
 * Facts are measured on Natural Earth 1:50m (finer than the 1:110m map the games draw), and every
 * answer keeps a safety margin, so a country that is only grazed by a line is never asked about.
 */
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { geoBounds, geoContains, geoDistance, geoEqualEarth, geoInterpolate, geoPath } from "d3-geo";
import { feature } from "topojson-client";

const require = createRequire(import.meta.url);
const root = path.resolve(import.meta.dirname, "..");
const data = (f) => path.join(root, "src/games/data", f);
const read = (f) => JSON.parse(fs.readFileSync(data(f), "utf8"));
const write = (f, v) => {
  fs.writeFileSync(data(f), JSON.stringify(v));
  console.log(`${f}: ${(fs.statSync(data(f)).size / 1024).toFixed(1)} KB`);
};

const world = read("world.json");
const atlas = read("atlas.json");
const cities = read("cities.json");
const countries = read("countries.json");
const proj = geoEqualEarth().scale(world.scale).translate(world.translate);
const R = 6371.0088;
const km = (a, b) => geoDistance(a, b) * R;
const r1 = (v) => Math.round(v * 10) / 10;
const r2 = (v) => Math.round(v * 100) / 100;

const displayName = (n) => ({ "United States of America": "United States", "Dem. Rep. Congo": "DR Congo" })[n] ?? n;
const ATLAS = new Map(atlas.map((c) => [c.name, c]));

// ---------- 1:50m features, with boxes for fast point tests ----------
const t50 = require("world-atlas/countries-50m.json");
const f50 = feature(t50, t50.objects.countries).features.map((f) => {
  const [[x0, y0], [x1, y1]] = geoBounds(f);
  return { name: displayName(f.properties.name), f, box: [x0, y0, x1, y1], wraps: x1 < x0 };
});
const missing50 = atlas.filter((c) => !f50.some((x) => x.name === c.name)).map((c) => c.name);
if (missing50.length) console.log("not in 1:50m (never asked):", missing50.join(", "));

// Planar point-in-polygon on lon/lat rings: exact enough at 1:50m (vertices a few km apart) and
// much faster than spherical tests. Rings that cross the antimeridian are split by d3 already.
const rings = [];
for (const c of f50) {
  const polys = c.f.geometry.type === "Polygon" ? [c.f.geometry.coordinates] : c.f.geometry.coordinates;
  for (const poly of polys)
    for (const ring of poly) {
      let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
      for (const [x, y] of ring) (x0 = Math.min(x0, x)), (x1 = Math.max(x1, x)), (y0 = Math.min(y0, y)), (y1 = Math.max(y1, y));
      // A ring spanning the antimeridian (Russia's Chukotka, Fiji) is tested in 0..360 longitude.
      const wide = x1 - x0 > 180;
      const g = wide ? ring.map(([x, y]) => [x < 0 ? x + 360 : x, y]) : ring;
      if (wide) (x0 = Math.min(...g.map((q) => q[0]))), (x1 = Math.max(...g.map((q) => q[0])));
      rings.push({ name: c.name, ring: g, box: [x0, y0, x1, y1], wide });
    }
}
function countryAt([lon0, lat]) {
  const hits = new Map();
  for (const r of rings) {
    const lon = r.wide && lon0 < 0 ? lon0 + 360 : lon0;
    const [x0, y0, x1, y1] = r.box;
    if (lat < y0 || lat > y1 || lon < x0 || lon > x1) continue;
    let inside = false;
    const g = r.ring;
    for (let i = 0, j = g.length - 1; i < g.length; j = i++) {
      const [xi, yi] = g[i], [xj, yj] = g[j];
      if (yi > lat !== yj > lat && lon < ((xj - xi) * (lat - yi)) / (yj - yi) + xi) inside = !inside;
    }
    if (inside) hits.set(r.name, (hits.get(r.name) ?? 0) + 1);
  }
  // Holes (lakes, enclaves) are rings too: an even count means outside.
  for (const [n, k] of hits) if (k % 2 === 1) return n;
  return null;
}

/** Point at distance d km and bearing b (deg) from p. */
function offset([lon, lat], dKm, bDeg) {
  const d = dKm / R, b = (bDeg * Math.PI) / 180, φ1 = (lat * Math.PI) / 180, λ1 = (lon * Math.PI) / 180;
  const φ2 = Math.asin(Math.sin(φ1) * Math.cos(d) + Math.cos(φ1) * Math.sin(d) * Math.cos(b));
  const λ2 = λ1 + Math.atan2(Math.sin(b) * Math.sin(d) * Math.cos(φ1), Math.cos(d) - Math.sin(φ1) * Math.sin(φ2));
  return [((((λ2 * 180) / Math.PI + 540) % 360) - 180), (φ2 * 180) / Math.PI];
}

// ---------- Antipode ----------
const antipode = cities.map((c) => {
  const p = [c.lon > 0 ? c.lon - 180 : c.lon + 180, -c.lat];
  const inside = countryAt(p);
  const out = { name: c.name, a: [r2(p[0]), r2(p[1])], land: inside && ATLAS.has(inside) ? ATLAS.get(inside).label : inside ? inside : null };
  if (!inside) {
    // Nearest land: rings of growing radius until one touches a country.
    let found = null;
    for (let r = 25; r <= 6000 && !found; r += r < 300 ? 25 : r < 1500 ? 50 : 100) {
      for (let b = 0; b < 360 && !found; b += r < 500 ? 15 : 6) {
        const hit = countryAt(offset(p, r, b));
        if (hit && hit !== "Antarctica") found = { hit, r };
        else if (hit === "Antarctica" && !found) found = { hit: "Antarctica", r };
      }
    }
    if (found) {
      out.near = ATLAS.get(found.hit)?.label ?? found.hit;
      out.nearKm = Math.round(found.r / 25) * 25;
    }
  }
  return out;
});
write("antipode.json", antipode);
console.log("  antipodes on land:", antipode.filter((a) => a.land).map((a) => `${a.name}→${a.land}`).join(", "));

// ---------- Crossing ----------
const labelOf = (n) => ATLAS.get(n)?.label ?? n;
// Disputed or partly recognised places are never asked (they still block decoys).
const NEVER = new Set(["W. Sahara", "Somaliland", "Palestine", "N. Cyprus", "Kosovo", "Falkland Is.", "Fr. S. Antarctic Lands", "Puerto Rico", "New Caledonia"]);
const askable = new Set(atlas.filter((c) => f50.some((x) => x.name === c.name) && !NEVER.has(c.name)).map((c) => c.name));
const lines = [];
const deg = (v, pos, neg) => `${Math.abs(v)}° ${v >= 0 ? pos : neg}`;
const SPECIAL_LAT = { 0: "The Equator", 23.44: "Tropic of Cancer", [-23.44]: "Tropic of Capricorn", 66.56: "Arctic Circle" };
for (const lat of [-50, -40, -35, -30, -23.44, -20, -15, -10, -5, 0, 5, 10, 15, 20, 23.44, 25, 30, 35, 40, 45, 50, 55, 60, 66.56]) {
  const pts = [];
  for (let lon = -180; lon <= 180; lon += 0.1) pts.push([r2(lon), lat]);
  lines.push({ kind: "parallel", label: SPECIAL_LAT[lat] ?? `${deg(lat, "N", "S")} parallel`, pts });
}
for (let lon = -120; lon <= 150; lon += 10) {
  const pts = [];
  for (let lat = -56; lat <= 80; lat += 0.1) pts.push([lon, r2(lat)]);
  lines.push({ kind: "meridian", label: lon === 0 ? "The Prime Meridian" : `${deg(lon, "E", "W")} meridian`, pts });
}
// Flights: well-known city pairs, long enough to cross several countries.
const big = cities.filter((c) => c.tier === 1);
const ll = (c) => [c.lon, c.lat];
for (let i = 0; i < big.length; i++)
  for (let j = i + 1; j < big.length; j++) {
    const a = big[i], b = big[j];
    const d = km(ll(a), ll(b));
    if (d < 3500 || d > 11000 || a.country === b.country) continue;
    const n = Math.ceil(d / 10);
    const f = geoInterpolate(ll(a), ll(b));
    lines.push({ kind: "flight", label: `${a.name} → ${b.name}`, from: a.name, to: b.name, pts: Array.from({ length: n + 1 }, (_, k) => f(k / n)) });
  }

const crossing = [];
for (const L of lines) {
  // Points are about 10 km apart on every kind of line.
  const s = L.pts;
  const step = km(s[0], s[1]);
  const inside = new Map();
  const near = new Set();
  for (const p of s) {
    const c = countryAt(p);
    // France counts only in Europe: French Guiana would read as a trick question.
    if (c === "France" && p[0] < -30) near.add(c);
    else if (c) inside.set(c, (inside.get(c) ?? 0) + step), near.add(c);
  }
  // Anything within ~220 km of the line counts as "near": never used as a decoy.
  for (let k = 0; k < s.length; k += 8) for (const r of [70, 140, 220]) for (let b = 0; b < 360; b += 30) {
    const c = countryAt(offset(s[k], r, b));
    if (c) near.add(c);
  }
  const yes = [...inside].filter(([c, len]) => len >= 150 && askable.has(c)).map(([c]) => c);
  if (yes.length < 2) continue;
  if (L.kind === "flight" && (yes.length < 3 || yes.length > 9)) continue;
  // Decoys: not near, but close enough to be tempting (centroid within 2,200 km of the line).
  const no = atlas
    .filter((c) => askable.has(c.name) && !near.has(c.name) && c.cont !== "" )
    .map((c) => ({ c, d: Math.min(...s.filter((_, k) => k % 10 === 0).map((p) => km(p, c.c))) }))
    .filter((x) => x.d < 2200)
    .sort((a, b) => a.d - b.d)
    .map((x) => x.c.name);
  if (no.length < 3) continue;
  const thin = (pts) => pts.filter((_, k) => k % (L.kind === "flight" ? 40 : 20) === 0 || k === pts.length - 1).map(([x, y]) => [r2(x), r2(y)]);
  crossing.push({ kind: L.kind, label: L.label, ...(L.from ? { from: L.from, to: L.to } : {}), pts: thin(L.pts), yes, no: no.slice(0, 12) });
}
// Keep a varied set of flights: each city in at most 6 of them.
{
  const uses = new Map();
  let h = 7;
  const order = crossing.map((c, k) => ({ c, r: ((h = (h * 48271) % 2147483647), h) })).sort((a, b) => a.r - b.r).map((x) => x.c);
  const keep = new Set();
  for (const c of order) {
    if (c.kind !== "flight") { keep.add(c); continue; }
    if ((uses.get(c.from) ?? 0) >= 6 || (uses.get(c.to) ?? 0) >= 6) continue;
    uses.set(c.from, (uses.get(c.from) ?? 0) + 1), uses.set(c.to, (uses.get(c.to) ?? 0) + 1);
    keep.add(c);
  }
  crossing.splice(0, crossing.length, ...crossing.filter((c) => keep.has(c)));
}
write("crossing.json", crossing);
console.log(`  ${crossing.filter((c) => c.kind === "parallel").length} parallels, ${crossing.filter((c) => c.kind === "meridian").length} meridians, ${crossing.filter((c) => c.kind === "flight").length} flights`);

// ---------- Drop In ----------
const t110 = require("world-atlas/countries-110m.json");
const f110 = feature(t110, t110.objects.countries).features;
const mapPath = geoPath(proj);
const ISLANDISH = new Set(["United Kingdom", "Ireland", "Indonesia", "Malaysia", "Papua New Guinea", "Haiti", "Dominican Rep."]);
const dropin = [];
for (const f of f110) {
  const name = displayName(f.properties.name);
  const a = ATLAS.get(name);
  // Islands are too easy: the coast gives them away. That includes countries whose main landmass is
  // an island they share or whose land is spread over islands.
  if (!a || !a.cont || a.nb.length === 0 || ISLANDISH.has(name)) continue;
  const [x0, y0, x1, y1] = a.box;
  if (Math.max(x1 - x0, y1 - y0) < 9) continue; // too small to drag on a phone
  const polys = f.geometry.type === "Polygon" ? [f.geometry.coordinates] : f.geometry.coordinates;
  const main = polys.map((p) => ({ p, b: mapPath.area({ type: "Polygon", coordinates: p }) })).sort((p, q) => q.b - p.b)[0].p;
  const d = mapPath({ type: "Polygon", coordinates: main }).replace(/(\d+\.\d)\d+/g, "$1");
  const c = proj(a.c);
  dropin.push({ name, label: a.label, cont: a.cont, area: a.area, d, c: [r1(c[0]), r1(c[1])], box: a.box });
}
write("dropin.json", dropin);
// The borderless map under the pieces: Natural Earth's land layer (no seams between countries).
{
  const tl = require("world-atlas/land-110m.json");
  const land = feature(tl, tl.objects.land);
  write("dropin-land.json", { d: mapPath(land).replace(/(\d+\.\d)\d+/g, "$1") });
}
console.log(`  ${dropin.length} Drop In countries`);

// ---------- Flipped: overlap between each silhouette and its mirror image ----------
function polysOf(d) {
  const out = [];
  let cur = null, x = 0, y = 0;
  const tok = d.match(/[Mlz]|-?\d+(\.\d+)?/g);
  for (let i = 0; i < tok.length; ) {
    const t = tok[i];
    if (t === "M") (x = +tok[i + 1]), (y = +tok[i + 2]), (cur = [[x, y]]), out.push(cur), (i += 3);
    else if (t === "z") i++;
    else if (t === "l") i++;
    else (x += +tok[i]), (y += +tok[i + 1]), cur.push([x, y]), (i += 2);
  }
  return out;
}
function raster(polys, box, N, flip) {
  const [x0, y0, x1, y1] = box;
  const S = Math.max(x1 - x0, y1 - y0) / N;
  const grid = new Uint8Array(N * N);
  for (let gy = 0; gy < N; gy++) {
    const py = y0 + (gy + 0.5) * S;
    const xs = [];
    for (const poly of polys)
      for (let k = 0; k < poly.length; k++) {
        const [ax, ay] = poly[k], [bx, by] = poly[(k + 1) % poly.length];
        if (ay <= py !== by <= py) xs.push(ax + ((py - ay) / (by - ay)) * (bx - ax));
      }
    xs.sort((a, b) => a - b);
    for (let k = 0; k + 1 < xs.length; k += 2)
      for (let gx = 0; gx < N; gx++) {
        const px = x0 + (gx + 0.5) * S;
        if (px >= xs[k] && px < xs[k + 1]) grid[gy * N + (flip ? N - 1 - gx : gx)] = 1;
      }
  }
  return grid;
}
const flipped = {};
for (const c of countries) {
  const polys = polysOf(c.d);
  // Mirror about the shape's own box centre, as the game draws it.
  const N = 96;
  const a = raster(polys, c.box, N, false), b = raster(polys, c.box, N, true);
  let inter = 0, uni = 0;
  for (let k = 0; k < a.length; k++) (inter += a[k] & b[k]), (uni += a[k] | b[k]);
  flipped[c.name] = r2(inter / Math.max(1, uni));
}
write("flipped.json", flipped);
console.log("  most mirror-like:", Object.entries(flipped).sort((a, b) => b[1] - a[1]).slice(0, 12).map(([n, v]) => `${n} ${v}`).join(", "));

// ---------- Covers ----------
const bboxOf = (d) => {
  const n = d.match(/-?\d+(\.\d+)?/g).map(Number);
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (let i = 0; i + 1 < n.length; i += 2) (x0 = Math.min(x0, n[i])), (x1 = Math.max(x1, n[i])), (y0 = Math.min(y0, n[i + 1])), (y1 = Math.max(y1, n[i + 1]));
  return [x0, y0, x1, y1];
};
const crop = (vx, vy, vw, vh) =>
  world.countries
    .filter((c) => {
      const [x0, y0, x1, y1] = bboxOf(c.d);
      return x1 >= vx && x0 <= vx + vw && y1 >= vy && y0 <= vy + vh;
    })
    .map((c) => ({ n: c.name, d: c.d }));
const linePath = (pts) => {
  let d = "", prev = null;
  for (const p of pts) {
    const q = proj(p);
    d += `${!prev || Math.abs(q[0] - prev[0]) > 500 ? "M" : "L"}${r1(q[0])},${r1(q[1])}`;
    prev = q;
  }
  return d;
};
const equator = crossing.find((c) => c.label === "The Equator");
const italy = dropin.find((c) => c.name === "Italy");
// Crossing: the Equator over Africa.
write("cover-crossing.json", { land: crop(420, 200, 220, 120), line: linePath(equator.pts), yes: equator.yes });
// Drop In: Europe without borders, Italy lifted out.
write("cover-dropin.json", { land: crop(430, 70, 140, 80).map((c) => c.d), piece: italy.d, c: italy.c });
// Landlocked: South America, with Bolivia and Paraguay lit.
write("cover-landlocked.json", { land: crop(250, 250, 130, 140) });
// Flipped: Italy's silhouette.
{
  const c = countries.find((x) => x.name === "Italy");
  write("cover-flipped.json", { d: c.d, box: c.box });
}
