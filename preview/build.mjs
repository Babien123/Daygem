import * as esbuild from "esbuild";
import fs from "node:fs";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");
const out = path.join(root, "preview/dist");
fs.mkdirSync(out, { recursive: true });

const result = await esbuild.build({
  entryPoints: [path.join(root, "preview/App.tsx")],
  bundle: true,
  minify: process.env.NOMIN ? false : true,
  write: false,
  outdir: out,
  format: "iife",
  jsx: "automatic",
  target: "es2020",
  define: { "process.env.NODE_ENV": '"production"', "process.env.NEXT_PUBLIC_SITE_URL": '""', "process.env.NEXT_PUBLIC_SERVER_SYNC": '""', "process.env.NEXT_PUBLIC_CONTACT_EMAIL": '""', "process.env.NEXT_PUBLIC_LEAGUE_PERIOD": '""', "process.env.NEXT_PUBLIC_STATIC_COVERS": '"0"', "process.env.NEXT_PUBLIC_COVER_VERSION": '""' },
  loader: { ".module.css": "local-css", ".css": "css" },
  alias: {
    "@": path.join(root, "src"),
    "next/link": path.join(root, "preview/shims/link.tsx"),
    "next/navigation": path.join(root, "preview/shims/navigation.ts"),
  },
  // Server-only page metadata exports import "next" types only; drop them.
  external: [],
  logLevel: "warning",
});

const js = result.outputFiles.find((f) => f.path.endsWith(".js")).text;
const css = result.outputFiles.find((f) => f.path.endsWith(".css")).text;
const fonts = "https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,500..700&family=Geist:wght@400..700&family=Geist+Mono:wght@400..600&display=swap";
const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Daygem preview</title>
<meta name="claude:search" content="A playable preview of Daygem, a dark, premium daily games platform. Play the Headcount daily challenge, pick the panel with the most dots, and browse the home, daily, explore, leaderboards, leagues and profile pages. Similar to Wordle-style daily puzzle sites.">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="${fonts}">
<style>:root{--font-bricolage:"Bricolage Grotesque";--font-geist:"Geist";--font-geist-mono:"Geist Mono"}
${css.replace(/<\/style/gi, "<\\/style")}</style>
</head>
<body>
<div id="root"></div>
<script>${js.replace(/<\/script/gi, "<\\/script")}</script>
</body>
</html>`;
fs.writeFileSync(path.join(out, "index.html"), html);
console.log("wrote", (html.length / 1024).toFixed(0), "KB");
