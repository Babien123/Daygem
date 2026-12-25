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
/** Halves: the RAIN half and the BOW half, jigsaw-cut, a spark away from snapping into one word under a rainbow. */
export default ({ rnd, repeat }) => {
  const p = "halves-", cy = 176, h = 76, y0 = cy - h / 2, y1 = cy + h / 2;
  const left = (dy) => `M44,${y0 + dy} H150 V${cy - 10 + dy} a14,14 0 1 1 0,20 V${y1 + dy} H44 Q30,${y1 + dy} 30,${y1 - 14 + dy} V${y0 + 14 + dy} Q30,${y0 + dy} 44,${y0 + dy}Z`;
  const right = (dy) => `M164,${y0 + dy} H256 Q270,${y0 + dy} 270,${y0 + 14 + dy} V${y1 - 14 + dy} Q270,${y1 + dy} 256,${y1 + dy} H164 V${cy + 10 + dy} a14,14 0 1 0 0,-20Z`;
  const ghost = (x, y, w, rot, o) => `<g transform="rotate(${rot} ${x} ${y})" opacity="${o}"><rect x="${x - w / 2}" y="${y - 15}" width="${w}" height="34" rx="9" fill="#3a0a1c"/><rect x="${x - w / 2}" y="${y - 19}" width="${w}" height="34" rx="9" fill="url(#${p}ghost)"/><rect x="${x - w / 2 + 12}" y="${y - 5}" width="${w - 24}" height="6" rx="3" fill="#ffd9e0" opacity=".6"/></g>`;
  return `<defs>
${rg(p + "sky", "50%", "42%", "88%", [[0, "#e0486a"], [0.45, "#7a1540"], [1, "#1a0418"]])}
${rg(p + "halo", "50%", "50%", "50%", [[0, "#ffffff", 0.95], [0.25, "#fff0a8", 0.6], [1, "#ffcf4a", 0]])}
${lg(p + "l", 0, 0, 1, 1, [[0, "#e6fbff"], [0.45, "#6fd6ff"], [1, "#1f86d6"]])}
${lg(p + "r", 0, 0, 1, 1, [[0, "#fff6c9"], [0.45, "#ffc93f"], [1, "#f0861a"]])}
${lg(p + "ghost", 0, 0, 1, 1, [[0, "#b04a78"], [1, "#6b1f4e"]])}
<filter id="${p}blur" x="-40%" y="-80%" width="180%" height="260%"><feGaussianBlur stdDeviation="9"/></filter>
</defs>
<g id="${p}bg">
<rect width="300" height="400" fill="url(#${p}sky)"/>
<g fill="none" stroke-width="9" opacity=".2">${["#ff5a5f", "#ffb84d", "#ffe66d", "#58e6a0", "#5ac8ff", "#b08cff"].map((c, i) => `<path d="M${8 + i * 10},420 A${142 - i * 10},${340 - i * 10} 0 0 1 ${292 - i * 10},420" stroke="${c}"/>`).join("")}</g>
${dust(rnd, repeat, 34, "#ffe3ea")}
</g>
<g id="${p}mid">
<ellipse cx="150" cy="312" rx="124" ry="13" fill="#0f020c" opacity=".6"/>
${ghost(84, 76, 96, -5, 0.75)}${ghost(222, 92, 84, 6, 0.6)}${ghost(78, 268, 84, 4, 0.6)}${ghost(216, 262, 100, -4, 0.75)}
<circle cx="160" cy="${cy}" r="74" fill="url(#${p}halo)" opacity=".45"/>
<g stroke="#fff" stroke-linecap="round" opacity=".55">${repeat(4, (i) => `<path d="M${6 + i * 3},${cy - 34 + i * 20} h${20 - (i % 2) * 8}M${294 - i * 3},${cy - 20 + i * 18} h-${22 - (i % 2) * 8}" stroke-width="${2.4 - (i % 2)}"/>`)}</g>
</g>
<g id="${p}hero">
<g transform="rotate(-5 92 ${cy}) translate(-5 0)">
<path d="${left(14)}" fill="#12020f" opacity=".45"/><path d="${left(8)}" fill="#0c4f8f"/><path d="${left(0)}" fill="url(#${p}l)"/>
<path d="M46,${y0 + 1.5} H148" stroke="#fff" stroke-width="1.5" opacity=".75" stroke-linecap="round"/>
${word("RAIN", 91, cy, 27, 26, 'stroke="#07355f" stroke-width="2.7"')}
</g>
<g transform="rotate(6 216 ${cy}) translate(8 3)">
<path d="${right(14)}" fill="#12020f" opacity=".45"/><path d="${right(8)}" fill="#8f4708"/><path d="${right(0)}" fill="url(#${p}r)"/>
<path d="M166,${y0 + 1.5} H256" stroke="#fff" stroke-width="1.5" opacity=".75" stroke-linecap="round"/>
${word("BOW", 222, cy, 27, 27, 'stroke="#5f2c04" stroke-width="2.7"')}
</g>
<g stroke="#fffbe0" stroke-linecap="round" stroke-width="2.4">${repeat(10, (i) => { const a = -1.57 + (i - 4.5) * 0.2 + (i > 4 ? 3.14 - 0.2 : 0), x = 165, y = cy + 2; return `<path d="M${n1(x + Math.cos(a) * 50)},${n1(y + Math.sin(a) * 50)} L${n1(x + Math.cos(a) * (62 + (i % 2) * 10))},${n1(y + Math.sin(a) * (62 + (i % 2) * 10))}" opacity="${i % 2 ? 0.9 : 0.6}"/>`; })}</g>
${repeat(12, () => `<circle cx="${(110 + rnd() * 110).toFixed(0)}" cy="${(cy - 80 + rnd() * 160).toFixed(0)}" r="${(rnd() * 1.8 + 0.6).toFixed(1)}" fill="#fffbe0" opacity="${(rnd() * 0.6 + 0.3).toFixed(2)}"/>`)}
</g>`;
};
