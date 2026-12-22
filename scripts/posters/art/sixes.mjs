/** Sixes: close on one 2x3 box of a mini sudoku, the last tile, a 6, dropping in to finish it. */
export default ({ rnd, repeat }) => {
  const D = { 1: "M-4,-8 L2,-13 V13", 2: "M-7,-7 q0,-6 7,-6 q7,0 7,6.5 q0,5 -14,19.5 h15", 3: "M-7,-13 h13 l-7,10 q8,0 8,8 q0,8 -8,8 q-5,0 -7,-4", 4: "M4,13 V-13 L-8,5 H9", 5: "M7,-13 h-11 l-2,11 q3,-2 6,-2 q8,0 8,8.5 q0,8.500 -8,8.5 q-5,0 -7,-4", 6: "M6,-12 q-2,-1 -4,-1 q-9,0 -9,14 q0,12 7.5,12 q7,0 7,-7.5 q0,-7 -7,-7 q-5,0 -7,5" };
  const T = 70, S = 64, X0 = 45, Y0 = 112;
  const num = (n, x, y, col, sc, op = 1) => `<use href="#sixes-n${n}" transform="translate(${x} ${y}) scale(${sc})" stroke="${col}" opacity="${op}"/>`;
  const dim = { "0,-1": 6, "2,-1": 2, "-1,0": 2, "3,0": 6, "3,1": 5, "0,2": 3, "2,2": 1, "3,-2": 4, "-1,2": 6 };
  const box = [[1, 5, 3], [4, 2, 0]];
  const hx = X0 + 2 * T + S / 2 + 4, hy = Y0 + T + S / 2 - 12;
  return `<defs>
<radialGradient id="sixes-sky" cx="46%" cy="40%" r="95%"><stop offset="0" stop-color="#6cc234"/><stop offset=".45" stop-color="#1f6a2a"/><stop offset="1" stop-color="#051a10"/></radialGradient>
<linearGradient id="sixes-dim" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#2f7a36"/><stop offset="1" stop-color="#0f3a22"/></linearGradient>
<linearGradient id="sixes-tile" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".6" stop-color="#f1f7d6"/><stop offset="1" stop-color="#c9dc9a"/></linearGradient>
<linearGradient id="sixes-gold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fffbd6"/><stop offset=".45" stop-color="#ffd83f"/><stop offset="1" stop-color="#ff9a1c"/></linearGradient>
<radialGradient id="sixes-halo" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#fff9b0" stop-opacity=".95"/><stop offset=".45" stop-color="#ffd83f" stop-opacity=".35"/><stop offset="1" stop-color="#ffd83f" stop-opacity="0"/></radialGradient>
<filter id="sixes-blur" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="10"/></filter>
<g id="sixes-d"><rect y="4" width="${S}" height="${S}" rx="13" fill="#062414"/><rect width="${S}" height="${S}" rx="13" fill="url(#sixes-dim)" stroke="#b9f08a" stroke-opacity=".28" stroke-width="1.2"/></g>
${Object.keys(D).map((n) => `<path id="sixes-n${n}" d="${D[n]}"/>`).join("")}
</defs>
<g id="sixes-bg">
<rect width="300" height="400" fill="url(#sixes-sky)"/>
${repeat(30, () => `<circle cx="${(rnd() * 300).toFixed(0)}" cy="${(rnd() * 400).toFixed(0)}" r="${(rnd() * 1.3 + 0.3).toFixed(1)}" fill="#f1ffd0" opacity="${(rnd() * 0.45 + 0.08).toFixed(2)}"/>`)}
<g transform="rotate(-8 150 180)" fill="none" stroke-width="5.4" stroke-linecap="round" stroke-linejoin="round">
${repeat(42, (k) => { const c = (k % 6) - 2, r = ((k / 6) | 0) - 2; if (c >= 0 && c < 3 && r >= 0 && r < 2) return ""; const x = X0 + c * T + (c > 2 ? 8 : c < 0 ? -8 : 0), y = Y0 + r * T + (r > 1 ? 8 : r < 0 ? -8 : 0); const d = dim[c + "," + r]; return `<use href="#sixes-d" x="${x}" y="${y}"/>` + (d ? num(d, x + S / 2, y + S / 2, "#c9f0a0", 1.35, 0.5) : ""); })}
</g>
</g>
<g id="sixes-mid" transform="rotate(-8 150 180)">
<rect x="${X0 - 6}" y="${Y0 + 6}" width="${3 * T + 8}" height="${2 * T + 10}" rx="22" fill="#02100a" opacity=".7" filter="url(#sixes-blur)"/>
<rect x="${X0 - 12}" y="${Y0 - 12}" width="${3 * T + 18}" height="${2 * T + 18}" rx="24" fill="#f1ff9a" opacity=".35" filter="url(#sixes-blur)"/>
<rect x="${X0 - 9}" y="${Y0 - 3}" width="${3 * T + 12}" height="${2 * T + 12}" rx="20" fill="#041c10"/>
<rect x="${X0 - 9}" y="${Y0 - 9}" width="${3 * T + 12}" height="${2 * T + 12}" rx="20" fill="#0c3a20" stroke="#eaffb0" stroke-width="2"/>
<rect x="${X0 + 2 * T + 3}" y="${Y0 + T + 3}" width="${S - 6}" height="${S - 6}" rx="11" fill="#041c10" stroke="#ffd83f" stroke-width="1.6" stroke-dasharray="6 5"/>
</g>
<g id="sixes-hero" transform="rotate(-8 150 180)" fill="none" stroke-width="5.4" stroke-linecap="round" stroke-linejoin="round">
${box.map((row, r) => row.map((n, c) => { if (!n) return ""; const x = X0 + c * T, y = Y0 + r * T; return `<rect x="${x}" y="${y + 5}" width="${S}" height="${S}" rx="13" fill="#7a9c4a"/><rect x="${x}" y="${y}" width="${S}" height="${S}" rx="13" fill="url(#sixes-tile)"/><rect x="${x + 1.2}" y="${y + 1.2}" width="${S - 2.4}" height="${S - 2.4}" rx="12" fill="none" stroke="#fff" stroke-width="1.4"/>${num(n, x + S / 2, y + S / 2, "#12421c", 1.55)}`; }).join("")).join("")}
<circle cx="${hx}" cy="${hy}" r="88" fill="url(#sixes-halo)"/>
<g stroke="#fff6c0" stroke-linecap="round" opacity=".75">${repeat(4, (i) => `<path d="M${hx - 24 + i * 16},${hy - 46 - (i % 2) * 8} v-${22 + (i % 2) * 12}" stroke-width="${i % 2 ? 1.4 : 2.4}"/>`)}</g>
<g transform="rotate(9 ${hx} ${hy})">
<rect x="${hx - S / 2 + 4}" y="${hy - S / 2 + 18}" width="${S}" height="${S}" rx="13" fill="#041c10" opacity=".5"/>
<rect x="${hx - S / 2 - 2}" y="${hy - S / 2 + 4}" width="${S + 4}" height="${S + 4}" rx="14" fill="#b85a0c"/>
<rect x="${hx - S / 2 - 2}" y="${hy - S / 2 - 3}" width="${S + 4}" height="${S + 4}" rx="14" fill="url(#sixes-gold)"/>
<rect x="${hx - S / 2 - 0.6}" y="${hy - S / 2 - 1.6}" width="${S + 1.2}" height="${S + 1.2}" rx="12.800" fill="none" stroke="#fff" stroke-width="1.8"/>
<path d="M${hx - S / 2 - 2},${hy - 12} v-10 a14,14 0 0 1 14,-14 h${S - 24} a14,14 0 0 1 14,14 v2 Q${hx},${hy - 24} ${hx - S / 2 - 2},${hy - 4}Z" fill="#fff" opacity=".3"/>
${num(6, hx, hy - 1, "#5a2406", 1.75)}</g>
${repeat(14, () => `<circle cx="${(120 + rnd() * 160).toFixed(0)}" cy="${(90 + rnd() * 180).toFixed(0)}" r="${(rnd() * 1.8 + 0.6).toFixed(1)}" fill="#fffbd0" opacity="${(rnd() * 0.6 + 0.35).toFixed(2)}"/>`)}
</g>`;
};
