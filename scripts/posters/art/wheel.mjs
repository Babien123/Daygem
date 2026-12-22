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
/** Wheel: seven letter wedges spinning around an amber centre gem; the eight letters make PLANTERS. */
export default ({ rnd, repeat }) => {
  const p = "wheel-", cx = 150, cy = 176, R = 112, r = 45, outer = "SPLNETR", n = 7, gap = 0.055, rot = -0.42;
  const pt = (a, rad, dy = 0) => `${n1(cx + Math.cos(a) * rad)},${n1(cy + dy + Math.sin(a) * rad)}`;
  const wedge = (i, dy = 0, grow = 0) => { const a0 = rot + (i / n) * 6.2832 + gap, a1 = rot + ((i + 1) / n) * 6.2832 - gap; return `M${pt(a0, R + grow, dy)} A${R + grow},${R + grow} 0 0 1 ${pt(a1, R + grow, dy)} L${pt(a1 - 0.04, r - grow, dy)} A${r},${r} 0 0 0 ${pt(a0 + 0.04, r - grow, dy)}Z`; };
  const mid = (i) => rot + ((i + 0.5) / n) * 6.2832, hot = 1;
  const hex = (rad, dy = 0) => "M" + [0, 1, 2, 3, 4, 5].map((k) => pt(k * 1.0472 + 0.5236, rad, dy)).join("L") + "Z";
  const arc = (a0, a1, rad) => `M${pt(a0, rad)} A${rad},${rad} 0 0 1 ${pt(a1, rad)}`;
  return `<defs>
${rg(p + "sky", "50%", "42%", "88%", [[0, "#a8c81c"], [0.42, "#3f6b12"], [1, "#0a1a08"]])}
${rg(p + "halo", "50%", "50%", "50%", [[0, "#fff6b0", 0.8], [0.6, "#eaff7a", 0.2], [1, "#eaff7a", 0]])}
<radialGradient id="${p}w" gradientUnits="userSpaceOnUse" cx="100" cy="96" r="230">${stops([[0, "#ffffff"], [0.4, "#f1ffd0"], [1, "#9fd06a"]])}</radialGradient>
${lg(p + "hot", 0, 0, 1, 1, [[0, "#ffffff"], [0.5, "#fff3a0"], [1, "#ffc23a"]])}
${lg(p + "gem", 0, 0, 1, 1, [[0, "#fff0a8"], [0.45, "#ffa82e"], [1, "#d9530c"]])}
<filter id="${p}blur" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="9"/></filter>
</defs>
<g id="${p}bg">
<rect width="300" height="400" fill="url(#${p}sky)"/>
<g fill="none" stroke="#f1ffb0" stroke-linecap="round" opacity=".16">${repeat(9, (i) => `<path d="${arc(i * 0.9, i * 0.9 + 0.9 + (i % 3) * 0.5, 128 + i * 17)}" stroke-width="${i % 2 ? 1 : 2.4}"/>`)}</g>
${dust(rnd, repeat, 32, "#f6ffd6")}
</g>
<g id="${p}mid">
<ellipse cx="150" cy="322" rx="112" ry="14" fill="#040a03" opacity=".6"/>
<circle cx="${cx}" cy="${cy}" r="150" fill="url(#${p}halo)"/>
<g fill="none" stroke="#fff" stroke-linecap="round">${repeat(5, (i) => `<path d="${arc(-2.5 + i * 0.1, -1.7 + i * 0.16, R + 9 + i * 5)}" stroke-width="${3 - i * 0.5}" opacity="${0.6 - i * 0.1}"/><path d="${arc(0.7 + i * 0.1, 1.5 + i * 0.16, R + 9 + i * 5)}" stroke-width="${3 - i * 0.5}" opacity="${0.5 - i * 0.09}"/>`)}</g>
<circle cx="${cx + 4}" cy="${cy + 12}" r="${R}" fill="#061204" opacity=".5"/>
${repeat(n, (i) => `<path d="${wedge(i, 9)}" fill="#3d6b12"/>`)}
</g>
<g id="${p}hero">
${repeat(n, (i) => (i === hot ? "" : `<path d="${wedge(i)}" fill="url(#${p}w)" stroke="#fff" stroke-opacity=".7"/>`))}
<path d="${wedge(hot, -2, 6)}" fill="#ffd24a" opacity=".7" filter="url(#${p}blur)"/>
<path d="${wedge(hot, 5, 3)}" fill="#9c5a08"/><path d="${wedge(hot, -4, 3)}" fill="url(#${p}hot)" stroke="#fff" stroke-width="1.4"/>
<g fill="none" stroke-linecap="round" stroke-linejoin="round" stroke-width="2.8">${repeat(n, (i) => { const a = mid(i), rr = (R + r) / 2 + 1; return `<g stroke="${i === hot ? "#5a2c00" : "#1f4a0a"}">${glyph(outer[i], cx + Math.cos(a) * rr, cy + Math.sin(a) * rr - (i === hot ? 4 : 0), 26)}</g>`; })}</g>
<path d="${arc(-2.9, -1.75, R - 2.5)}" fill="none" stroke="#fff" stroke-width="1.6" stroke-linecap="round" opacity=".8"/>
<path d="${hex(36, 9)}" fill="#061204" opacity=".5"/><path d="${hex(36, 5)}" fill="#7a2a04"/><path d="${hex(36)}" fill="url(#${p}gem)" stroke="#fff3c0" stroke-width="1.2"/>
<path d="${hex(24)}" fill="#fff" opacity=".28"/><path d="M${pt(3.665, 36)} L${pt(4.712, 36)} L${pt(4.712, 24)} L${pt(3.665, 24)}Z" fill="#fff" opacity=".4"/>
${word("A", cx, cy + 0.5, 26, 0, 'stroke="#4a1a00" stroke-width="2.9"')}
<g stroke="#fffbe0" stroke-linecap="round" stroke-width="2.2">${repeat(5, (i) => { const a = mid(hot) - 0.36 + i * 0.18; return `<path d="M${pt(a, R + 12, -4)} L${pt(a, R + 20 + (i % 2) * 8, -4)}" opacity="${i % 2 ? 0.6 : 0.95}"/>`; })}</g>
${repeat(10, () => { const a = rnd() * 6.28, d = R + 6 + rnd() * 26; return `<circle cx="${n1(cx + Math.cos(a) * d)}" cy="${n1(cy + Math.sin(a) * d)}" r="${(rnd() * 1.7 + 0.6).toFixed(1)}" fill="#fffbe0" opacity="${(rnd() * 0.6 + 0.3).toFixed(2)}"/>`; })}
</g>`;
};
