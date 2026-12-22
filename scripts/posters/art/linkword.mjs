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
/** Linkword: SUN, MOON and STAR plates wired into one glowing node, feeding a gold answer plate where LIGHT is being typed. */
export default ({ rnd, repeat }) => {
  const p = "linkword-";
  const plates = [["SUN", 66, 96, -9], ["MOON", 150, 70, 0], ["STAR", 234, 96, 9]];
  const node = [150, 178], bx = (i) => 55 + i * 39;
  const wire = (x, y, w, o, c) => `<path d="M${x},${y + 20} C${x},${y + 70} ${node[0]},${node[1] - 50} ${node[0]},${node[1]}" fill="none" stroke="${c}" stroke-width="${w}" opacity="${o}" stroke-linecap="round"/>`;
  return `<defs>
${rg(p + "sky", "50%", "44%", "85%", [[0, "#12a39a"], [0.5, "#0a4a5c"], [1, "#03121f"]])}
${rg(p + "halo", "50%", "50%", "50%", [[0, "#fff6c2", 0.95], [0.3, "#ffd45a", 0.45], [1, "#ffb300", 0]])}
${lg(p + "plate", 0, 0, 1, 1, [[0, "#f4fffb"], [0.5, "#a9eee0"], [1, "#4bb9b0"]])}
${lg(p + "gold", 0, 0, 1, 1, [[0, "#fff1b0"], [0.45, "#ffc23a"], [1, "#d97a12"]])}
${lg(p + "slot", 0, 0, 0, 1, [[0, "#3a1d05"], [1, "#6b3a0a"]])}
<filter id="${p}blur" x="-50%" y="-80%" width="200%" height="260%"><feGaussianBlur stdDeviation="7"/></filter>
</defs>
<g id="${p}bg">
<rect width="300" height="400" fill="url(#${p}sky)"/>
<g fill="none" stroke="#9ff5e6" opacity=".14">${repeat(8, (i) => `<circle cx="150" cy="178" r="${30 + i * 30}" stroke-width="${i % 2 ? 0.6 : 1.1}"${i % 3 ? "" : ' stroke-dasharray="2 6"'}/>`)}</g>
${dust(rnd, repeat, 34, "#dffff8")}
</g>
<g id="${p}mid">
<ellipse cx="150" cy="318" rx="120" ry="14" fill="#01080f" opacity=".6"/>
${plates.map(([, x, y]) => wire(x, y, 9, 0.16, "#ffe07a") + wire(x, y, 4, 0.5, "#ffd45a") + wire(x, y, 1.4, 0.95, "#fffbe0")).join("")}
<circle cx="150" cy="178" r="70" fill="url(#${p}halo)"/>
<path d="M150,178 V226" stroke="#ffe07a" stroke-width="9" opacity=".3"/><path d="M150,178 V226" stroke="#fffbe0" stroke-width="2.4"/>
${repeat(10, (i) => { const a = i * 0.63 + 0.2, r1 = 20, r2 = 30 + (i % 3) * 7; return `<path d="M${n1(150 + Math.cos(a) * r1)},${n1(178 + Math.sin(a) * r1)} L${n1(150 + Math.cos(a) * r2)},${n1(178 + Math.sin(a) * r2)}" stroke="#fff3c0" stroke-width="1.6" stroke-linecap="round" opacity=".7"/>`; })}
</g>
<g id="${p}hero">
${plates.map(([w, x, y, rot]) => `<g transform="rotate(${rot} ${x} ${y})"><rect x="${x - 37}" y="${y - 12}" width="80" height="44" rx="11" fill="#01101a" opacity=".45"/>${tile(x - 40, y - 22, 80, 42, 11, `url(#${p}plate)`, "#0d5f66", 6)}${word(w, x, y - 1, 16, w.length > 3 ? 15.5 : 18, 'stroke="#06363f"')}</g>`).join("")}
<circle cx="150" cy="178" r="13" fill="#fff7cf"/><circle cx="150" cy="178" r="13" fill="none" stroke="#ffb300" stroke-width="3"/><circle cx="146" cy="174" r="3.5" fill="#fff"/>
<rect x="40" y="228" width="220" height="58" rx="16" fill="#ffc23a" opacity=".5" filter="url(#${p}blur)"/>
${tile(40, 222, 220, 56, 15, `url(#${p}gold)`, "#8a4706", 8)}
${repeat(5, (i) => `<rect x="${bx(i)}" y="231" width="34" height="38" rx="7" fill="url(#${p}slot)"/><rect x="${bx(i)}" y="231" width="34" height="38" rx="7" fill="none" stroke="#fff3c0" stroke-opacity="${i === 2 ? 1 : 0.35}" stroke-width="${i === 2 ? 2 : 1}"/>`)}
${word("LI", bx(0) + 36.5, 250, 20, 39, 'stroke="#fff6d0"')}
<rect x="${bx(2) + 8}" y="259" width="18" height="3.5" rx="1.7" fill="#fff"/>
${repeat(8, () => `<circle cx="${(60 + rnd() * 180).toFixed(0)}" cy="${(130 + rnd() * 90).toFixed(0)}" r="${(rnd() * 1.6 + 0.6).toFixed(1)}" fill="#fff6c2" opacity="${(rnd() * 0.6 + 0.3).toFixed(2)}"/>`)}
</g>`;
};
