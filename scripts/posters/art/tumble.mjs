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
/** Tumble: a glass well filling with letter tiles; WORD is traced in gold across the top of the pile while more tiles fall. */
export default ({ rnd, repeat }) => {
  const p = "tumble-", cols = ["KEW", "NIHO", "BUR", "LEPD", "YS", "GOTM"], S = 32, X0 = 150 - 3 * S, base = 268;
  const cx = (c) => X0 + c * S + S / 2, cy = (r) => base - r * S - S / 2;
  const hot = [[0, 2], [1, 3], [2, 2], [3, 3]], isHot = (c, r) => hot.some(([a, b]) => a === c && b === r);
  const piece = (kind, x, y, rot = 0) => `<use href="#${p}${kind}" transform="translate(${n1(x)} ${n1(y)})${rot ? ` rotate(${rot})` : ""}"/>`;
  const def = (kind, fill, sd) => `<g id="${p}${kind}"><rect x="-14.5" y="-10.5" width="29" height="29" rx="6" fill="${sd}"/><rect x="-14.5" y="-14.500" width="29" height="29" rx="6" fill="url(#${p}${fill})"/><path d="M-9,-13.2 h18" stroke="#fff" stroke-width="1.3" stroke-linecap="round" opacity=".6"/></g>`;
  const pathPts = hot.map(([c, r]) => `${cx(c)},${cy(r) - 2}`).join(" L");
  return `<defs>
${rg(p + "sky", "50%", "40%", "88%", [[0, "#4a3fd6"], [0.45, "#1b1a6e"], [1, "#05051c"]])}
${rg(p + "halo", "50%", "50%", "50%", [[0, "#fff3b0", 0.8], [0.45, "#ffc24a", 0.28], [1, "#ffb300", 0]])}
${lg(p + "t", 0, 0, 1, 1, [[0, "#e9fbff"], [0.5, "#8fdcf5"], [1, "#3f8fd0"]])}
${lg(p + "h", 0, 0, 1, 1, [[0, "#fff6c9"], [0.5, "#ffd257"], [1, "#f29a1f"]])}
${lg(p + "glass", 0, 0, 1, 0, [[0, "#9fd8ff", 0.28], [0.15, "#9fd8ff", 0.05], [0.85, "#9fd8ff", 0.05], [1, "#9fd8ff", 0.22]])}
${def("a", "t", "#1b4f8f")}${def("b", "h", "#8a4706")}
<filter id="${p}blur" x="-40%" y="-80%" width="180%" height="260%"><feGaussianBlur stdDeviation="7"/></filter>
</defs>
<g id="${p}bg">
<rect width="300" height="400" fill="url(#${p}sky)"/>
<g stroke="#b9c2ff" stroke-linecap="round" opacity=".14">${repeat(20, () => { const x = rnd() * 300, y = rnd() * 330; return `<path d="M${x.toFixed(0)},${y.toFixed(0)} v${(18 + rnd() * 50).toFixed(0)}" stroke-width="${(rnd() * 1.6 + 0.5).toFixed(1)}"/>`; })}</g>
${dust(rnd, repeat, 30, "#e3e6ff")}
</g>
<g id="${p}mid">
<ellipse cx="150" cy="306" rx="126" ry="13" fill="#02020f" opacity=".6"/>
<rect x="${X0 - 8}" y="44" width="${6 * S + 16}" height="${base - 36}" rx="10" fill="#070a2c" opacity=".75"/>
<rect x="${X0 - 8}" y="44" width="${6 * S + 16}" height="${base - 36}" rx="10" fill="url(#${p}glass)"/>
<g stroke="#9fb4ff" stroke-opacity=".13">${repeat(5, (i) => `<path d="M${X0 + (i + 1) * S},50 V${base}"/>`)}</g>
<path d="M${X0 - 8},40 V${base + 2} Q${X0 - 8},${base + 10} ${X0},${base + 10} H${X0 + 6 * S} Q${X0 + 6 * S + 8},${base + 10} ${X0 + 6 * S + 8},${base + 2} V40" fill="none" stroke="#bfe6ff" stroke-width="3" stroke-linecap="round" opacity=".85"/>
<path d="M${X0 - 4},54 V${base - 20}" stroke="#fff" stroke-width="1.5" stroke-linecap="round" opacity=".5"/>
<path d="M${X0 - 14},76 H${X0 + 6 * S + 14}" stroke="#ff5a7a" stroke-width="1.6" stroke-dasharray="6 5" opacity=".85"/>
<circle cx="${cx(1.5)}" cy="${cy(2.5)}" r="100" fill="url(#${p}halo)"/>
${repeat(4, (i) => `<path d="M${cx(4) - 9 + i * 6},${cy(3) - 24} v-${50 - (i % 2) * 18}" stroke="#dff3ff" stroke-width="${i % 2 ? 1.2 : 2.2}" stroke-linecap="round" opacity=".4"/><path d="M${cx(2) - 4 + i * 6},20 v-${30 - (i % 2) * 12}" stroke="#dff3ff" stroke-width="${i % 2 ? 1.2 : 2.2}" stroke-linecap="round" opacity=".35"/>`)}
</g>
<g id="${p}hero">
${cols.map((col, c) => [...col].map((ch, r) => (isHot(c, r) ? "" : piece("a", cx(c), cy(r)))).join("")).join("")}
${piece("a", cx(4) + 1, cy(3) - 3, 9)}${piece("a", cx(2) + 6, 38, -14)}
<g fill="none" stroke-linecap="round" stroke-linejoin="round" stroke-width="2.6" stroke="#0e2f5c">${cols.map((col, c) => [...col].map((ch, r) => (isHot(c, r) ? "" : glyph(ch, cx(c), cy(r) - 1.5, 15))).join("")).join("")}${glyph("A", cx(4) + 1, cy(3) - 4.5, 15, 9)}${glyph("C", cx(2) + 6, 36.5, 15, -14)}</g>
<path d="M${pathPts}" fill="none" stroke="#ffb300" stroke-width="30" stroke-linecap="round" stroke-linejoin="round" opacity=".55" filter="url(#${p}blur)"/>
<path d="M${pathPts}" fill="none" stroke="#fff3b0" stroke-width="9" stroke-linecap="round" stroke-linejoin="round" opacity=".9"/>
${hot.map(([c, r]) => piece("b", cx(c), cy(r) - 3)).join("")}
<g fill="none" stroke-linecap="round" stroke-linejoin="round" stroke-width="2.8" stroke="#5a2a00">${hot.map(([c, r], i) => glyph("WORD"[i], cx(c), cy(r) - 4.5, 16)).join("")}</g>
<circle cx="${cx(3) + 9}" cy="${cy(3) + 6}" r="6" fill="#fff"/><circle cx="${cx(3) + 9}" cy="${cy(3) + 6}" r="11" fill="none" stroke="#fff" stroke-width="1.5" opacity=".7"/>
${repeat(10, () => `<circle cx="${(X0 + rnd() * 150).toFixed(0)}" cy="${(110 + rnd() * 90).toFixed(0)}" r="${(rnd() * 1.7 + 0.6).toFixed(1)}" fill="#fff3c9" opacity="${(rnd() * 0.6 + 0.3).toFixed(2)}"/>`)}
</g>`;
};
