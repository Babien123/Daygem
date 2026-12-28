/**
 * Finds paint in the games that phones with a forced dark theme would repaint, and leftovers of the old black look.
 *
 *   node scripts/check-play-colors.mjs            every game and the shared kit, a count per file
 *   node scripts/check-play-colors.mjs outline    one game (or more), line by line
 *
 * Paint is anything in a background, border or box-shadow. Letters (color, text-shadow) don't count.
 *   light   brightness over 205: turns black there. Use a tint: rgba(var(--room-tint), 0.7)
 *           Flat fills and lines in drawings (SVG, canvas) are left alone by those phones, so light colours are fine in them.
 *   stop    a light stop in an SVG gradient: those are repainted like a CSS background. Fill flat, or shade with darker stops.
 *   tint    a light "r, g, b" variable painted in a background. In a box-shadow it is left alone.
 *   dark    nearly black: a game is colour everywhere. Use --room, --room-lo or --well
 */
import fs from "node:fs";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");
const only = process.argv.slice(2);
const gamesDir = path.join(root, "src/games");
const dirs = only.length ? only : fs.readdirSync(gamesDir).filter((d) => fs.statSync(path.join(gamesDir, d)).isDirectory() && d !== "data");
const LETTERS = /^\s*(color|text-shadow|caret-color|-webkit-text-stroke[\w-]*|--focus-ring|mask(-image)?|-webkit-mask(-image)?)\s*:/;
const DRAWING = /^\s*(fill|stroke|filter)\s*:/;
const STOP = /stopColor=|stop-color\s*:/;

function colours(text) {
  const out = [];
  for (const m of text.matchAll(/#([0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{3})\b/g)) {
    const h = m[1].length === 3 ? [...m[1]].map((c) => c + c).join("") : m[1];
    out.push([m[0], parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16), 1]);
  }
  for (const m of text.matchAll(/rgba?\(\s*(\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\s*\)/g)) out.push([m[0], +m[1], +m[2], +m[3], m[4] === undefined ? 1 : +m[4]]);
  return out;
}

let total = 0;
for (const dir of dirs) {
  for (const file of fs.readdirSync(path.join(gamesDir, dir))) {
    if (!/\.(css|tsx)$/.test(file) || /^(Cover|.*\.test)\.tsx$/.test(file)) continue;
    const src = fs.readFileSync(path.join(gamesDir, dir, file), "utf8").replace(/\/\*[\s\S]*?\*\//g, (c) => c.replace(/[^\n]/g, " "));
    const found = [];
    // What a color-mix comes to can't be read here, only seen.
    const plain = src.replace(/color-mix\((?:[^()]|\((?:[^()]|\([^()]*\))*\))*\)/g, (c) => c.replace(/[^\n]/g, " "));
    plain.split("\n").forEach((line, i) => {
      for (const part of line.split(/[;{]/)) {
        if (LETTERS.test(part)) continue;
        for (const [name, r, g, b, a] of colours(part)) {
          const bright = 0.299 * r + 0.587 * g + 0.114 * b;
          if (bright > 205 && STOP.test(part)) found.push([i + 1, "stop", name]);
          else if (bright > 205 && a > 0.04 && file.endsWith(".css") && !DRAWING.test(part)) found.push([i + 1, "light", name]);
          else if (bright < 34 && Math.max(r, g, b) < 62 && a > 0.3) found.push([i + 1, "dark", name]);
        }
      }
    });
    // Tints are kept as "r, g, b" and painted as rgba(var(--t), 0.9): only the backgrounds they end up in matter.
    for (const m of plain.matchAll(/(--[\w-]+)\s*:\s*(\d+),\s*(\d+),\s*(\d+)\s*[;}]/g)) {
      if (0.299 * m[2] + 0.587 * m[3] + 0.114 * m[4] <= 205) continue;
      const painted = [...plain.matchAll(/background[\w-]*\s*:([^;}]*)/g)].some(([, value]) => [...value.matchAll(new RegExp(`rgba?\\(var\\(${m[1]}\\)(?:,\\s*([\\d.]+))?`, "g"))].some(([, a]) => a === undefined || +a > 0.25));
      if (painted) found.push([plain.slice(0, m.index).split("\n").length, "tint", m[0].replace(/[;}]$/, "").trim()]);
    }
    if (!found.length) continue;
    total += found.length;
    const at = path.join("src/games", dir, file);
    if (only.length) for (const [line, kind, name] of found) console.log(`${at}:${line}  ${kind.padEnd(5)}  ${name}`);
    else console.log(`${String(found.length).padStart(4)}  ${at}`);
  }
}
console.log(total ? `${total} to look at` : "all colours hold");
