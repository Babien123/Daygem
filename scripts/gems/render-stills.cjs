/**
 * Renders the still gem images used on the home page, profile and header (public/gems/<gem>-<shards>.webp).
 * Same shader as the 3D results animation, so they match. Run after changing src/components/gem/engine.ts:
 *   node scripts/gems/render-stills.cjs   (needs Chromium; set PW_CHROME to its path if Playwright can't find it)
 */
const { chromium } = require("playwright");
const esbuild = require("esbuild");
const fs = require("fs"), path = require("path"), os = require("os");
const GEMS = ["quartz", "topaz", "amethyst", "emerald", "sapphire", "ruby", "diamond"];
const SIZE = 320;
(async () => {
  const root = path.resolve(__dirname, "../..");
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "gems-"));
  await esbuild.build({ entryPoints: [path.join(__dirname, "entry.ts")], bundle: true, outfile: path.join(tmp, "bundle.js"), format: "iife", logLevel: "warning" });
  fs.writeFileSync(path.join(tmp, "page.html"), `<!doctype html><body style="margin:0;background:transparent"><canvas id="c" width="${SIZE}" height="${SIZE}" style="width:${SIZE}px;height:${SIZE}px"></canvas><script src="bundle.js"></script>`);
  const out = path.join(root, "public/gems");
  fs.mkdirSync(out, { recursive: true });
  const b = await chromium.launch({ executablePath: process.env.PW_CHROME || undefined, args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
  const p = await b.newPage({ viewport: { width: SIZE, height: SIZE } });
  p.on("pageerror", (e) => console.error(e.message));
  await p.goto("file://" + path.join(tmp, "page.html"));
  for (const gem of GEMS)
    for (let shards = 0; shards <= 3; shards++) {
      const data = await p.evaluate(
        ([gem, shards]) => {
          window.forge({ gem, shards, transparent: true, spin: false, allowSoftware: true, angle: shards === 3 ? 0.35 : shards === 1 ? 4.19 : 5.24, pixelRatio: 2, zoom: 1.2, exposure: 1.2 });
          return document.getElementById("c").toDataURL("image/webp", 0.86);
        },
        [gem, shards],
      );
      fs.writeFileSync(path.join(out, `${gem}-${shards}.webp`), Buffer.from(data.split(",")[1], "base64"));
    }
  await b.close();
  console.log("wrote", GEMS.length * 4, "images to", out);
})();
