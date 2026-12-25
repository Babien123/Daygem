/** Pixels: a heart being painted square by square from its number clues, the last pixels flying into place. */
export default ({ rnd, repeat }) => {
  const pic = [".##.##.", "#######", "#######", ".#####.", "..###..", "...#..."];
  const S = 32, X0 = 56, Y0 = 62;
  const missing = new Set(["4,4", "3,5"]);
  const px = (x, y) => `<use href="#pixels-px" x="${x}" y="${y}"/>`;
  const seven = (x, y) => `<path d="M${x - 4},${y - 6} h8 l-5,12" fill="none" stroke="#d6f6ff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>`;
  const clue = [null, "7", "7", null, null, "1"];
  let k = 0;
  return `<defs>
<radialGradient id="pixels-sky" cx="50%" cy="40%" r="95%"><stop offset="0" stop-color="#1a8aa0"/><stop offset=".45" stop-color="#0a4460"/><stop offset="1" stop-color="#030f1c"/></radialGradient>
<linearGradient id="pixels-pink" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffc0d8"/><stop offset=".4" stop-color="#ff5a94"/><stop offset="1" stop-color="#e0245e"/></linearGradient>
<linearGradient id="pixels-board" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#123f58"/><stop offset="1" stop-color="#051624"/></linearGradient>
<radialGradient id="pixels-halo" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#ffd0e0" stop-opacity=".85"/><stop offset=".45" stop-color="#ff5a94" stop-opacity=".3"/><stop offset="1" stop-color="#ff5a94" stop-opacity="0"/></radialGradient>
<linearGradient id="pixels-trail" x1="1" y1="0" x2="0" y2="0"><stop offset="0" stop-color="#ff8ab4" stop-opacity="0"/><stop offset="1" stop-color="#ffd0e0" stop-opacity=".8"/></linearGradient>
<filter id="pixels-blur" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="12"/></filter>
<g id="pixels-px"><rect x="1.5" y="5" width="${S - 3}" height="${S - 3}" rx="6" fill="#7a0c3a"/><rect x="1.5" y="1" width="${S - 3}" height="${S - 3}" rx="6" fill="url(#pixels-pink)"/><rect x="2.6" y="2.1" width="${S - 5.2}" height="${S - 5.2}" rx="5" fill="none" stroke="#fff" stroke-opacity=".75" stroke-width="1.2"/><rect x="6" y="5" width="11" height="4" rx="2" fill="#fff" opacity=".7"/></g>
</defs>
<g id="pixels-bg">
<rect width="300" height="400" fill="url(#pixels-sky)"/>
<g fill="#bff3ff">${repeat(40, () => { const s = 4 + Math.floor(rnd() * 3) * 4; return `<rect x="${(Math.floor(rnd() * 30) * 10).toFixed(0)}" y="${(Math.floor(rnd() * 40) * 10).toFixed(0)}" width="${s}" height="${s}" opacity="${(rnd() * 0.1 + 0.03).toFixed(2)}"/>`; })}</g>
<g stroke="#bff3ff" stroke-width="1" opacity=".06">${repeat(15, (i) => `<path d="M${i * 20},0 V400 M0,${i * 28} H300"/>`)}</g>
</g>
<g id="pixels-mid" transform="rotate(-6 150 170)">
<rect x="${X0 - 34}" y="${Y0 + 4}" width="${7 * S + 50}" height="${6 * S + 24}" rx="22" fill="#010810" opacity=".7" filter="url(#pixels-blur)"/>
<ellipse cx="${X0 + 3.5 * S}" cy="${Y0 + 2.6 * S}" rx="130" ry="112" fill="#ff5a94" opacity=".3" filter="url(#pixels-blur)"/>
<rect x="${X0 - 38}" y="${Y0 - 4}" width="${7 * S + 48}" height="${6 * S + 20}" rx="20" fill="#020a12"/>
<rect x="${X0 - 38}" y="${Y0 - 10}" width="${7 * S + 48}" height="${6 * S + 20}" rx="20" fill="url(#pixels-board)" stroke="#5ab0c8" stroke-width="1.4"/>
<path d="M${X0 - 37},${Y0 + 14} v-5 a19,19 0 0 1 19,-19 h${7 * S - 20}" fill="none" stroke="#d6f6ff" stroke-width="1.6" stroke-linecap="round" opacity=".7"/>
${repeat(6, (r) => `<rect x="${X0 - 30}" y="${Y0 + r * S + 4}" width="24" height="${S - 8}" rx="7" fill="#0a2c40" stroke="#5ab0c8" stroke-opacity=".5"/>` + (clue[r] === "7" ? seven(X0 - 18, Y0 + r * S + S / 2) : clue[r] === "1" ? `<path d="M${X0 - 20},${Y0 + r * S + S / 2 - 3} l3,-3 v12" fill="none" stroke="#d6f6ff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>` : `<g fill="#d6f6ff">${repeat(r === 0 ? 2 : r === 3 ? 5 : 3, (i, n = r === 0 ? 2 : r === 3 ? 5 : 3) => `<circle cx="${(X0 - 18 + (i - (n - 1) / 2) * 4).toFixed(1)}" cy="${Y0 + r * S + S / 2}" r="1.4"/>`)}</g>`))}
<rect x="${X0}" y="${Y0}" width="${7 * S}" height="${6 * S}" rx="6" fill="#06202e"/><g stroke="#5ab0c8" stroke-opacity=".3" stroke-width="1.2">${repeat(8, (i) => `<path d="M${X0 + i * S},${Y0} v${6 * S}${i < 7 ? ` M${X0},${Y0 + i * S} h${7 * S}` : ""}"/>`)}</g>
${[...missing].map((m) => { const [c, r] = m.split(",").map(Number); return `<rect x="${X0 + c * S + 3.5}" y="${Y0 + r * S + 3.5}" width="${S - 7}" height="${S - 7}" rx="5" fill="none" stroke="#ff8ab4" stroke-width="1.4" stroke-dasharray="4 3"/>`; }).join("")}
</g>
<g id="pixels-hero" transform="rotate(-6 150 170)">
${pic.map((row, r) => [...row].map((ch, c) => (ch === "#" && !missing.has(c + "," + r) ? px(X0 + c * S, Y0 + r * S, k++) : "")).join("")).join("")}
${[[X0 + 4 * S + 30, Y0 + 4 * S + 12, 14], [X0 + 6 * S + 6, Y0 + 3 * S + 10, 28]].map(([x, y, a], i) => `<path d="M${x + 6},${y + 3} L${x + S - 3},${y + S - 8} L${x + 92},${y - 6 - i * 10} L${x + 84},${y - 26 - i * 10}Z" fill="url(#pixels-trail)" opacity=".7"/><circle cx="${x + S / 2}" cy="${y + S / 2}" r="38" fill="url(#pixels-halo)"/><g transform="rotate(${a} ${x + S / 2} ${y + S / 2})">${px(x, y)}</g>`).join("")}
<g fill="#fff">${repeat(9, () => { const x = 200 + rnd() * 80, y = 150 + rnd() * 110, s = 2 + rnd() * 3; return `<rect x="${x.toFixed(0)}" y="${y.toFixed(0)}" width="${s.toFixed(1)}" height="${s.toFixed(1)}" opacity="${(rnd() * 0.6 + 0.35).toFixed(2)}"/>`; })}</g>
<path d="M${X0 + S + 4},${Y0 + 3} h${S * 2 - 10} M${X0 + 4},${Y0 + S + 3} h${S - 8}" stroke="#fff" stroke-width="1.6" stroke-linecap="round" opacity=".7"/>
</g>`;
};
