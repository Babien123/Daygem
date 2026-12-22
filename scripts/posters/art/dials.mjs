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
/** Dials: a brass letter lock, four dials turned so all three rows spell words; the shackle springs open. */
export default ({ rnd, repeat }) => {
  const p = "dials-", rows = ["GOLD", "OPEN", "KEYS"], dx = (i) => 150 + (i - 1.5) * 50, ry = [154, 198, 242], hh = [13, 22, 13];
  return `<defs>
${rg(p + "sky", "50%", "44%", "88%", [[0, "#3b4fd0"], [0.45, "#16205f"], [1, "#050718"]])}
${rg(p + "halo", "50%", "50%", "50%", [[0, "#fff3b0", 0.75], [0.45, "#ffc24a", 0.25], [1, "#ffb300", 0]])}
${lg(p + "brass", 0, 0, 1, 1, [[0, "#fff1b8"], [0.3, "#f0b93c"], [0.7, "#a8660f"], [1, "#e0a233"]])}
${lg(p + "steel", 0, 0, 1, 0, [[0, "#6a7896"], [0.35, "#f4f8ff"], [0.6, "#b9c6de"], [1, "#56627e"]])}
${lg(p + "drum", 0, 0, 0, 1, [[0, "#3a2a14"], [0.2, "#c9b68a"], [0.5, "#fffaf0"], [0.8, "#c9b68a"], [1, "#3a2a14"]])}
${lg(p + "win", 0, 0, 0, 1, [[0, "#8dffb0", 0.1], [0.5, "#8dffb0", 0.5], [1, "#8dffb0", 0.1]])}
<filter id="${p}blur" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="9"/></filter>
</defs>
<g id="${p}bg">
<rect width="300" height="400" fill="url(#${p}sky)"/>
<g fill="none" stroke="#b9c6ff" opacity=".13">${repeat(7, (i) => `<circle cx="150" cy="198" r="${92 + i * 30}" stroke-width="${i % 2 ? 0.6 : 1.2}" stroke-dasharray="${i % 2 ? "1 5" : "40 9"}"/>`)}</g>
${dust(rnd, repeat, 34, "#e3e8ff")}
</g>
<g id="${p}mid" transform="rotate(-5 150 190)">
<ellipse cx="150" cy="318" rx="122" ry="14" fill="#02030c" opacity=".6"/>
<circle cx="150" cy="150" r="150" fill="url(#${p}halo)"/>
<path d="M98,130 V78 A52,52 0 0 1 202,78 V98" fill="none" stroke="#02030c" stroke-width="20" opacity=".4" transform="translate(5 7)"/>
<path d="M98,130 V78 A52,52 0 0 1 202,78 V98" fill="none" stroke="url(#${p}steel)" stroke-width="19"/>
<path d="M92,120 V78 A58,58 0 0 1 150,20" fill="none" stroke="#fff" stroke-width="2" opacity=".8" stroke-linecap="round"/>
<path d="M192.500,98 h19" stroke="#39445e" stroke-width="3"/>
<g stroke="#fff6d0" stroke-linecap="round" stroke-width="2.4"><path d="M190,106 l-7,9M202,108 v11M214,106 l7,9" opacity=".9"/></g>
</g>
<g id="${p}hero" transform="rotate(-5 150 190)">
<rect x="34" y="132" width="240" height="160" rx="24" fill="#02030c" opacity=".45"/>
<rect x="30" y="126" width="240" height="160" rx="24" fill="#6b3d06"/>
<rect x="30" y="118" width="240" height="160" rx="24" fill="url(#${p}brass)"/>
<rect x="31.2" y="119.200" width="237.600" height="157.600" rx="23" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="1.4"/>
<rect x="44" y="130" width="212" height="136" rx="14" fill="#1a0f04"/>
${repeat(4, (i) => `<rect x="${dx(i) - 22}" y="134" width="44" height="128" rx="6" fill="url(#${p}drum)"/><path d="M${dx(i) - 22},176 h44M${dx(i) - 22},220 h44" stroke="#3a2a14" stroke-opacity=".35"/>`)}
<rect x="40" y="176" width="220" height="44" rx="9" fill="#3df59a" opacity=".55" filter="url(#${p}blur)"/>
<rect x="44" y="134" width="212" height="128" rx="6" fill="url(#${p}win)"/>
<rect x="41" y="176" width="218" height="44" rx="9" fill="none" stroke="#0a8a55" stroke-width="5"/>
<rect x="41" y="176" width="218" height="44" rx="9" fill="none" stroke="#b6ffd0" stroke-width="2"/>
${rows.map((w, r) => word(w, 150, ry[r], hh[r], 50, `stroke="${r === 1 ? "#063d27" : "#4a3a1c"}" stroke-width="${r === 1 ? 2.7 : 2.4}" opacity="${r === 1 ? 1 : 0.8}"`)).join("")}
${repeat(4, (i) => `<circle cx="${[42, 258, 42, 258][i]}" cy="${[130, 130, 266, 266][i]}" r="3.4" fill="#7a4a08"/><circle cx="${[42, 258, 42, 258][i] - 0.8}" cy="${[130, 130, 266, 266][i] - 0.8}" r="1.3" fill="#fff3c0"/>`)}
${repeat(9, () => `<circle cx="${(40 + rnd() * 220).toFixed(0)}" cy="${(30 + rnd() * 90).toFixed(0)}" r="${(rnd() * 1.7 + 0.6).toFixed(1)}" fill="#fff3c9" opacity="${(rnd() * 0.6 + 0.3).toFixed(2)}"/>`)}
</g>`;
};
