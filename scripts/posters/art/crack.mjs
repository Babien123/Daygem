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
/** Crack: three guesses as rows of cut gems (grey, amber, emerald); the last row is all emerald and blazing. */
export default ({ rnd, repeat }) => {
  const p = "crack-", rows = ["STONE", "BLEAK", "GLEAM"], col = ["nnnna", "ngggn", "ggggg"], S = 47, gx = (i) => 150 + (i - 2) * S, gy = [84, 136, 204];
  const oct = (cx, cy, r, k) => `M${n1(cx - r + k)},${n1(cy - r)}H${n1(cx + r - k)}L${n1(cx + r)},${n1(cy - r + k)}V${n1(cy + r - k)}L${n1(cx + r - k)},${n1(cy + r)}H${n1(cx - r + k)}L${n1(cx - r)},${n1(cy + r - k)}V${n1(cy - r + k)}Z`;
  const ink = { n: "#c9d3e6", a: "#5a2a00", g: "#053d2a" }, edge = { n: "#141a2c", a: "#7a3d00", g: "#04543a" };
  const shape = (t, r = 20) => `<g id="${p}k${t}"><path d="${oct(2, 6, r, 7.2)}" fill="#010807" opacity=".55"/><path d="${oct(0, 0, r, 7.2)}" fill="url(#${p}${t})" stroke="${edge[t]}" stroke-width="1.2"/><path d="${oct(0, 0, 13.2, 4)}" fill="#fff" opacity="${t === "n" ? 0.1 : 0.3}"/><path d="M-12.8,-20H12.8L9.2,-13.2H-9.2Z M-20,-12.8L-13.2,-9.2V9.2L-20,12.8Z" fill="#fff" opacity="${t === "n" ? 0.16 : 0.5}"/><path d="M20,-12.8L13.2,-9.2V9.2L9.2,13.2H-9.2L-12.800,20H12.8L20,12.8Z" fill="#000" opacity=".22"/></g>`;
  const gem = (ch, t, cx, cy, r) => `<use href="#${p}k${t}" transform="translate(${n1(cx)} ${n1(cy)})${r === 20 ? "" : ` scale(${r / 20})`}"/>${word(ch, cx, cy, r * 0.82, 0, `stroke="${ink[t]}"`)}`;
  return `<defs>
${rg(p + "sky", "50%", "52%", "85%", [[0, "#0f7a63"], [0.45, "#0a3140"], [1, "#03070f"]])}
${rg(p + "halo", "50%", "50%", "50%", [[0, "#c9ffe0", 0.9], [0.4, "#2ff0a0", 0.35], [1, "#2ff0a0", 0]])}
${lg(p + "g", 0, 0, 1, 1, [[0, "#b8ffd9"], [0.45, "#2fe39a"], [1, "#07875a"]])}
${lg(p + "a", 0, 0, 1, 1, [[0, "#fff0b0"], [0.45, "#ffb83a"], [1, "#d06a0a"]])}
${lg(p + "n", 0, 0, 1, 1, [[0, "#5d6a88"], [0.5, "#333c56"], [1, "#1d2338"]])}
${shape("n")}${shape("a")}${shape("g")}
<filter id="${p}blur" x="-30%" y="-120%" width="160%" height="340%"><feGaussianBlur stdDeviation="10"/></filter>
</defs>
<g id="${p}bg">
<rect width="300" height="400" fill="url(#${p}sky)"/>
<g stroke="#8dffd0" opacity=".12" stroke-linecap="round">${repeat(26, (i) => { const a = (i / 26) * 6.283 + 0.1; return `<path d="M${n1(150 + Math.cos(a) * 90)},${n1(204 + Math.sin(a) * 40)} L${n1(150 + Math.cos(a) * 360)},${n1(204 + Math.sin(a) * 300)}" stroke-width="${i % 2 ? 0.7 : 1.8}"/>`; })}</g>
${dust(rnd, repeat, 34, "#d6fff0")}
</g>
<g id="${p}mid">
<ellipse cx="150" cy="300" rx="124" ry="13" fill="#010506" opacity=".6"/>
<rect x="22" y="52" width="256" height="118" rx="18" fill="#04111a" opacity=".55"/>
<rect x="22.5" y="52.5" width="255" height="117" rx="17.5" fill="none" stroke="#8dffd0" stroke-opacity=".3"/>
${repeat(10, (i) => gem(rows[(i / 5) | 0][i % 5], col[(i / 5) | 0][i % 5], gx(i % 5), gy[(i / 5) | 0], 20))}
<ellipse cx="150" cy="${gy[2]}" rx="170" ry="80" fill="url(#${p}halo)"/>
</g>
<g id="${p}hero">
<rect x="26" y="${gy[2] - 20}" width="248" height="44" rx="14" fill="#2ff0a0" opacity=".6" filter="url(#${p}blur)"/>
${repeat(5, (i) => gem(rows[2][i], "g", 150 + (i - 2) * 52, gy[2] - (i % 2 ? 0 : 3), 24))}
<g stroke="#eafff5" stroke-linecap="round" stroke-width="2.2">${repeat(11, (i) => { const x = 30 + i * 24; return `<path d="M${x},${gy[2] - 36 - (i % 2) * 4} v-${7 + (i % 3) * 4}M${x + 6},${gy[2] + 44 + (i % 2) * 4} v${6 + ((i + 1) % 3) * 4}" opacity="${i % 2 ? 0.85 : 0.5}"/>`; })}</g>
${repeat(5, (i) => { const x = 46 + i * 52, y = gy[2] - 21 + (i % 2) * 2; return `<path d="M${x},${y - 7} Q${x},${y} ${x + 7},${y} Q${x},${y} ${x},${y + 7} Q${x},${y} ${x - 7},${y} Q${x},${y} ${x},${y - 7}Z" fill="#fff" opacity="${i % 2 ? 0.7 : 1}"/>`; })}
</g>`;
};
