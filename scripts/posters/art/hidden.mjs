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
/** Hidden: SCAR ROTS in the dark; a beam falls across the gap and CARROT lights up orange. */
export default ({ rnd, repeat }) => {
  const p = "hidden-", s = "SCARROTS", S = 30, Y = 190, x = (i) => 150 + (i - 3.5) * S + (i < 4 ? -8 : 8);
  const dimRow = (y, o, n, off) => `<g opacity="${o}">${repeat(n, (i) => (i === 3 || i === 6 ? "" : `<rect x="${off + i * 27}" y="${y}" width="23" height="23" rx="5" fill="url(#${p}dim)"/>`))}</g>`;
  return `<defs>
${rg(p + "sky", "50%", "46%", "85%", [[0, "#27407e"], [0.5, "#101c44"], [1, "#04060f"]])}
${lg(p + "beam", 0, 0, 0, 1, [[0, "#fff6c2", 0.75], [0.6, "#ffd257", 0.22], [1, "#ffd257", 0]])}
${rg(p + "halo", "50%", "50%", "50%", [[0, "#ffe9a0", 0.9], [0.45, "#ff9a2e", 0.35], [1, "#ff9a2e", 0]])}
${lg(p + "dim", 0, 0, 1, 1, [[0, "#52628e"], [1, "#27325a"]])}
${lg(p + "hot", 0, 0, 1, 1, [[0, "#fff3c0"], [0.4, "#ffab3d"], [1, "#e8590c"]])}
<filter id="${p}blur" x="-30%" y="-150%" width="160%" height="400%"><feGaussianBlur stdDeviation="9"/></filter>
</defs>
<g id="${p}bg">
<rect width="300" height="400" fill="url(#${p}sky)"/>
<g fill="none" stroke="#a9bcff" opacity=".1">${repeat(9, (i) => `<path d="M0,${30 + i * 44} q150,${20 - i * 5} 300,0" stroke-width="${i % 2 ? 0.6 : 1.1}"/>`)}</g>
${dust(rnd, repeat, 36, "#dfe6ff")}
</g>
<g id="${p}mid">
<ellipse cx="150" cy="306" rx="124" ry="13" fill="#010208" opacity=".6"/>
${dimRow(84, 0.5, 9, 30)}${dimRow(270, 0.45, 9, 34)}
<path d="M128,-10 L178,-10 L${x(6) + 26},${Y + 40} L${x(1) - 26},${Y + 40}Z" fill="url(#${p}beam)"/>
<path d="M128,-10 L${x(1) - 26},${Y + 40}M178,-10 L${x(6) + 26},${Y + 40}" stroke="#fff6c2" stroke-opacity=".3"/>
<ellipse cx="150" cy="${Y + 6}" rx="150" ry="74" fill="url(#${p}halo)"/>
${[0, 7].map((i) => `${tile(x(i) - 13, Y - 17, 26, 38, 6, `url(#${p}dim)`, "#141a36", 5)}${word(s[i], x(i), Y + 2.5, 19, 0, 'stroke="#c6d0f2" opacity=".85"')}`).join("")}
</g>
<g id="${p}hero">
<rect x="${x(1) - 20}" y="${Y - 28}" width="${x(6) - x(1) + 40}" height="62" rx="16" fill="#ff8a1f" opacity=".7" filter="url(#${p}blur)"/>
<rect x="${x(1) - 21}" y="${Y - 35}" width="${x(6) - x(1) + 42}" height="74" rx="16" fill="#1a0a02" opacity=".55"/>
<rect x="${x(1) - 20.5}" y="${Y - 34.5}" width="${x(6) - x(1) + 41}" height="73" rx="15.5" fill="none" stroke="#ffe9a0" stroke-width="2"/>
${repeat(6, (i) => { const k = i + 1, yy = Y - 5 - (i % 2); return `${tile(x(k) - 14.5, yy - 22, 29, 44, 7, `url(#${p}hot)`, "#8a2f04", 7)}${word(s[k], x(k), yy + 0.5, 23, 0, 'stroke="#4a1a00" stroke-width="2.7"')}`; })}
<path d="M150,${Y - 48} v-22 M150,${Y + 52} v14" stroke="#ffe9a0" stroke-width="1.6" stroke-dasharray="3 4" opacity=".8"/>
<g stroke="#fff6d0" stroke-linecap="round" stroke-width="2.2">${repeat(9, (i) => { const xx = x(1) - 12 + i * 23.5; return `<path d="M${n1(xx)},${Y - 44 - (i % 2) * 5} v-${8 + (i % 3) * 5}" opacity="${i % 2 ? 0.85 : 0.5}"/>`; })}</g>
${repeat(12, () => `<circle cx="${(60 + rnd() * 180).toFixed(0)}" cy="${(40 + rnd() * 200).toFixed(0)}" r="${(rnd() * 1.7 + 0.6).toFixed(1)}" fill="#fff3c9" opacity="${(rnd() * 0.6 + 0.3).toFixed(2)}"/>`)}
</g>`;
};
