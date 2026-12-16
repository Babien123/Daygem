/**
 * Data for Borders and Continental (and the map helpers in src/games/kit/atlas.ts).
 * From Natural Earth 110m via world-atlas, same names and projection as world.json.
 * Run: node scripts/build-atlas-data.mjs  →  src/games/data/atlas.json
 *
 * Per country: display label, continent ("" = ambiguous, never asked in Continental),
 * land neighbours (shared border arcs, so exact for this map), the centroid of its main
 * landmass [lon, lat], and that landmass's box in world.json map units.
 */
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { geoArea, geoCentroid, geoEqualEarth } from "d3-geo";
import { feature, neighbors } from "topojson-client";

const require = createRequire(import.meta.url);
const root = path.resolve(import.meta.dirname, "..");
const atlas = require("world-atlas/countries-110m.json");
const world = JSON.parse(fs.readFileSync(path.join(root, "src/games/data/world.json"), "utf8"));
const proj = geoEqualEarth().scale(world.scale).translate(world.translate);

const displayName = (n) => ({ "United States of America": "United States", "Dem. Rep. Congo": "DR Congo" })[n] ?? n;
const LABELS = {
  "Bosnia and Herz.": "Bosnia and Herzegovina", "Central African Rep.": "Central African Republic", "Dominican Rep.": "Dominican Republic",
  "Eq. Guinea": "Equatorial Guinea", "Falkland Is.": "Falkland Islands", "Fr. S. Antarctic Lands": "French Southern Lands",
  Macedonia: "North Macedonia", "N. Cyprus": "Northern Cyprus", "S. Sudan": "South Sudan", "Solomon Is.": "Solomon Islands",
  "W. Sahara": "Western Sahara", eSwatini: "Eswatini",
};
const C = (cont, names) => Object.fromEntries(names.split("|").map((n) => [n, cont]));
/** Continent per atlas name. Left out on purpose (transcontinental, disputed or territories): see AMBIGUOUS. */
const CONTINENT = {
  ...C("Africa", "Algeria|Angola|Benin|Botswana|Burkina Faso|Burundi|Cameroon|Central African Rep.|Chad|Congo|Côte d'Ivoire|Djibouti|Dem. Rep. Congo|Egypt|Eq. Guinea|Eritrea|eSwatini|Ethiopia|Gabon|Gambia|Ghana|Guinea|Guinea-Bissau|Kenya|Lesotho|Liberia|Libya|Madagascar|Malawi|Mali|Mauritania|Morocco|Mozambique|Namibia|Niger|Nigeria|Rwanda|Senegal|Sierra Leone|Somalia|South Africa|S. Sudan|Sudan|Tanzania|Togo|Tunisia|Uganda|Zambia|Zimbabwe"),
  ...C("Asia", "Afghanistan|Bangladesh|Bhutan|Brunei|Cambodia|China|India|Indonesia|Iran|Iraq|Israel|Japan|Jordan|Kuwait|Kyrgyzstan|Laos|Lebanon|Malaysia|Mongolia|Myanmar|Nepal|North Korea|Oman|Pakistan|Philippines|Qatar|Saudi Arabia|South Korea|Sri Lanka|Syria|Taiwan|Tajikistan|Thailand|Turkmenistan|United Arab Emirates|Uzbekistan|Vietnam|Yemen"),
  ...C("Europe", "Albania|Austria|Belarus|Belgium|Bosnia and Herz.|Bulgaria|Croatia|Czechia|Denmark|Estonia|Finland|France|Germany|Greece|Hungary|Iceland|Ireland|Italy|Latvia|Lithuania|Luxembourg|Macedonia|Moldova|Montenegro|Netherlands|Norway|Poland|Portugal|Romania|Serbia|Slovakia|Slovenia|Spain|Sweden|Switzerland|Ukraine|United Kingdom"),
  ...C("North America", "Bahamas|Belize|Canada|Costa Rica|Cuba|Dominican Rep.|El Salvador|Guatemala|Haiti|Honduras|Jamaica|Mexico|Nicaragua|Panama|Trinidad and Tobago|United States of America"),
  ...C("South America", "Argentina|Bolivia|Brazil|Chile|Colombia|Ecuador|Guyana|Paraguay|Peru|Suriname|Uruguay|Venezuela"),
  ...C("Oceania", "Australia|Fiji|New Zealand|Papua New Guinea|Solomon Is.|Vanuatu"),
};
const AMBIGUOUS = new Set("Russia|Turkey|Kazakhstan|Georgia|Armenia|Azerbaijan|Cyprus|N. Cyprus|Timor-Leste|Greenland|Falkland Is.|Fr. S. Antarctic Lands|Somaliland|W. Sahara|Kosovo|Palestine|Puerto Rico|New Caledonia".split("|"));

const geoms = atlas.objects.countries.geometries;
const fc = feature(atlas, atlas.objects.countries);
const nb = neighbors(geoms);
const out = [];
fc.features.forEach((f, i) => {
  const an = f.properties.name;
  if (an === "Antarctica") return;
  if (!(an in CONTINENT) && !AMBIGUOUS.has(an)) throw new Error(`no continent for ${an}`);
  const polys = f.geometry.type === "Polygon" ? [f.geometry.coordinates] : f.geometry.coordinates;
  let main = polys[0], best = -1;
  for (const p of polys) {
    const a = geoArea({ type: "Polygon", coordinates: p });
    if (a > best) (best = a), (main = p);
  }
  const mainF = { type: "Polygon", coordinates: main };
  const xs = [], ys = [];
  for (const pt of main[0]) {
    const q = proj(pt);
    if (q) xs.push(q[0]), ys.push(q[1]);
  }
  const r1 = (v) => Math.round(v * 10) / 10;
  const [cx, cy] = geoCentroid(mainF);
  out.push({
    name: displayName(an),
    label: LABELS[an] ?? displayName(an),
    cont: CONTINENT[an] ?? "",
    area: Math.round(geoArea(f) * 6371.0088 ** 2),
    c: [r1(cx), r1(cy)],
    box: [r1(Math.min(...xs)), r1(Math.min(...ys)), r1(Math.max(...xs)), r1(Math.max(...ys))],
    nb: nb[i].map((j) => displayName(fc.features[j].properties.name)).filter((n) => n !== "Antarctica").sort(),
  });
});
const names = new Set(world.countries.map((c) => c.name));
for (const c of out) if (!names.has(c.name)) throw new Error(`not on the world map: ${c.name}`);
fs.writeFileSync(path.join(root, "src/games/data/atlas.json"), JSON.stringify(out));
console.log(`${out.length} countries, ${out.filter((c) => c.cont).length} with a continent`);
