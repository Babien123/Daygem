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
/** Jumble: letter tiles tumbling out of a scramble and dropping into their slots; T and I have landed, G, E and R are in the air. */
export default ({ rnd, repeat }) => {
  const p = "jumble-", sx = (i) => 37 + i * 46;
  const air = [["G", 84, 96, -24, 58], ["R", 214, 78, 19, 54], ["E", 168, 158, -11, 60]];
  const flying = ([ch, x, y, rot, s]) => `<g transform="rotate(${rot} ${x} ${y})"><rect x="${x - s / 2 + 5}" y="${y - s / 2 + 12}" width="${s}" height="${s}" rx="12" fill="#1c0500" opacity=".4"/>${tile(x - s / 2, y - s / 2, s, s, 12, `url(#${p}ivory)`, "#b0661c", 8)}<rect x="${x - s / 2 + 4}" y="${y - s / 2 + 4}" width="${s - 8}" height="${s - 8}" rx="9" fill="none" stroke="#fff" stroke-opacity=".5"/>${word(ch, x, y, s * 0.5, 0, 'stroke="#5a2204"')}</g>`;
  return `<defs>
${rg(p + "sky", "50%", "36%", "90%", [[0, "#ff9a2e"], [0.42, "#b8401a"], [1, "#2a0710"]])}
${rg(p + "halo", "50%", "50%", "50%", [[0, "#fff3b0", 0.85], [0.45, "#ffc24a", 0.3], [1, "#ffb300", 0]])}
${lg(p + "ivory", 0, 0, 1, 1, [[0, "#ffffff"], [0.5, "#ffeec6"], [1, "#f5c887"]])}
${lg(p + "slot", 0, 0, 0, 1, [[0, "#3a0c0c"], [1, "#6b1f14"]])}
<filter id="${p}blur" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="8"/></filter>
</defs>
<g id="${p}bg">
<rect width="300" height="400" fill="url(#${p}sky)"/>
<g fill="none" stroke="#ffe1a8" opacity=".15">${repeat(7, (i) => `<path d="M${-40 + i * 12},${120 + i * 44} q190,-${150 - i * 8} 380,-40" stroke-width="${i % 2 ? 0.7 : 1.3}"/>`)}</g>
${dust(rnd, repeat, 34, "#fff0cf")}
</g>
<g id="${p}mid">
<ellipse cx="150" cy="312" rx="128" ry="13" fill="#120206" opacity=".6"/>
<circle cx="150" cy="130" r="118" fill="url(#${p}halo)"/>
<g fill="none" stroke-linecap="round">
<path d="M84,96 C40,150 70,200 ${sx(2) + 20},232" stroke="#fff3c9" stroke-width="2" stroke-dasharray="1 7" opacity=".7"/>
<path d="M214,78 C276,130 262,190 ${sx(4) + 20},232" stroke="#fff3c9" stroke-width="2" stroke-dasharray="1 7" opacity=".7"/>
${repeat(4, (i) => `<path d="M${176 + i * 9},${118 - i * 7} q${16 + i * 3},-22 ${44 + i * 4},-26" stroke="#fff" stroke-width="${3 - i * 0.5}" opacity="${0.4 - i * 0.08}"/>`)}
${repeat(4, (i) => `<path d="M${118 - i * 4},${60 - i * 6} q-30,-4 -50,${14 + i * 3}" stroke="#fff" stroke-width="${3 - i * 0.5}" opacity="${0.4 - i * 0.08}"/>`)}
</g>
<rect x="24" y="230" width="252" height="66" rx="18" fill="#1c0508" opacity=".55"/>
<rect x="24.5" y="230.5" width="251" height="65" rx="17.5" fill="none" stroke="#ffcf8a" stroke-opacity=".5"/>
${repeat(5, (i) => `<rect x="${sx(i)}" y="241" width="42" height="44" rx="9" fill="url(#${p}slot)"/><rect x="${sx(i) + 0.5}" y="241.5" width="41" height="43" rx="8.5" fill="none" stroke="#ffcf8a" stroke-opacity="${i === 2 ? 0.95 : 0.3}"${i === 2 ? ' stroke-width="1.8" stroke-dasharray="5 4"' : ""}/>`)}
</g>
<g id="${p}hero">
${flying(air[1])}${flying(air[0])}
${repeat(2, (i) => `${tile(sx(i), 235, 42, 42, 9, `url(#${p}ivory)`, "#b0661c", 6)}${word("TI"[i], sx(i) + 21, 256, 22, 0, 'stroke="#5a2204"')}`)}
<rect x="${168 - 34}" y="${158 - 30}" width="68" height="68" rx="14" fill="#ffd257" opacity=".55" filter="url(#${p}blur)"/>
${flying(air[2])}
<g stroke="#fff7d6" stroke-linecap="round" stroke-width="2.2">${repeat(5, (i) => `<path d="M${n1(152 + i * 7.5)},${108 - (i % 2) * 6} v-${12 + (i % 3) * 5}" opacity="${0.75 - (i % 2) * 0.3}"/>`)}</g>
${repeat(10, () => `<circle cx="${(30 + rnd() * 240).toFixed(0)}" cy="${(40 + rnd() * 190).toFixed(0)}" r="${(rnd() * 1.8 + 0.6).toFixed(1)}" fill="#fff6d0" opacity="${(rnd() * 0.6 + 0.3).toFixed(2)}"/>`)}
</g>`;
};
