/**
 * Generates the map data used by Landmass and Pinpoint from Natural Earth
 * (public domain, via the world-atlas package). Run: node scripts/build-geo-data.mjs
 *
 * Outputs (committed, so the app never needs the raw atlas):
 *   src/games/data/countries.json  silhouettes in km, centred on each country, with areas
 *   src/games/data/world.json      an Equal Earth world map, one path per country
 */
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { geoArea, geoAzimuthalEqualArea, geoCentroid, geoDistance, geoEqualEarth, geoPath } from "d3-geo";
import { feature } from "topojson-client";

const require = createRequire(import.meta.url);
const root = path.resolve(import.meta.dirname, "..");
const R = 6371.0088; // mean Earth radius, km

const atlas50 = require("world-atlas/countries-50m.json");
const atlas110 = require("world-atlas/countries-110m.json");
const fc50 = feature(atlas50, atlas50.objects.countries);
const fc110 = feature(atlas110, atlas110.objects.countries);

/** Recognisable countries used by Landmass. Atlas names. */
const LANDMASS_POOL = [
  "Sweden", "Norway", "Finland", "Denmark", "Iceland", "United Kingdom", "Ireland", "Germany", "Poland", "Italy", "Spain",
  "Portugal", "Greece", "Austria", "Switzerland", "Czechia", "Hungary", "Romania", "Ukraine", "Belarus", "Turkey", "Russia",
  "Kazakhstan", "Mongolia", "China", "Japan", "South Korea", "North Korea", "India", "Pakistan", "Afghanistan", "Iran", "Iraq",
  "Saudi Arabia", "Yemen", "Oman", "Syria", "Israel", "Egypt", "Libya", "Algeria", "Morocco", "Tunisia", "Nigeria", "Ethiopia",
  "Kenya", "Tanzania", "Madagascar", "South Africa", "Namibia", "Angola", "Dem. Rep. Congo", "Sudan", "Chad", "Mali", "Somalia",
  "Thailand", "Vietnam", "Myanmar", "Malaysia", "Indonesia", "Philippines", "Papua New Guinea", "Australia", "New Zealand",
  "Canada", "United States of America", "Mexico", "Cuba", "Guatemala", "Colombia", "Venezuela", "Peru", "Brazil", "Bolivia",
  "Chile", "Argentina", "Paraguay", "Uruguay", "Ecuador", "Greenland", "Bangladesh", "Nepal", "Sri Lanka", "Netherlands",
  "Belgium", "Croatia", "Serbia", "Bulgaria", "Latvia", "Lithuania", "Estonia", "Uzbekistan", "Cambodia", "Laos", "Zimbabwe",
  "Zambia", "Botswana", "Mozambique", "Ghana", "Cameroon", "Niger",
];

const ringArea = (ring) => geoArea({ type: "Polygon", coordinates: [ring] });

/** Drops far-away small parts (overseas territories) so silhouettes read as the country people picture. */
function trim(f) {
  const polys = f.geometry.type === "Polygon" ? [f.geometry.coordinates] : f.geometry.coordinates;
  const withArea = polys.map((p) => ({ p, a: geoArea({ type: "Polygon", coordinates: p }) }));
  const total = withArea.reduce((s, x) => s + x.a, 0);
    // Grow a cluster from the main landmass: keep any part within 1200 km of a kept part
  // (island chains stay together), or any part that is a large share of the country.
  const items0 = withArea.map((x) => ({ ...x, c: geoCentroid({ type: "Polygon", coordinates: x.p }) }));
  const items = items0;
  const main = items.reduce((m, x) => (x.a > m.a ? x : m));
  const kept = items.filter((x) => x === main || x.a / total > 0.15);
  let grew = true;
  while (grew) {
    grew = false;
    for (const x of items) {
      if (kept.includes(x)) continue;
      if (kept.some((k) => geoDistance(k.c, x.c) * R < 1200)) {
        kept.push(x);
        grew = true;
      }
    }
  }
  const keptArea = kept.reduce((s, x) => s + x.a, 0);
  return { geometry: { type: "MultiPolygon", coordinates: kept.map((x) => x.p) }, droppedShare: 1 - keptArea / total, keptArea };
}

function simplifyRing(pts, tol) {
  const out = [pts[0]];
  for (const p of pts.slice(1)) {
    const q = out[out.length - 1];
    if (Math.hypot(p[0] - q[0], p[1] - q[1]) >= tol) out.push(p);
  }
  return out.length >= 4 ? out : null;
}

const countries = [];
const skipped = [];
for (const name of LANDMASS_POOL) {
  const f = fc50.features.find((x) => x.properties.name === name);
  if (!f) {
    skipped.push(`${name}: not in atlas`);
    continue;
  }
  const t = trim(f);
  if (t.droppedShare > 0.03) {
    skipped.push(`${name}: ${(t.droppedShare * 100).toFixed(1)}% of area is overseas`);
    continue;
  }
  const area = t.keptArea * R * R;
  const c = geoCentroid(t.geometry);
  const proj = geoAzimuthalEqualArea().rotate([-c[0], -c[1]]).scale(R).translate([0, 0]);
  const tol = Math.sqrt(area) / 160;
  const unit = tol / 2; // coordinates are stored as integers in this unit
  const minRing = (t.keptArea * 0.0015);
  const rings = [];
  for (const poly of t.geometry.coordinates) {
    if (ringArea(poly[0]) < minRing && ringArea(poly[0]) < 2 * Math.PI) continue; // tiny islets
    const projected = poly[0].map((p) => proj(p));
    const s = simplifyRing(projected, tol);
    if (s) rings.push(s.map(([x, y]) => [Math.round(x / unit), Math.round(y / unit)]));
  }
  // Relative path commands keep the numbers small.
  const d = rings
    .map((r) => `M${r[0][0]} ${r[0][1]}l` + r.slice(1).map((p, i) => `${p[0] - r[i][0]} ${p[1] - r[i][1]}`).join(" ") + "z")
    .join("");
  const xs = rings.flat().map((p) => p[0]);
  const ys = rings.flat().map((p) => p[1]);
  countries.push({
    name: displayName(name),
    area: Math.round(area),
    d,
    /** km per path unit */
    unit: Number(unit.toFixed(4)),
    /** bounding box in path units */
    box: [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)],
  });
}

function displayName(n) {
  return { "United States of America": "United States", "Dem. Rep. Congo": "DR Congo", Czechia: "Czechia" }[n] ?? n;
}

// World map for Pinpoint (110m is plenty at map scale; no Antarctica).
const W = 1000;
const H = 520;
const world = fc110.features.filter((f) => f.properties.name !== "Antarctica");
const eq = geoEqualEarth().fitExtent([[4, 4], [W - 4, H - 4]], { type: "FeatureCollection", features: world });
const pathGen = geoPath(eq).digits(1);
const worldOut = {
  width: W,
  height: H,
  scale: eq.scale(),
  translate: eq.translate(),
  countries: world.map((f) => ({ name: displayName(f.properties.name), d: pathGen(f) })),
};

fs.writeFileSync(path.join(root, "src/games/data/countries.json"), JSON.stringify(countries));
fs.writeFileSync(path.join(root, "src/games/data/world.json"), JSON.stringify(worldOut));
console.log(`countries: ${countries.length} kept, ${skipped.length} skipped`);
skipped.forEach((s) => console.log("  skip", s));
console.log("sizes KB:", (JSON.stringify(countries).length / 1024).toFixed(0), (JSON.stringify(worldOut).length / 1024).toFixed(0));
