const F = { A: "M0,14L5,0L10,14M2.2,9H7.8", B: "M0,0V14H6A3.8,3.8 0 0 0 6,6.4H0M6,6.4A3.2,3.2 0 0 0 6,0H0", C: "M9.5,3Q7.5,0 5,0Q0,0 0,7Q0,14 5,14Q7.5,14 9.5,11", D: "M0,0V14H4Q10,14 10,7Q10,0 4,0Z", E: "M9.5,0H0V14H9.5M0,7H7", F: "M9.5,0H0V14M0,7H7", G: "M9.5,3Q7.5,0 5,0Q0,0 0,7Q0,14 5,14Q10,14 10,8H5.5", H: "M0,0V14M10,0V14M0,7H10", I: "M5,0V14", K: "M0,0V14M9.5,0L0,8.5M3.6,5.6L10,14", L: "M0.5,0V14H9.5", M: "M0,14V0L5,8L10,0V14", N: "M0,14V0L10,14V0", O: "M5,0Q10,0 10,7Q10,14 5,14Q0,14 0,7Q0,0 5,0Z", P: "M0,14V0H6A4,4 0 0 1 6,8H0", R: "M0,14V0H6A4,4 0 0 1 6,8H0M5,8L10,14", S: "M9.5,2.6Q7.5,0 5,0Q0.5,0 0.5,3.6Q0.5,7 5,7Q9.5,7 9.5,10.4Q9.5,14 5,14Q2,14 0,11.4", T: "M0,0H10M5,0V14", U: "M0,0V9Q0,14 5,14Q10,14 10,9V0", V: "M0,0L5,14L10,0", W: "M0,0L2.5,14L5,4L7.5,14L10,0", X: "M0,0L10,14M10,0L0,14", Y: "M0,0L5,7L10,0M5,7V14" };
const n1 = (n) => +(+n).toFixed(1);
/** One stroke-drawn capital, centred on (cx, cy), cap height h. Needs a parent with stroke set. */
const glyph = (ch, cx, cy, h, rot = 0) => `<path d="${F[ch]}" transform="translate(${n1(cx)} ${n1(cy)})${rot ? ` rotate(${rot})` : ""} scale(${+(h / 14).toFixed(2)}) translate(-5 -7)"/>`;
/** A run of capitals centred on (cx, cy); step is the distance between letter centres. */
const word = (s, cx, cy, h, step, attrs) => `<g fill="none" stroke-linecap="round" stroke-linejoin="round"${attrs.includes("stroke-width") ? "" : ' stroke-width="2.5"'} ${attrs}>${[...s].map((ch, i) => (ch === " " ? "" : glyph(ch, cx + (i - (s.length - 1) / 2) * step, cy, h))).join("")}</g>`;
/** A thick tile: side, face, soft top sheen and a crisp top highlight. */
const tile = (x, y, w, h, r, face, side, d = 6) => `<rect x="${n1(x)}" y="${n1(y + d)}" width="${w}" height="${h}" rx="${r}" fill="${side}"/><rect x="${n1(x)}" y="${n1(y)}" width="${w}" height="${h}" rx="${r}" fill="${face}"/><path d="M${n1(x + r)},${n1(y + 1.3)}h${n1(w - 2 * r)}" stroke="#fff" stroke-width="1.3" stroke-linecap="round" opacity=".6"/>`;
const stops = (st) => st.map(([o, c, a]) => `<stop offset="${o}" stop-color="${c}"${a === undefined ? "" : ` stop-opacity="${a}"`}/>`).join("");
const rg = (id, cx, cy, r, st) => `<radialGradient id="${id}" cx="${cx}" cy="${cy}" r="${r}">${stops(st)}</radialGradient>`;
const lg = (id, x1, y1, x2, y2, st) => `<linearGradient id="${id}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}">${stops(st)}</linearGradient>`;
const dust = (rnd, repeat, n, col, y1 = 400) => repeat(n, () => `<circle cx="${(rnd() * 300).toFixed(0)}" cy="${(rnd() * y1).toFixed(0)}" r="${(rnd() * 1.3 + 0.3).toFixed(1)}" fill="${col}" opacity="${(rnd() * 0.5 + 0.1).toFixed(2)}"/>`);
/** Chain: STONE and NEAR in letter tiles, locked together by a golden chain link around the shared N and E. */
export default ({ rnd, repeat }) => {
  const p = "chain-", S = 37, T = 33, x = (i) => 37 + i * S, y0 = 108, y1 = 196;
  const row = (w, i0, y, shared) => [...w].map((ch, i) => { const hot = shared.includes(i), cx = x(i0 + i); return `<rect x="${cx - T / 2 + 3}" y="${y - T / 2 + 9}" width="${T}" height="${T}" rx="7" fill="#020a14" opacity=".45"/>${tile(cx - T / 2, y - T / 2, T, T, 7, `url(#${p}${hot ? "hot" : "steel"})`, hot ? "#8a4706" : "#1f3d5c", 6)}${word(ch, cx, y + 0.5, 18, 0, `stroke="${hot ? "#5a2a00" : "#0e2a45"}"`)}`; }).join("");
  const link = (dx, dy, c, w, o = 1) => `<rect x="${x(3) - 24 + dx}" y="${y0 - 30 + dy}" width="${S + 48}" height="${y1 - y0 + 60}" rx="30" fill="none" stroke="${c}" stroke-width="${w}" opacity="${o}"/>`;
  return `<defs>
${rg(p + "sky", "56%", "38%", "90%", [[0, "#2f7fc4"], [0.5, "#12365f"], [1, "#040c1c"]])}
${rg(p + "halo", "50%", "50%", "50%", [[0, "#fff0b0", 0.8], [0.45, "#ffb93a", 0.28], [1, "#ffb300", 0]])}
${lg(p + "steel", 0, 0, 1, 1, [[0, "#ffffff"], [0.5, "#cfe3f5"], [1, "#86a9c9"]])}
${lg(p + "hot", 0, 0, 1, 1, [[0, "#fff6c9"], [0.5, "#ffd257"], [1, "#f29a1f"]])}
${lg(p + "gold", 0, 0, 1, 1, [[0, "#fff3b8"], [0.35, "#ffc23a"], [0.7, "#c9700c"], [1, "#ffd76a"]])}
<filter id="${p}blur" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="8"/></filter>
</defs>
<g id="${p}bg">
<rect width="300" height="400" fill="url(#${p}sky)"/>
<g fill="none" stroke="#bfe0ff" stroke-width="5" opacity=".1" transform="rotate(-32 150 200)">${repeat(9, (i) => `<rect x="${-110 + i * 58}" y="${i % 2 ? 292 : 284}" width="74" height="${i % 2 ? 22 : 38}" rx="${i % 2 ? 11 : 19}"/>`)}${repeat(9, (i) => `<rect x="${-90 + i * 58}" y="${i % 2 ? 38 : 30}" width="74" height="${i % 2 ? 22 : 38}" rx="${i % 2 ? 11 : 19}"/>`)}</g>
${dust(rnd, repeat, 32, "#e3f2ff")}
</g>
<g id="${p}mid" transform="translate(152 170) rotate(-8) scale(1.08) translate(-146 -152)">
<ellipse cx="140" cy="296" rx="112" ry="12" fill="#01060f" opacity=".6"/>
<circle cx="${x(3) + S / 2}" cy="${(y0 + y1) / 2}" r="120" fill="url(#${p}halo)"/>
${link(4, 9, "#020a14", 13, 0.5)}${link(0, 0, "#7a3d00", 14)}${link(0, -2, `url(#${p}gold)`, 12)}
</g>
<g id="${p}hero" transform="translate(152 170) rotate(-8) scale(1.08) translate(-146 -152)">
${row("STONE", 0, y0, [3, 4])}${row("NEAR", 3, y1, [0, 1])}
<path d="M${x(3) - 27},${y0 + 14} V${y1 - 20}" stroke="#fff" stroke-width="1.6" opacity=".75" stroke-linecap="round"/>
<path d="M${x(3) - 6},${y0 - 33} h30" stroke="#fff" stroke-width="1.8" opacity=".8" stroke-linecap="round"/>
<g stroke="#fff6d0" stroke-linecap="round" stroke-width="2.2">${repeat(8, (i) => { const a = -2.7 + i * 0.32, cx = x(3) + S / 2, cy = y0 - 30; return `<path d="M${n1(cx + Math.cos(a) * 42)},${n1(cy + 22 + Math.sin(a) * 30)} L${n1(cx + Math.cos(a) * (52 + (i % 2) * 9))},${n1(cy + 22 + Math.sin(a) * (38 + (i % 2) * 8))}" opacity=".8"/>`; })}</g>
${repeat(10, () => `<circle cx="${(60 + rnd() * 200).toFixed(0)}" cy="${(50 + rnd() * 190).toFixed(0)}" r="${(rnd() * 1.7 + 0.6).toFixed(1)}" fill="#fff3c9" opacity="${(rnd() * 0.6 + 0.3).toFixed(2)}"/>`)}
</g>`;
};
