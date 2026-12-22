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
/** Vowelless: CAKE with its vowels knocked out; A and E drift away as ghosts, C and K stay, and the fuse is burning. */
export default ({ rnd, repeat }) => {
  const p = "vowelless-", S = 60, T = 52, x = (i) => 150 + (i - 1.5) * S, Y = 196;
  const ghost = (ch, cx, cy, rot, s, o) => `<g transform="rotate(${rot} ${cx} ${cy})" opacity="${o}"><rect x="${cx - s / 2}" y="${cy - s / 2}" width="${s}" height="${s}" rx="${n1(s * 0.2)}" fill="url(#${p}ghost)"/><rect x="${cx - s / 2 + 0.8}" y="${cy - s / 2 + 0.8}" width="${s - 1.6}" height="${s - 1.600}" rx="${n1(s * 0.2)}" fill="none" stroke="#bff6ff" stroke-width="1.6"/>${word(ch, cx, cy, s * 0.5, 0, 'stroke="#eaffff"')}</g>`;
  return `<defs>
${rg(p + "sky", "46%", "40%", "90%", [[0, "#b3263f"], [0.45, "#571030"], [1, "#14040f"]])}
${rg(p + "halo", "50%", "50%", "50%", [[0, "#8ff3ff", 0.55], [0.5, "#3fd6f0", 0.16], [1, "#3fd6f0", 0]])}
${lg(p + "ivory", 0, 0, 1, 1, [[0, "#ffffff"], [0.5, "#ffe9d0"], [1, "#f0b48f"]])}
${lg(p + "ghost", 0, 0, 0, 1, [[0, "#9ff3ff", 0.5], [1, "#3fd6f0", 0.08]])}
${lg(p + "hole", 0, 0, 0, 1, [[0, "#1a0410"], [1, "#4a1028"]])}
${rg(p + "spark", "50%", "50%", "50%", [[0, "#ffffff", 1], [0.3, "#ffe07a", 0.8], [1, "#ff8a1f", 0]])}
<filter id="${p}blur" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="8"/></filter>
</defs>
<g id="${p}bg">
<rect width="300" height="400" fill="url(#${p}sky)"/>
<g fill="none" stroke="#ffb9c6" opacity=".12">${repeat(8, (i) => `<path d="M${-20 + i * 46},400 q${30 - i * 6},-200 ${-30 + i * 14},-400" stroke-width="${i % 2 ? 0.7 : 1.3}"/>`)}</g>
${dust(rnd, repeat, 34, "#ffe3e8")}
</g>
<g id="${p}mid">
<ellipse cx="150" cy="310" rx="124" ry="13" fill="#0a0208" opacity=".6"/>
<circle cx="${x(1) + 10}" cy="108" r="74" fill="url(#${p}halo)"/><circle cx="${x(3) - 6}" cy="84" r="74" fill="url(#${p}halo)"/>
${[1, 3].map((i) => `<rect x="${x(i) - T / 2}" y="${Y - T / 2}" width="${T}" height="${T + 4}" rx="11" fill="url(#${p}hole)"/><rect x="${x(i) - T / 2 + 1}" y="${Y - T / 2 + 1}" width="${T - 2}" height="${T + 2}" rx="10" fill="none" stroke="#ffb9c6" stroke-opacity=".6" stroke-width="1.6" stroke-dasharray="6 5"/>`).join("")}
<g stroke="#9ff3ff" stroke-linecap="round">${repeat(5, (i) => `<path d="M${x(1) - 16 + i * 8},${Y - 34 - (i % 2) * 6} q${4 + i},-18 ${2 + i * 2},-${34 + (i % 3) * 8}" fill="none" stroke-width="${i % 2 ? 1.2 : 2.2}" opacity="${0.55 - (i % 2) * 0.2}"/><path d="M${x(3) - 16 + i * 8},${Y - 34 - (i % 2) * 6} q${-2 - i},-26 ${-4 - i},-${48 + (i % 3) * 8}" fill="none" stroke-width="${i % 2 ? 1.2 : 2.2}" opacity="${0.5 - (i % 2) * 0.2}"/>`)}</g>
<path d="M34,268 H266" stroke="#2a0714" stroke-width="7" stroke-linecap="round"/>
<path d="M34,268 H176" stroke="#ffd9a0" stroke-width="4" stroke-linecap="round" stroke-dasharray="7 3"/>
<path d="M176,268 H266" stroke="#5a1a26" stroke-width="2" stroke-dasharray="2 5"/>
</g>
<g id="${p}hero">
${ghost("A", x(1) + 12, 108, 12, 48, 0.95)}${ghost("E", x(3) - 8, 78, -14, 42, 0.8)}
${[["C", 0, -4], ["K", 2, 3]].map(([ch, i, rot]) => `<g transform="rotate(${rot} ${x(i)} ${Y})"><rect x="${x(i) - T / 2 + 4}" y="${Y - T / 2 + 12}" width="${T}" height="${T}" rx="11" fill="#12030a" opacity=".5"/>${tile(x(i) - T / 2, Y - T / 2 - 4, T, T, 11, `url(#${p}ivory)`, "#9c4a2c", 9)}<rect x="${x(i) - T / 2 + 4}" y="${Y - T / 2}" width="${T - 8}" height="${T - 8}" rx="8" fill="none" stroke="#fff" stroke-opacity=".5"/>${word(ch, x(i), Y - 3.5, 28, 0, 'stroke="#4a0f1c" stroke-width="2.8"')}</g>`).join("")}
<circle cx="176" cy="268" r="26" fill="url(#${p}spark)"/>
<g stroke="#fff3c0" stroke-linecap="round" stroke-width="2">${repeat(8, (i) => { const a = i * 0.785 + 0.3; return `<path d="M${n1(176 + Math.cos(a) * 8)},${n1(268 + Math.sin(a) * 8)} L${n1(176 + Math.cos(a) * (15 + (i % 2) * 7))},${n1(268 + Math.sin(a) * (15 + (i % 2) * 7))}"/>`; })}</g>
${repeat(10, () => `<circle cx="${(70 + rnd() * 190).toFixed(0)}" cy="${(30 + rnd() * 130).toFixed(0)}" r="${(rnd() * 1.7 + 0.6).toFixed(1)}" fill="#dffbff" opacity="${(rnd() * 0.6 + 0.3).toFixed(2)}"/>`)}
</g>`;
};
