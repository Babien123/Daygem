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
/** Quartets: a board of sixteen word tiles; one group already fused to gold, four animals lifting to snap together. */
export default ({ rnd, repeat }) => {
  const p = "quartets-", W = 52, H = 38, G = 6, X0 = 150 - (4 * W + 3 * G) / 2, Y0 = 92;
  const tx = (c) => X0 + c * (W + G), ty = (r) => Y0 + r * (H + G + 4);
  const animals = ["LION", "BEAR", "WOLF", "DEER"];
  const dull = (c, r) => `${tile(tx(c), ty(r), W, H, 8, `url(#${p}dull)`, "#150a3a", 5)}<rect x="${n1(tx(c) + 9)}" y="${n1(ty(r) + 16)}" width="${(18 + rnd() * 16).toFixed(0)}" height="5" rx="2.5" fill="#cbbcff" opacity=".42"/>`;
  return `<defs>
${rg(p + "sky", "50%", "40%", "85%", [[0, "#6d35e0"], [0.5, "#2a1173"], [1, "#090420"]])}
${rg(p + "halo", "50%", "50%", "50%", [[0, "#63f5ff", 0.7], [0.5, "#35c8ff", 0.2], [1, "#35c8ff", 0]])}
${lg(p + "dull", 0, 0, 1, 1, [[0, "#5a43b8"], [1, "#2c1c78"]])}
${lg(p + "gold", 0, 0, 1, 1, [[0, "#fff3b8"], [0.45, "#ffc93f"], [1, "#e88a1a"]])}
${lg(p + "cyan", 0, 0, 1, 1, [[0, "#e6ffff"], [0.4, "#6ff0ff"], [1, "#19a6e0"]])}
${lg(p + "pink", 0, 0, 1, 1, [[0, "#ffb3e6"], [1, "#d43aa0"]])}
<filter id="${p}blur" x="-40%" y="-80%" width="180%" height="260%"><feGaussianBlur stdDeviation="8"/></filter>
</defs>
<g id="${p}bg">
<rect width="300" height="400" fill="url(#${p}sky)"/>
<g fill="none" stroke="#c9b3ff" opacity=".13">${repeat(7, (i) => `<ellipse cx="150" cy="190" rx="${60 + i * 34}" ry="${42 + i * 26}" stroke-width="${i % 2 ? 0.6 : 1.1}"/>`)}</g>
${dust(rnd, repeat, 34, "#e9deff")}
</g>
<g id="${p}mid" transform="rotate(-5 150 190)">
<ellipse cx="150" cy="322" rx="126" ry="15" fill="#04010f" opacity=".6"/>
<rect x="${X0 - 12}" y="${Y0 - 12}" width="${4 * W + 3 * G + 24}" height="${4 * H + 3 * G + 44}" rx="18" fill="#0d0530" opacity=".7"/>
<rect x="${X0 - 12}" y="${Y0 - 12}" width="${4 * W + 3 * G + 24}" height="${4 * H + 3 * G + 44}" rx="18" fill="none" stroke="#a98bff" stroke-opacity=".45"/>
<ellipse cx="150" cy="${ty(1) + 16}" rx="150" ry="52" fill="url(#${p}halo)"/>
${repeat(8, (i) => dull(i % 4, 2 + (i >> 2)))}
${tile(tx(2), ty(3) - 3, W, H, 8, `url(#${p}pink)`, "#6d1058", 7)}<rect x="${tx(2) + 9}" y="${ty(3) + 13}" width="30" height="5" rx="2.5" fill="#fff" opacity=".8"/>
</g>
<g id="${p}hero" transform="rotate(-5 150 190)">
<rect x="${X0}" y="${Y0 + 4}" width="${4 * W + 3 * G}" height="${H}" rx="10" fill="#ffb52e" opacity=".55" filter="url(#${p}blur)"/>
${tile(X0, Y0, 4 * W + 3 * G, H, 10, `url(#${p}gold)`, "#8f4a08", 6)}
<g fill="#6b3600">${repeat(4, (i) => `<rect x="${n1(tx(i) + 10)}" y="${Y0 + 16}" width="${W - 20}" height="5" rx="2.5" opacity="${i % 2 ? 0.5 : 0.7}"/>`)}</g>
<path d="M${X0 + 8},${Y0 + H - 6} l${4 * W + 3 * G - 16},0" stroke="#fff" stroke-width="1" opacity=".35"/>
<rect x="${X0 - 6}" y="${ty(1) - 6}" width="${4 * W + 3 * G + 12}" height="${H + 10}" rx="12" fill="#39d8ff" opacity=".5" filter="url(#${p}blur)"/>
${repeat(4, (i) => { const dx = (1.5 - i) * 2.2, y = ty(1) - 9 - (i % 2) * 3; return `<rect x="${n1(tx(i) + dx + 3)}" y="${n1(ty(1) + 12)}" width="${W - 6}" height="${H - 4}" rx="8" fill="#050218" opacity=".5"/>${tile(tx(i) + dx, y, W, H, 8, `url(#${p}cyan)`, "#0b5d94", 7)}${word(animals[i], tx(i) + dx + W / 2, y + H / 2 + 0.5, 12.5, 10.6, 'stroke="#083457"')}`; })}
${repeat(9, () => `<circle cx="${(40 + rnd() * 220).toFixed(0)}" cy="${(ty(1) - 30 + rnd() * 95).toFixed(0)}" r="${(rnd() * 1.6 + 0.6).toFixed(1)}" fill="#eaffff" opacity="${(rnd() * 0.6 + 0.3).toFixed(2)}"/>`)}
</g>`;
};
