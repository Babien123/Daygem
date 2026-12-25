// Draws the home screen icons from src/app/icon.svg. Run after changing the logo:
//   node scripts/icons/build-app-icons.cjs
const fs = require("node:fs");
const path = require("node:path");
const { chromium } = require("playwright");

const root = path.resolve(__dirname, "../..");
const out = path.join(root, "public/icons");
const svg = fs.readFileSync(path.join(root, "src/app/icon.svg"), "utf8");
const BG = "#09090b";
const inner = svg.replace(/^<svg[^>]*>/, "").replace(/<\/svg>\s*$/, "").replace(/<rect[^>]*\/>/, "");
const wrap = (body) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32">${body}</svg>`;
// Android cuts maskable icons to its own shape: only the middle 80% is sure to show.
const maskable = wrap(`<rect width="32" height="32" fill="${BG}"/><g transform="translate(16 16) scale(0.8) translate(-16 -16)">${inner}</g>`);
// The small mark in Android's status bar: only its outline is used, in one colour.
const badge = wrap(`<path fill="#fff" d="M16 1.8 30.2 16 16 30.2 1.8 16Z"/>`);

const JOBS = [
  ["icon-192.png", svg, 192],
  ["icon-512.png", svg, 512],
  ["maskable-512.png", maskable, 512],
  ["badge-96.png", badge, 96],
];

(async () => {
  fs.mkdirSync(out, { recursive: true });
  const browser = await chromium.launch(process.env.PW_CHROME ? { executablePath: process.env.PW_CHROME } : {});
  const page = await browser.newPage();
  for (const [name, art, size] of JOBS) {
    await page.setViewportSize({ width: size, height: size });
    await page.setContent(`<style>*{margin:0}svg{display:block;width:${size}px;height:${size}px}</style>${art}`);
    await page.screenshot({ path: path.join(out, name), omitBackground: true });
    console.log("wrote", name);
  }
  await browser.close();
})();
