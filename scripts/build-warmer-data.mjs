/**
 * Data for Warmer (guess the hidden country, hotter as you get closer).
 * From Natural Earth 110m via world-atlas, the same source and names as world.json.
 * Run: node scripts/build-warmer-data.mjs  →  src/games/data/warmer.json
 *
 * Per country: border points (lon/lat, 1 decimal) for border-to-border distance,
 * a centroid for the direction arrow, and the area. `target` marks countries big and
 * well known enough to be the hidden answer; every country can be guessed.
 */
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { geoArea, geoCentroid } from "d3-geo";
import { feature } from "topojson-client";

const require = createRequire(import.meta.url);
const root = path.resolve(import.meta.dirname, "..");
const R = 6371.0088;
const atlas = require("world-atlas/countries-110m.json");
const fc = feature(atlas, atlas.objects.countries);

/** Same names as world.json, so guesses can be coloured on the map. */
const displayName = (n) => ({ "United States of America": "United States", "Dem. Rep. Congo": "DR Congo" })[n] ?? n;
/** Full names shown to players, where the atlas abbreviates. */
const LABELS = {
  "Bosnia and Herz.": "Bosnia and Herzegovina",
  "Central African Rep.": "Central African Republic",
  "Dominican Rep.": "Dominican Republic",
  "Eq. Guinea": "Equatorial Guinea",
  "Falkland Is.": "Falkland Islands",
  "Fr. S. Antarctic Lands": "French Southern Lands",
  Macedonia: "North Macedonia",
  "N. Cyprus": "Northern Cyprus",
  "S. Sudan": "South Sudan",
  "Solomon Is.": "Solomon Islands",
  "W. Sahara": "Western Sahara",
  eSwatini: "Eswatini",
};
/** Disputed or unfamiliar entries that make poor answers (still guessable). */
const NOT_TARGET = new Set(["W. Sahara", "N. Cyprus", "Somaliland", "Fr. S. Antarctic Lands", "Falkland Is.", "Kosovo", "Puerto Rico", "Palestine", "New Caledonia", "Greenland", "Eq. Guinea", "eSwatini", "Brunei", "Timor-Leste", "Vanuatu", "Solomon Is.", "Bahamas", "Fiji", "Trinidad and Tobago", "Djibouti", "Gambia", "Lesotho", "Montenegro", "Luxembourg"]);

const out = [];
for (const f of fc.features) {
  const atlasName = f.properties.name;
  if (atlasName === "Antarctica") continue;
  const polys = f.geometry.type === "Polygon" ? [f.geometry.coordinates] : f.geometry.coordinates;
  const seen = new Set();
  const pts = [];
  for (const poly of polys)
    for (const [lon, lat] of poly[0]) {
      const p = [Math.round(lon * 10) / 10, Math.round(lat * 10) / 10];
      const k = p.join(",");
      if (!seen.has(k)) (seen.add(k), pts.push(p));
    }
  const area = geoArea(f) * R * R;
  const [cx, cy] = geoCentroid(f);
  out.push({
    name: displayName(atlasName),
    label: LABELS[atlasName] ?? displayName(atlasName),
    pts,
    c: [Math.round(cx * 10) / 10, Math.round(cy * 10) / 10],
    area: Math.round(area),
    target: area > 25_000 && !NOT_TARGET.has(atlasName),
  });
}
out.sort((a, b) => a.label.localeCompare(b.label));
fs.writeFileSync(path.join(root, "src/games/data/warmer.json"), JSON.stringify(out));
console.log(out.length, "countries,", out.filter((c) => c.target).length, "targets,", (JSON.stringify(out).length / 1024).toFixed(0), "KB");
