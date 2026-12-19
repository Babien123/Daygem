// Dev helper: node scripts/gems/shot.cjs <outdir> — renders animation frames of the forge for review.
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
  const jobs = JSON.parse(process.argv[3] || '[{"gem":"amethyst","shards":3,"animateLast":true,"t":[0.6,1.2,1.9,2.4,3.0,5.0]}]');
  for (const j of jobs) {
    await p.evaluate((o) => window.forge({ gem: o.gem, shards: o.shards, animateLast: o.animateLast, bloom: true, pixelRatio: 1, allowSoftware: true, zoom: o.zoom }), j);
    for (const t of j.t) {
      await p.evaluate((t) => window.__f.seek(t), t);
      await p.screenshot({ path: `${out}/${j.gem}-${j.shards}-${t}.png` });
    }
  }
  await b.close();
})();
