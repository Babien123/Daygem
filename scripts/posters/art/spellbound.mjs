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
/** Spellbound: four spellings of one word stacked up; the right one leaps forward, lit green with a tick. */
export default ({ rnd, repeat }) => {
  const p = "spellbound-", opts = ["RECIEVE", "RECEIVE", "RECEEVE", "RECIVE"], py = (i) => 62 + i * 54 + (i > 1 ? 8 : 0);
  const star = (x, y, r, o) => `<path d="M${x},${y - r} Q${x},${y} ${x + r},${y} Q${x},${y} ${x},${y + r} Q${x},${y} ${x - r},${y} Q${x},${y} ${x},${y - r}Z" fill="#fff" opacity="${o}"/>`;
  return `<defs>
${rg(p + "sky", "50%", "38%", "90%", [[0, "#c22ea8"], [0.45, "#5a1280"], [1, "#12042c"]])}
${rg(p + "halo", "50%", "50%", "50%", [[0, "#b6ffd0", 0.85], [0.45, "#3df59a", 0.3], [1, "#3df59a", 0]])}
${lg(p + "dim", 0, 0, 1, 1, [[0, "#8a55d6"], [1, "#3c1c7e"]])}
${lg(p + "win", 0, 0, 1, 1, [[0, "#f2fff6"], [0.4, "#8dffc0"], [1, "#16c47a"]])}
${rg(p + "tick", "35%", "30%", "80%", [[0, "#ffffff"], [0.5, "#d6ffe8"], [1, "#7fe8b4"]])}
<filter id="${p}blur" x="-30%" y="-90%" width="160%" height="280%"><feGaussianBlur stdDeviation="9"/></filter>
</defs>
<g id="${p}bg">
<rect width="300" height="400" fill="url(#${p}sky)"/>
<g stroke="#ffb8f2" opacity=".13" stroke-linecap="round">${repeat(22, (i) => { const a = (i / 22) * 6.283; return `<path d="M${n1(150 + Math.cos(a) * 70)},${n1(143 + Math.sin(a) * 70)} L${n1(150 + Math.cos(a) * 330)},${n1(143 + Math.sin(a) * 330)}" stroke-width="${i % 2 ? 0.7 : 1.6}"/>`; })}</g>
${dust(rnd, repeat, 36, "#ffe1fa")}
</g>
<g id="${p}mid" transform="rotate(-4 150 180)">
<ellipse cx="150" cy="318" rx="120" ry="13" fill="#080114" opacity=".6"/>
${[0, 2, 3].map((i) => `<rect x="50" y="${py(i) + 8}" width="204" height="42" rx="12" fill="#0d0320" opacity=".45"/>${tile(46, py(i), 208, 42, 12, `url(#${p}dim)`, "#230f55", 6)}${word(opts[i], 142, py(i) + 21, 15, 17, 'stroke="#e6d6ff" opacity=".78"')}<circle cx="234" cy="${py(i) + 21}" r="8" fill="none" stroke="#e6d6ff" stroke-opacity=".4" stroke-width="1.6"/>`).join("")}
<ellipse cx="150" cy="${py(1) + 24}" rx="170" ry="66" fill="url(#${p}halo)"/>
</g>
<g id="${p}hero" transform="rotate(-4 150 180)">
<rect x="30" y="${py(1)}" width="240" height="52" rx="15" fill="#3df59a" opacity=".6" filter="url(#${p}blur)"/>
<rect x="30" y="${py(1) + 12}" width="244" height="52" rx="15" fill="#0d0320" opacity=".5"/>
${tile(26, py(1) - 5, 248, 52, 15, `url(#${p}win)`, "#0a6b45", 9)}
${word(opts[1], 132, py(1) + 21.5, 19, 21.5, 'stroke="#064a30" stroke-width="2.7"')}
<circle cx="248" cy="${py(1) + 21}" r="17" fill="#0a6b45" opacity=".5" transform="translate(2 4)"/>
<circle cx="248" cy="${py(1) + 21}" r="17" fill="url(#${p}tick)"/>
<path d="M240,${py(1) + 21} l6,6.5 l10.5,-12" fill="none" stroke="#0a8a55" stroke-width="4.6" stroke-linecap="round" stroke-linejoin="round"/>
${star(40, py(1) - 16, 15, 0.95)}${star(266, py(1) + 62, 10, 0.85)}${star(206, py(1) - 22, 7, 0.8)}${star(70, py(1) + 66, 6, 0.7)}
${repeat(10, () => `<circle cx="${(24 + rnd() * 252).toFixed(0)}" cy="${(py(1) - 34 + rnd() * 120).toFixed(0)}" r="${(rnd() * 1.6 + 0.6).toFixed(1)}" fill="#eafff3" opacity="${(rnd() * 0.6 + 0.3).toFixed(2)}"/>`)}
</g>`;
};
