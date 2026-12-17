/** Verifies every Pinpoint city lies in (or within 30 km of) its country, then writes src/games/data/cities.json. */
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { geoContains, geoDistance } from "d3-geo";
import { feature } from "topojson-client";
import { CITIES } from "./cities.mjs";

const require = createRequire(import.meta.url);
const atlas = require("world-atlas/countries-10m.json");
const fc = feature(atlas, atlas.objects.countries);
const R = 6371.0088;
let bad = 0;
for (const [name, country, lat, lon] of CITIES) {
  const f = fc.features.find((x) => x.properties.name === country);
  if (!f) { console.log("NO COUNTRY", country); bad++; continue; }
  const p = [lon, lat];
  if (geoContains(f, p)) continue;
  // distance to the nearest border vertex
  const polys = f.geometry.type === "Polygon" ? [f.geometry.coordinates] : f.geometry.coordinates;
  let min = Infinity;
  for (const poly of polys) for (const v of poly[0]) min = Math.min(min, geoDistance(v, p) * R);
  if (min > 30) { console.log(`FAIL ${name}, ${country}: ${min.toFixed(0)} km outside`); bad++; }
}
const names = new Set(CITIES.map((c) => c[0]));
if (names.size !== CITIES.length) { console.log("duplicate names"); bad++; }
if (bad) process.exit(1);
const display = { "United States of America": "United States", "Dem. Rep. Congo": "DR Congo", "Dominican Rep.": "Dominican Republic" };
const out = CITIES.map(([name, country, lat, lon, tier]) => ({ name, country: display[country] ?? country, lat, lon, tier }));
fs.writeFileSync(path.resolve(import.meta.dirname, "../src/games/data/cities.json"), JSON.stringify(out));
console.log(`all ${CITIES.length} cities verified`);
