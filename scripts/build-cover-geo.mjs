/**
 * Covers only need a handful of shapes, but they used to import the full game data
 * (countries.json + world.json, ~350 KB), which every page showing a geography card downloaded.
 * This writes the small subsets the covers draw to src/games/data/cover-*.json (one per cover family).
 * Re-run after changing a geography cover or the geo data: node scripts/build-cover-geo.mjs
 */
import fs from "node:fs";
import path from "node:path";
import { geoEqualEarth } from "d3-geo";

const root = path.resolve(import.meta.dirname, "..");
const read = (f) => JSON.parse(fs.readFileSync(path.join(root, "src/games/data", f), "utf8"));
const countries = read("countries.json");
const world = read("world.json");

// Landmass, Outline and True Scale covers.
const SHAPES = ["Brazil", "Indonesia", "Italy", "Spain", "Germany"];
const shapes = Object.fromEntries(
  SHAPES.map((name) => {
    const c = countries.find((x) => x.name === name);
    if (!c) throw new Error(`missing country ${name}`);
    return [name, { d: c.d, unit: c.unit, box: c.box }];
  }),
);

// Map covers: keep only countries that touch the cropped view (absolute path coordinates).
const bbox = (d) => {
  const n = d.match(/-?\d+(\.\d+)?/g).map(Number);
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (let i = 0; i + 1 < n.length; i += 2) {
    x0 = Math.min(x0, n[i]); x1 = Math.max(x1, n[i]);
    y0 = Math.min(y0, n[i + 1]); y1 = Math.max(y1, n[i + 1]);
  }
  return [x0, y0, x1, y1];
};
const touching = ([vx0, vy0, vx1, vy1]) =>
  world.countries.filter((c) => {
    const [x0, y0, x1, y1] = bbox(c.d);
    return x1 >= vx0 && x0 <= vx1 && y1 >= vy0 && y0 <= vy1;
  });

const PIN_SHOWN = new Set([
  "Iceland", "Norway", "Sweden", "Finland", "Denmark", "United Kingdom", "Ireland", "France", "Spain", "Portugal", "Germany", "Poland",
  "Italy", "Netherlands", "Belgium", "Switzerland", "Austria", "Czechia", "Slovakia", "Hungary", "Romania", "Bulgaria", "Greece",
  "Serbia", "Croatia", "Bosnia and Herz.", "Slovenia", "Albania", "Macedonia", "Montenegro", "Kosovo", "Estonia", "Latvia",
  "Lithuania", "Belarus", "Ukraine", "Moldova", "Russia", "Turkey", "Morocco", "Algeria", "Tunisia", "Libya", "Luxembourg",
]);

// Pinpoint: a guess near Paris, the answer Rome; the cover is a 92-unit-wide 16:9 crop around them.
const project = geoEqualEarth().scale(world.scale).translate(world.translate);
const round = (p) => p.map((v) => Math.round(v * 100) / 100);
const guess = round(project([2.0, 49.5]));
const answer = round(project([12.5, 41.9]));
const cx = (guess[0] + answer[0]) / 2, cy = (guess[1] + answer[1]) / 2;
const w = 92, h = (w * 9) / 16;
const pinView = [cx - w / 2, cy - h / 2, w, h].map((v) => Math.round(v * 100) / 100);
const pinpoint = {
  guess,
  answer,
  view: pinView,
  countries: touching([pinView[0], pinView[1], pinView[0] + w, pinView[1] + h])
    .filter((c) => PIN_SHOWN.has(c.name))
    .map((c) => c.d),
};

// Warmer: fixed viewBox 330 120 380 300.
const WARM = ["Brazil", "Russia", "Egypt", "Sudan", "Chad", "Niger"];
const warmer = touching([330, 120, 710, 420]).map((c) => ({ d: c.d, ...(WARM.includes(c.name) ? { name: c.name } : {}) }));

const write = (name, data) => {
  const file = path.join(root, "src/games/data", name);
  fs.writeFileSync(file, JSON.stringify(data));
  console.log("wrote", name, (fs.statSync(file).size / 1024).toFixed(1), "KB");
};
write("cover-shapes.json", shapes);
write("cover-pinpoint.json", pinpoint);
write("cover-warmer.json", warmer);

// ---- Covers for the second wave of geography games (Borders, Nearer, Due North, Continental, Shape Rush, Capital Run).
import { geoInterpolate } from "d3-geo";
const atlas = read("atlas.json");
const byName = new Map(atlas.map((c) => [c.name, c]));
const r1 = (v) => Math.round(v * 10) / 10;
/** Path data with whole-number coordinates, for covers that show a big area (smaller file). */
const coarse = (d) => d.replace(/-?\d+\.\d+/g, (n) => String(Math.round(Number(n))));
const line = (pts) => pts.map(([x, y], i) => `${i ? "L" : "M"}${r1(x)},${r1(y)}`).join("");
const gc = (a, b) => {
  const f = geoInterpolate(a, b);
  return line(Array.from({ length: 33 }, (_, i) => project(f(i / 32))));
};

// Borders: Germany lit, three neighbours found. View 486 86 64 44.
const BORDERS_NEAR = ["France", "Poland", "Austria", "Czechia", "Switzerland", "Netherlands", "Belgium", "Denmark"];
const BORDERS_FOUND = ["France", "Poland", "Austria"];
const borders = touching([486, 86, 550, 130]).map((c) => ({
  d: c.d,
  t: c.name === "Germany" ? "lit" : BORDERS_FOUND.includes(c.name) ? "found" : BORDERS_NEAR.includes(c.name) ? "near" : "",
}));

// Nearer: London with great-circle routes to New York and Cairo. View 250 60 360 170.
const LON = [-0.13, 51.5], NYC = [-74, 40.7], CAI = [31.2, 30];
const nearer = {
  land: touching([250, 60, 610, 230]).map((c) => coarse(c.d)),
  far: gc(LON, NYC),
  near: gc(LON, CAI),
  pins: [LON, NYC, CAI].map((p) => project(p).map(r1)),
};

// Capital Run: a road trip Spain → France → Germany → Poland → Ukraine. View 470 92 110 58.
const TRIP = ["Spain", "France", "Germany", "Poland", "Ukraine"];
const capitalrun = {
  land: touching([470, 92, 580, 150]).map((c) => ({ d: c.d, t: c.name === "Ukraine" ? "here" : TRIP.includes(c.name) ? "visited" : "" })),
  stops: TRIP.map((n) => project(byName.get(n).c).map(r1)),
};

// Continental: Europe and Africa painted by continent, a few still grey. View 420 60 260 330.
const contOf = new Map(atlas.map((c) => [c.name, c.cont]));
const continental = touching([420, 60, 680, 390]).map((c, k) => ({ d: coarse(c.d), c: k % 5 === 0 ? "" : contOf.get(c.name) ?? "" }));

write("cover-borders.json", borders);
write("cover-nearer.json", nearer);
write("cover-capitalrun.json", capitalrun);
write("cover-continental.json", continental);

// Shape Rush: three more silhouettes for its fanned cards.
const RUSH = ["Japan", "Chile", "Egypt"];
write(
  "cover-rush.json",
  Object.fromEntries(RUSH.map((name) => {
    const c = countries.find((x) => x.name === name);
    return [name, { d: c.d, box: c.box }];
  })),
);
