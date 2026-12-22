/** Inlay: jewel-coloured pieces set into a dark silhouette, the last one hovering over its gap, about to drop. */
export default ({ rnd, repeat }) => {
  const S = 42, X = 45, Y = 104;
  const sil = ["0,0", "1,0", "2,0", "3,0", "0,1", "1,1", "2,1", "3,1", "4,1", "1,2", "2,2", "3,2", "4,2", "2,3", "3,3"].map((c) => c.split(",").map(Number));
  const rects = (cells, o, pad = 0, rx = 6) => cells.map(([x, y]) => `<rect x="${X + x * S + o[0] + pad}" y="${Y + y * S + o[1] + pad}" width="${S - pad * 2}" height="${S - pad * 2}" rx="${rx}"/>`).join("");
  const has = (cells, x, y) => cells.some((c) => c[0] === x && c[1] === y);
  const lit = (cells) => cells.map(([x, y]) => `${has(cells, x, y - 1) ? "" : `M${X + x * S + 5},${Y + y * S + 3.5} h${S - 10}`}${has(cells, x - 1, y) ? "" : `M${X + x * S + 3.5},${Y + y * S + 5} v${S - 10}`}`).join("");
  const piece = (cells, k, side, d = 7) => `<g fill="${side}" stroke="${side}" stroke-width="3" stroke-linejoin="round">${rects(cells, [d * 0.5, d])}${rects(cells, [d * 0.25, d * 0.5])}</g>
<g fill="url(#inlay-${k})" stroke="url(#inlay-${k})" stroke-width="3">${rects(cells, [0, 0])}</g>
<path d="${lit(cells)}" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".7"/>`;
  const A = [[0, 0], [1, 0], [0, 1], [1, 1]], B = [[2, 0], [3, 0], [2, 1]], C = [[1, 2], [2, 2], [2, 3]], D = [[3, 1], [4, 1], [3, 2], [4, 2], [3, 3]];
  const grad = (k, c) => `<linearGradient id="inlay-${k}" gradientUnits="userSpaceOnUse" x1="${X}" y1="${Y}" x2="${X + 5 * S}" y2="${Y + 4 * S}"><stop offset="0" stop-color="${c[0]}"/><stop offset="1" stop-color="${c[1]}"/></linearGradient>`;
  return `<defs>
<radialGradient id="inlay-sky" cx="50%" cy="42%" r="85%"><stop offset="0" stop-color="#1f9a6a"/><stop offset=".45" stop-color="#0b4a3a"/><stop offset="1" stop-color="#031410"/></radialGradient>
<radialGradient id="inlay-halo" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#ff9ab0" stop-opacity=".55"/><stop offset=".5" stop-color="#ff6a8a" stop-opacity=".14"/><stop offset="1" stop-color="#ff6a8a" stop-opacity="0"/></radialGradient>
<linearGradient id="inlay-tray" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#2c6a58"/><stop offset="1" stop-color="#0d2c26"/></linearGradient>
${grad("a", ["#b9a8ff", "#5a3fd8"])}${grad("b", ["#7ff0ff", "#1787b0"])}${grad("c", ["#ffdc8a", "#ee741c"])}${grad("d", ["#ffb0a8", "#e82f62"])}
<filter id="inlay-blur" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="8"/></filter>
</defs>
<g id="inlay-bg">
<rect width="300" height="400" fill="url(#inlay-sky)"/>
<g fill="none" stroke="#9af0cc" stroke-width=".8" opacity=".12">${repeat(11, (i) => `<path d="M${-60 + i * 42},0 l-60,400 M0,${i * 42 - 20} l300,-44"/>`)}</g>
${repeat(28, () => `<circle cx="${(rnd() * 300).toFixed(0)}" cy="${(rnd() * 400).toFixed(0)}" r="${(rnd() * 1.2 + 0.3).toFixed(1)}" fill="#dcfff0" opacity="${(rnd() * 0.45 + 0.1).toFixed(2)}"/>`)}
</g>
<g id="inlay-mid" transform="rotate(-8 150 190)">
<rect x="${X - 16}" y="${Y - 16}" width="${5 * S + 32}" height="${4 * S + 32}" rx="22" fill="#010807" opacity=".65" filter="url(#inlay-blur)" transform="translate(8 18)"/>
<rect x="${X - 16}" y="${Y - 6}" width="${5 * S + 32}" height="${4 * S + 32}" rx="22" fill="#06201b"/>
<rect x="${X - 16}" y="${Y - 16}" width="${5 * S + 32}" height="${4 * S + 32}" rx="22" fill="url(#inlay-tray)" stroke="#8fe8c8" stroke-width="1.3"/>
<path d="M${X - 2},${Y - 13} h${5 * S - 8}" stroke="#fff" stroke-width="1.6" stroke-linecap="round" opacity=".45"/>
<g fill="#7dffd0" stroke="#7dffd0" stroke-width="9" opacity=".16">${rects(sil, [0, 0])}</g>
<g fill="#031512" stroke="#031512" stroke-width="3">${rects(sil, [0, 0])}</g>
<g fill="#000" opacity=".45">${rects(sil, [0, 0], 0, 0).replace(/height="42"/g, 'height="7"')}</g>
<g fill="none" stroke="#5fe0b8" stroke-width="1" opacity=".5" stroke-dasharray="3 4">${rects(D, [0, 0], 5, 4)}</g>
</g>
<g id="inlay-hero" transform="rotate(-8 150 190)">
${piece(A, "a", "#33208f")}${piece(B, "b", "#0c5a78")}${piece(C, "c", "#9a4a12")}
<circle cx="${X + 4 * S}" cy="${Y + 2 * S}" r="105" fill="url(#inlay-halo)"/>
<g fill="#010807" stroke="#010807" stroke-width="3" opacity=".5">${rects(D, [8, 6])}</g>
<g transform="translate(22 -44) rotate(13 ${X + 4 * S} ${Y + 2.5 * S})">${piece(D, "d", "#8a1840", 9)}</g>
<g stroke="#ffe0e6" stroke-linecap="round" stroke-width="2.2">${repeat(5, (i) => `<path d="M${X + 3 * S + 14 + i * 20},${Y + S - 14 - (i % 2) * 6} v-${14 + (i % 2) * 12}" opacity="${0.4 + (i % 2) * 0.35}" transform="translate(30 -62)"/>`)}</g>
${repeat(10, () => `<circle cx="${(30 + rnd() * 240).toFixed(0)}" cy="${(40 + rnd() * 250).toFixed(0)}" r="${(rnd() * 1.8 + 0.7).toFixed(1)}" fill="#fff" opacity="${(rnd() * 0.5 + 0.3).toFixed(2)}"/>`)}
</g>`;
};
