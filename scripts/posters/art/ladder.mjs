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
/** Ladder: a ladder climbing out of the cold into the heat; the rungs read COLD, CORD, CARD, WARD, WARM. */
export default ({ rnd, repeat }) => {
  const p = "ladder-", words = ["COLD", "CORD", "CARD", "WARD", "WARM"], ys = [268, 218, 172, 131, 94];
  const sc = (y) => 0.64 + ((y - 94) / 174) * 0.36, hw = (y) => 96 * sc(y);
  const face = ["#3fb4ff", "#6f9fe8", "#b889c9", "#f08a6a", "#ffb93a"], side = ["#0b4f8f", "#2a4a96", "#643a80", "#96391f", "#a85a08"], ink = ["#04294f", "#0e1f55", "#34124a", "#4a1205", "#5a2c00"];
  return `<defs>
${lg(p + "sky", 0, 0, 0, 1, [[0, "#ff8a2e"], [0.3, "#8f2d4a"], [0.62, "#1b2a78"], [1, "#040a24"]])}
${rg(p + "sun", "50%", "50%", "50%", [[0, "#fff6c2", 1], [0.3, "#ffc24a", 0.6], [1, "#ff8a2e", 0]])}
${rg(p + "ice", "50%", "50%", "50%", [[0, "#5ac8ff", 0.5], [1, "#5ac8ff", 0]])}
${lg(p + "rail", 0, 0, 0, 1, [[0, "#fff0b0"], [0.35, "#ff9a5a"], [0.7, "#7a8ff0"], [1, "#2f6fd0"]])}
${lg(p + "sheen", 0, 0, 0, 1, [[0, "#fff", 0.55], [0.5, "#fff", 0.08], [1, "#000", 0.12]])}
<filter id="${p}blur" x="-40%" y="-120%" width="180%" height="340%"><feGaussianBlur stdDeviation="9"/></filter>
</defs>
<g id="${p}bg">
<rect width="300" height="400" fill="url(#${p}sky)"/>
<circle cx="150" cy="70" r="170" fill="url(#${p}sun)"/>
<g stroke="#fff0b0" opacity=".16" stroke-linecap="round">${repeat(18, (i) => { const a = 0.15 + (i / 17) * 2.84; return `<path d="M${n1(150 + Math.cos(a) * 60)},${n1(60 + Math.sin(a) * 60)} L${n1(150 + Math.cos(a) * 300)},${n1(60 + Math.sin(a) * 300)}" stroke-width="${i % 2 ? 0.8 : 2}"/>`; })}</g>
<ellipse cx="150" cy="330" rx="200" ry="90" fill="url(#${p}ice)"/>
${repeat(22, () => { const y = 200 + rnd() * 200; return `<circle cx="${(rnd() * 300).toFixed(0)}" cy="${y.toFixed(0)}" r="${(rnd() * 1.6 + 0.4).toFixed(1)}" fill="#dff3ff" opacity="${(rnd() * 0.5 + 0.15).toFixed(2)}"/>`; })}
${repeat(16, () => `<circle cx="${(rnd() * 300).toFixed(0)}" cy="${(rnd() * 170).toFixed(0)}" r="${(rnd() * 1.4 + 0.4).toFixed(1)}" fill="#fff3c0" opacity="${(rnd() * 0.5 + 0.2).toFixed(2)}"/>`)}
</g>
<g id="${p}mid">
<ellipse cx="150" cy="352" rx="130" ry="14" fill="#01030f" opacity=".6"/>
${[-1, 1].map((d) => `<path d="M${n1(150 + d * (hw(360) + 3))},360 L${n1(150 + d * (hw(40) + 3))},40" stroke="#030a24" stroke-width="13" stroke-linecap="round" opacity=".5" transform="translate(4 5)"/><path d="M${n1(150 + d * (hw(360) + 3))},360 L${n1(150 + d * (hw(40) + 3))},40" stroke="url(#${p}rail)" stroke-width="11" stroke-linecap="round"/><path d="M${n1(150 + d * (hw(360) + 3) - 3)},360 L${n1(150 + d * (hw(40) + 3) - 2.5)},40" stroke="#fff" stroke-width="1.4" stroke-linecap="round" opacity=".6"/>`).join("")}
<rect x="${n1(150 - hw(316))}" y="304" width="${n1(2 * hw(316))}" height="24" rx="8" fill="#16306e" opacity=".9"/>
</g>
<g id="${p}hero">
<rect x="${n1(150 - hw(94) - 6)}" y="74" width="${n1(2 * hw(94) + 12)}" height="42" rx="12" fill="#ffc24a" opacity=".75" filter="url(#${p}blur)"/>
${words.map((w, i) => { const y = ys[i], s = sc(y), W = 2 * hw(y), H = 40 * s, x0 = 150 - W / 2; return `<rect x="${n1(x0 + 3)}" y="${n1(y - H / 2 + 9 * s)}" width="${n1(W)}" height="${n1(H)}" rx="${n1(10 * s)}" fill="#030a24" opacity=".4"/>${tile(x0, y - H / 2, n1(W), n1(H), n1(10 * s), face[i], side[i], n1(6 * s))}<rect x="${n1(x0)}" y="${n1(y - H / 2)}" width="${n1(W)}" height="${n1(H)}" rx="${n1(10 * s)}" fill="url(#${p}sheen)"/>${word(w, 150, y + 0.5, 21 * s, 36 * s, `stroke="${ink[i]}" stroke-width="2.7"`)}`; }).join("")}
<g stroke="#fff6d0" stroke-linecap="round" stroke-width="2.2">${repeat(9, (i) => { const a = -2.75 + i * 0.3; return `<path d="M${n1(150 + Math.cos(a) * 74)},${n1(98 + Math.sin(a) * 34)} L${n1(150 + Math.cos(a) * (88 + (i % 2) * 10))},${n1(98 + Math.sin(a) * (46 + (i % 2) * 8))}" opacity="${i % 2 ? 0.9 : 0.55}"/>`; })}</g>
<path d="M150,${ys[0] - 26} v-7 m-5,5 l5,-6 l5,6" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" opacity=".7"/>
</g>`;
};
