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
/** Weave: two glowing threads braided through eight letter beads; SALT rides the orange thread, MOON the blue one. */
export default ({ rnd, repeat }) => {
  const p = "weave-", s = "SMAOOLNT", up = [1, 0, 1, 0, 0, 1, 0, 1], S = 33, x = (i) => (i - 3.5) * S, A = 27, B = 9;
  const thread = (top) => { const ys = [...up.map((u) => (top ? (u ? -A : B) : u ? -B : A))]; let d = `M${x(-2)},${top ? -B : B} C${x(-1.5)},${top ? -B : B} ${x(-0.5)},${ys[0]} ${x(0)},${ys[0]}`; for (let i = 1; i < 8; i++) d += ` C${n1(x(i - 1) + S / 2)},${ys[i - 1]} ${n1(x(i) - S / 2)},${ys[i]} ${x(i)},${ys[i]}`; return d + ` C${x(7.5)},${ys[7]} ${x(8.5)},${top ? B : -B} ${x(9)},${top ? B : -B}`; };
  const rope = (top, c1, c2, c3) => `<path d="${thread(top)}" fill="none" stroke="${c3}" stroke-width="10" transform="translate(1.5 4)" opacity=".8"/><path d="${thread(top)}" fill="none" stroke="${c2}" stroke-width="9"/><path d="${thread(top)}" fill="none" stroke="${c1}" stroke-width="2.4" transform="translate(-0.5 -2.6)" opacity=".85"/><path d="${thread(top)}" fill="none" stroke="#000" stroke-opacity=".25" stroke-width="9" stroke-dasharray="1.5 5"/>`;
  const tf = 'transform="translate(150 176) rotate(-27)"';
  return `<defs>
${rg(p + "sky", "50%", "42%", "88%", [[0, "#6a2a8f"], [0.45, "#2c1150"], [1, "#0b0418"]])}
${rg(p + "halo", "50%", "50%", "50%", [[0, "#ffd9a0", 0.55], [0.5, "#ff7ad0", 0.18], [1, "#ff7ad0", 0]])}
${rg(p + "o", "35%", "28%", "85%", [[0, "#fff6d6"], [0.45, "#ffb347"], [1, "#d9580c"]])}
${rg(p + "c", "35%", "28%", "85%", [[0, "#ecffff"], [0.45, "#5fd6ff"], [1, "#1470c9"]])}
<filter id="${p}blur" x="-30%" y="-150%" width="160%" height="400%"><feGaussianBlur stdDeviation="9"/></filter>
</defs>
<g id="${p}bg">
<rect width="300" height="400" fill="url(#${p}sky)"/>
<g stroke="#e3b9ff" opacity=".09">${repeat(15, (i) => `<path d="M${-120 + i * 30},400 L${80 + i * 30},0" stroke-width="${i % 3 ? 0.6 : 1.3}"/><path d="M${-60 + i * 30},0 L${140 + i * 30},400" stroke-width="${i % 3 ? 0.5 : 1}"/>`)}</g>
${dust(rnd, repeat, 34, "#f3e3ff")}
</g>
<g id="${p}mid">
<ellipse cx="150" cy="314" rx="124" ry="13" fill="#05020c" opacity=".6"/>
<ellipse cx="150" cy="176" rx="170" ry="110" fill="url(#${p}halo)"/>
<g ${tf}>
<path d="${thread(true)}" fill="none" stroke="#ff9a2e" stroke-width="26" opacity=".4" filter="url(#${p}blur)"/>
<g stroke-linecap="round">${rope(false, "#dffaff", "#2f9be8", "#0a2f66")}${rope(true, "#fff3d0", "#ff9a2e", "#6b2404")}</g>
</g>
</g>
<g id="${p}hero" ${tf}>
${repeat(8, (i) => { const u = up[i], cy = u ? -A - 2 : A + 2, k = u ? "o" : "c"; return `<circle cx="${n1(x(i) + 2)}" cy="${cy + 6}" r="16" fill="#05020c" opacity=".5"/><circle cx="${n1(x(i))}" cy="${cy + 3}" r="16" fill="${u ? "#7a2a04" : "#0a3a80"}"/><circle cx="${n1(x(i))}" cy="${cy}" r="16" fill="url(#${p}${k})"/><circle cx="${n1(x(i))}" cy="${cy}" r="12.5" fill="none" stroke="#fff" stroke-opacity=".45"/><path d="M${n1(x(i) - 10)},${cy - 9} a14,14 0 0 1 12,-5.600" fill="none" stroke="#fff" stroke-width="1.6" stroke-linecap="round" opacity=".85"/><g transform="rotate(27 ${n1(x(i))} ${cy})">${word(s[i], x(i), cy + 0.5, 15, 0, `stroke="${u ? "#4a1a00" : "#052a55"}" stroke-width="2.8"`)}</g>`; })}
<g stroke-linecap="round" stroke-width="2">${repeat(8, (i) => { const u = up[i], d = u ? -1 : 1, y = d * (A + 24); return `<path d="M${n1(x(i) - 4)},${y} v${d * 9}M${n1(x(i) + 4)},${y + d * 3} v${d * 13}" stroke="${u ? "#ffe0a8" : "#bfeaff"}" opacity=".7"/>`; })}</g>
</g>`;
};
