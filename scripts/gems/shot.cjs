// Dev helper: node scripts/gems/shot.cjs <outdir> [jobs-json] — renders frames of the gem moments for review.
// Needs /tmp/gemr/bundle.js: npx esbuild scripts/gems/entry.ts --bundle --format=iife --outfile=/tmp/gemr/bundle.js
const { chromium } = require("playwright");
const fs = require("fs"), path = require("path");
(async () => {
  const dir = "/tmp/gemr", out = process.argv[2] || "/tmp/gemr/out";
  fs.mkdirSync(out, { recursive: true });
  fs.writeFileSync(dir + "/page.html", fs.readFileSync(path.join(__dirname, "page.html"), "utf8").replace(/SIZE/g, process.env.SZ||"420"));
  const b = await chromium.launch({ executablePath: process.env.PW_CHROME || undefined, args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
  const p = await b.newPage({ viewport: { width: +(process.env.SZ||420), height: +(process.env.SZ||420) } });
  p.on("console", (m) => console.log("console:", m.text()));
  p.on("pageerror", (e) => console.log("err:", e.message));
  await p.goto("file://" + dir + "/page.html");
  const jobs = JSON.parse(process.argv[3] || '[{"gem":"emerald","shards":1,"animate":"shard","t":[0,0.3,0.7,1.2,1.6,1.7,2.2]},{"gem":"emerald","shards":3,"animate":"fuse","t":[0,0.5,1.0,1.4,1.9,2.1,2.15,2.4,3.0,3.6]}]');
  for (const j of jobs) {
    await p.evaluate((o) => window.forge({ gem: o.gem, shards: o.shards, animate: o.animate, animateLast: o.animateLast, bloom: true, spin: true, pixelRatio: 1, allowSoftware: true, zoom: o.zoom }), j);
    for (const t of j.t) {
      await p.evaluate((t) => window.__f.seek(t), t);
      await p.screenshot({ path: `${out}/${j.gem}-${j.animate || "idle"}-${j.shards}-${t}.png` });
    }
  }
  await b.close();
})();
