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
/** Seek: a slab of letters; MOON already found on the diagonal, a bright drag sweeping across STAR. */
export default ({ rnd, repeat }) => {
  const p = "seek-", rows = ["MLETAS", "DORICU", "HAOPEN", "KIWNLY", "ESTARO", "CUBIDG"], C = 37, X0 = 150 - 3 * C, Y0 = 68;
  const cx = (c) => X0 + c * C + C / 2, cy = (r) => Y0 + r * C + C / 2;
  const found = (r, c) => r === c && r < 4, drag = (r, c) => r === 4 && c > 0 && c < 5;
  const pick = (f) => rows.map((row, r) => [...row].map((ch, c) => (f(r, c) ? glyph(ch, cx(c), cy(r), 18) : "")).join("")).join("");
  return `<defs>
${rg(p + "sky", "42%", "36%", "90%", [[0, "#4fae2c"], [0.5, "#155a22"], [1, "#031a0e"]])}
${lg(p + "slab", 0, 0, 1, 1, [[0, "#1d5a3c"], [0.5, "#0d3626"], [1, "#061d16"]])}
${lg(p + "gold", 0, 0, 1, 1, [[0, "#ffe98a"], [1, "#f29a1f"]])}
${rg(p + "halo", "50%", "50%", "50%", [[0, "#f6ffb0", 0.9], [0.4, "#c8ff5a", 0.35], [1, "#c8ff5a", 0]])}
<filter id="${p}blur" x="-30%" y="-150%" width="160%" height="400%"><feGaussianBlur stdDeviation="7"/></filter>
</defs>
<g id="${p}bg">
<rect width="300" height="400" fill="url(#${p}sky)"/>
<g stroke="#d6ffa0" opacity=".1">${repeat(13, (i) => `<path d="M${-60 + i * 34},0 l150,400" stroke-width="${i % 3 ? 0.6 : 1.2}"/>`)}</g>
${dust(rnd, repeat, 30, "#eaffc4")}
</g>
<g id="${p}mid" transform="rotate(-7 150 180)">
<ellipse cx="156" cy="322" rx="128" ry="14" fill="#010a05" opacity=".6"/>
<rect x="${X0 - 12}" y="${Y0 - 2}" width="${6 * C + 24}" height="${6 * C + 24}" rx="20" fill="#04140d"/>
<rect x="${X0 - 12}" y="${Y0 - 12}" width="${6 * C + 24}" height="${6 * C + 24}" rx="20" fill="url(#${p}slab)"/>
<rect x="${X0 - 11.5}" y="${Y0 - 11.5}" width="${6 * C + 23}" height="${6 * C + 23}" rx="19.5" fill="none" stroke="#b9ffb0" stroke-opacity=".4"/>
<g fill="#b9ffb0" opacity=".18">${repeat(25, (i) => `<circle cx="${X0 + (1 + (i % 5)) * C}" cy="${Y0 + (1 + ((i / 5) | 0)) * C}" r="1.2"/>`)}</g>
<g fill="none" stroke-linecap="round" stroke-linejoin="round" stroke-width="2.4" stroke="#d9f7d0" opacity=".8">${pick((r, c) => !found(r, c) && !drag(r, c) && !(r === 4 && c === 5))}</g>
</g>
<g id="${p}hero" transform="rotate(-7 150 180)">
<path d="M${cx(0)},${cy(0)} L${cx(3)},${cy(3)}" stroke="#7a3d00" stroke-width="29" stroke-linecap="round" transform="translate(0 4)"/>
<path d="M${cx(0)},${cy(0)} L${cx(3)},${cy(3)}" stroke="url(#${p}gold)" stroke-width="29" stroke-linecap="round"/>
<path d="M${cx(1) - 2},${cy(4) - 11} H${cx(4) + 2}" stroke="#fff" stroke-width="1.4" stroke-linecap="round" opacity=".8"/>
<path d="M${cx(0) - 4},${cy(0) - 9} L${cx(3) - 2},${cy(3) - 11}" stroke="#fff" stroke-width="1.4" stroke-linecap="round" opacity=".6"/>
<path d="M${cx(1)},${cy(4)} H${cx(4)}" stroke="#c8ff5a" stroke-width="40" stroke-linecap="round" opacity=".55" filter="url(#${p}blur)"/>
<path d="M${cx(1)},${cy(4) + 4} H${cx(4)}" stroke="#3d6b00" stroke-width="30" stroke-linecap="round"/>
<path d="M${cx(1)},${cy(4)} H${cx(4)}" stroke="#dcff7a" stroke-width="30" stroke-linecap="round"/>
<g fill="none" stroke-linecap="round" stroke-linejoin="round" stroke-width="2.7" stroke="#4a2300">${pick(found)}</g>
<g fill="none" stroke-linecap="round" stroke-linejoin="round" stroke-width="2.7" stroke="#17330a">${pick(drag)}</g>
<circle cx="${cx(4) + 22}" cy="${cy(4)}" r="34" fill="url(#${p}halo)"/>
<circle cx="${cx(4) + 22}" cy="${cy(4) + 1}" r="6" fill="#fff"/>
<g stroke="#f6ffd0" stroke-linecap="round" stroke-width="2">${repeat(7, (i) => { const a = -1.3 + i * 0.43, x = cx(4) + 22, y = cy(4) + 1; return `<path d="M${n1(x + Math.cos(a) * 13)},${n1(y + Math.sin(a) * 13)} L${n1(x + Math.cos(a) * (20 + (i % 2) * 7))},${n1(y + Math.sin(a) * (20 + (i % 2) * 7))}" opacity=".85"/>`; })}</g>
</g>`;
};
