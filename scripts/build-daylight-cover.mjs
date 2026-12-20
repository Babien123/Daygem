/**
 * Daylight cover data: the world's land (Natural Earth 110m, same projection as world.json),
 * coarsely rounded, plus the night side at one fixed moment (21 June 2026, 09:30 UTC).
 * Pre-cut so the cover never loads game data. Run: node scripts/build-daylight-cover.mjs
 */
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { geoCircle, geoEqualEarth, geoPath } from "d3-geo";
import { feature } from "topojson-client";

const require = createRequire(import.meta.url);
const root = path.resolve(import.meta.dirname, "..");
const world = JSON.parse(fs.readFileSync(path.join(root, "src/games/data/world.json"), "utf8"));
const land = require("world-atlas/land-110m.json");
const proj = geoEqualEarth().scale(world.scale).translate(world.translate);
const gen = geoPath(proj).digits(0);
const genFine = geoPath(proj).digits(2);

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
    const len = Math.hypot(bx - ax, by - ay);
    let far = -1, fd = 0;
    for (let i = a + 1; i < b; i++) {
      // A closed ring starts and ends on the same point: measure from that point instead.
      const d = len > 1e-9 ? Math.abs((pts[i][0] - ax) * (by - ay) - (pts[i][1] - ay) * (bx - ax)) / len : Math.hypot(pts[i][0] - ax, pts[i][1] - ay);
      if (d > fd) (fd = d), (far = i);
    }
    if (fd > tol) (keep[far] = 1), stack.push([a, far], [far, b]);
  }
  return pts.filter((_, i) => keep[i]);
}

// Same solar formula as src/games/daylight/logic.ts.
const RAD = Math.PI / 180;
function subsolar(utcMs) {
  const n = utcMs / 86_400_000 + 2440587.5 - 2451545.0;
  const L = (280.46 + 0.9856474 * n) % 360;
  const g = ((357.528 + 0.9856003 * n) % 360) * RAD;
  const lambda = (L + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * RAD;
  const eps = (23.439 - 0.0000004 * n) * RAD;
  const decl = Math.asin(Math.sin(eps) * Math.sin(lambda));
  const ra = Math.atan2(Math.cos(eps) * Math.sin(lambda), Math.cos(lambda));
  const gmst = (280.46061837 + 360.98564736629 * n) % 360;
  return [((((ra / RAD - gmst + 180) % 360) + 360) % 360) - 180, decl / RAD];
}

const polys = feature(land, land.objects.land).features.flatMap((f) => (f.geometry.type === "Polygon" ? [f.geometry.coordinates] : f.geometry.coordinates));
// No Antarctica.
const lf = { type: "MultiPolygon", coordinates: polys.filter((p) => Math.max(...p[0].map((q) => q[1])) > -60) };
// Simplified and rounded to whole map units: drop repeated points and the tiniest islands.
const clean = (d) =>
  d
    .split("Z")
    .filter(Boolean)
    .map((r) => {
      const pts = simplify(r.replace(/^M/, "").split("L").map((p) => p.split(",").map(Number)), 0.7).map(([x, y]) => `${Math.round(x)},${Math.round(y)}`);
      return pts.filter((p, i) => i === 0 || p !== pts[i - 1]);
    })
    .filter((pts) => pts.length > 5)
    .map((pts) => "M" + pts.join("L"))
    .join("Z") + "Z";
const landD = clean(genFine(lf));
const [lon, lat] = subsolar(Date.UTC(2026, 5, 21, 9, 30));
const night = gen(geoCircle().center([lon + 180, -lat]).radius(89.9).precision(3)());
const sun = proj([lon, lat]).map((v) => Math.round(v));
const sphere = gen({ type: "Sphere" });
const out = { land: landD, night, sun, sphere };
fs.writeFileSync(path.join(root, "src/games/daylight/cover.json"), JSON.stringify(out));
console.log("daylight cover", JSON.stringify(out).length, "bytes", { sun });
