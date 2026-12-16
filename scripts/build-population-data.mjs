/**
 * Builds src/games/data/population.json for More or Less from World Bank population
 * figures (2020), as packaged in world-countries-population-data (MIT).
 * Run: node scripts/build-population-data.mjs <path to country-wise-data.json>
 */
import fs from "node:fs";
import path from "node:path";

const src = process.argv[2];
if (!src) throw new Error("usage: node scripts/build-population-data.mjs <country-wise-data.json>");
const root = path.resolve(import.meta.dirname, "..");
const YEAR = "2020";

/** ISO3 -> the name players know. Countries only, no regions or aggregates. */
const NAMES = {
  AFG: "Afghanistan", AGO: "Angola", ALB: "Albania", ARE: "United Arab Emirates", ARG: "Argentina", ARM: "Armenia", AUS: "Australia",
  AUT: "Austria", AZE: "Azerbaijan", BEL: "Belgium", BGD: "Bangladesh", BGR: "Bulgaria", BIH: "Bosnia and Herzegovina", BLR: "Belarus",
  BOL: "Bolivia", BRA: "Brazil", CAN: "Canada", CHE: "Switzerland", CHL: "Chile", CHN: "China", CIV: "Ivory Coast", CMR: "Cameroon",
  COD: "DR Congo", COL: "Colombia", CRI: "Costa Rica", CUB: "Cuba", CYP: "Cyprus", CZE: "Czechia", DEU: "Germany", DNK: "Denmark",
  DOM: "Dominican Republic", DZA: "Algeria", ECU: "Ecuador", EGY: "Egypt", ESP: "Spain", EST: "Estonia", ETH: "Ethiopia", FIN: "Finland",
  FRA: "France", GBR: "United Kingdom", GEO: "Georgia", GHA: "Ghana", GRC: "Greece", GTM: "Guatemala", HND: "Honduras", HRV: "Croatia",
  HTI: "Haiti", HUN: "Hungary", IDN: "Indonesia", IND: "India", IRL: "Ireland", IRN: "Iran", IRQ: "Iraq", ISL: "Iceland", ISR: "Israel",
  ITA: "Italy", JAM: "Jamaica", JOR: "Jordan", JPN: "Japan", KAZ: "Kazakhstan", KEN: "Kenya", KHM: "Cambodia", KOR: "South Korea",
  KWT: "Kuwait", LAO: "Laos", LBN: "Lebanon", LBY: "Libya", LKA: "Sri Lanka", LTU: "Lithuania", LUX: "Luxembourg", LVA: "Latvia",
  MAR: "Morocco", MDG: "Madagascar", MEX: "Mexico", MLI: "Mali", MLT: "Malta", MMR: "Myanmar", MNG: "Mongolia", MOZ: "Mozambique",
  MYS: "Malaysia", NAM: "Namibia", NER: "Niger", NGA: "Nigeria", NIC: "Nicaragua", NLD: "Netherlands", NOR: "Norway", NPL: "Nepal",
  NZL: "New Zealand", OMN: "Oman", PAK: "Pakistan", PAN: "Panama", PER: "Peru", PHL: "Philippines", PNG: "Papua New Guinea", POL: "Poland",
  PRK: "North Korea", PRT: "Portugal", PRY: "Paraguay", QAT: "Qatar", ROU: "Romania", RUS: "Russia", RWA: "Rwanda", SAU: "Saudi Arabia",
  SDN: "Sudan", SEN: "Senegal", SGP: "Singapore", SOM: "Somalia", SRB: "Serbia", SVK: "Slovakia", SVN: "Slovenia", SWE: "Sweden",
  SYR: "Syria", TCD: "Chad", THA: "Thailand", TUN: "Tunisia", TUR: "Turkey", TZA: "Tanzania", UGA: "Uganda", UKR: "Ukraine",
  URY: "Uruguay", USA: "United States", UZB: "Uzbekistan", VEN: "Venezuela", VNM: "Vietnam", YEM: "Yemen", ZAF: "South Africa",
  ZMB: "Zambia", ZWE: "Zimbabwe",
};

const data = JSON.parse(fs.readFileSync(src, "utf8"));
const out = [];
for (const row of Object.values(data)) {
  const name = NAMES[row["Country Code"]];
  if (!name) continue;
  const pop = Number(row[YEAR]);
  if (!Number.isFinite(pop) || pop <= 0) throw new Error(`no ${YEAR} figure for ${name}`);
  out.push({ name, code: row["Country Code"], pop });
}
const missing = Object.keys(NAMES).filter((c) => !out.some((o) => o.code === c));
if (missing.length) throw new Error(`missing: ${missing.join(", ")}`);
out.sort((a, b) => b.pop - a.pop);
fs.writeFileSync(path.join(root, "src/games/data/population.json"), JSON.stringify({ year: Number(YEAR), source: "World Bank", countries: out }));
console.log(`wrote ${out.length} countries`);
