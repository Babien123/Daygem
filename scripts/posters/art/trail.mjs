/** Trail: the 1 has just been tapped and blazes gold; 2 and 3 are fading to blank tiles as the trail begins. */
export default ({ rnd, repeat }) => {
  const S = 52, G = 8, X0 = 33, Y0 = 44;
  const c = (col, row) => [X0 + col * (S + G), Y0 + row * (S + G)];
  const mid = (col, row) => { const [x, y] = c(col, row); return `${x + S / 2},${y + S / 2}`; };
  const hot = { "1,2": 1, "3,1": 2, "1,0": 3 };
  const blank = (col, row) => { const [x, y] = c(col, row); return `<rect x="${x + 3}" y="${y + 5}" width="${S}" height="${S}" rx="11" fill="#010d08" opacity=".55"/><rect x="${x}" y="${y}" width="${S}" height="${S}" rx="11" fill="url(#trail-rim)"/><rect x="${x + 2}" y="${y + 2}" width="${S - 4}" height="${S - 5}" rx="9" fill="url(#trail-tile)"/><path d="M${x + 7},${y + 14} a7,7 0 0 1 7,-8 h20" fill="none" stroke="#c9ffe6" stroke-width="1.3" stroke-linecap="round" opacity=".45"/>`; };
  const num = (col, row, n, o) => { const [x, y] = c(col, row); return `<circle cx="${x + S / 2}" cy="${y + S / 2}" r="44" fill="url(#trail-halo)" opacity="${o}"/>${blank(col, row)}<rect x="${x + 2}" y="${y + 2}" width="${S - 4}" height="${S - 5}" rx="9" fill="#ffd257" opacity="${(o * 0.28).toFixed(2)}"/><text x="${x + S / 2}" y="${y + 39}" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-weight="900" font-size="36" fill="#ffe9a8" opacity="${o}">${n}</text>`; };
  const cells = []; for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) if (!hot[`${k},${r}`]) cells.push([k, r]);
  const [hx, hy] = c(1, 2);
  return `<defs>
<radialGradient id="trail-sky" cx="42%" cy="46%" r="90%"><stop offset="0" stop-color="#0f9a63"/><stop offset=".45" stop-color="#075038"/><stop offset="1" stop-color="#02140f"/></radialGradient>
<radialGradient id="trail-halo" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#ffe680" stop-opacity=".8"/><stop offset=".5" stop-color="#ffc233" stop-opacity=".25"/><stop offset="1" stop-color="#ffc233" stop-opacity="0"/></radialGradient>
<linearGradient id="trail-rim" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#9df5cf"/><stop offset=".35" stop-color="#1f9e72"/><stop offset="1" stop-color="#04291f"/></linearGradient>
<linearGradient id="trail-tile" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#136e50"/><stop offset="1" stop-color="#05372a"/></linearGradient>
<linearGradient id="trail-gold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fffbe0"/><stop offset=".4" stop-color="#ffd24a"/><stop offset="1" stop-color="#e88a0c"/></linearGradient>
<linearGradient id="trail-goldrim" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".5" stop-color="#ffb81f"/><stop offset="1" stop-color="#8a4300"/></linearGradient>
<filter id="trail-blur" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="9"/></filter>
</defs>
<g id="trail-bg">
<rect width="300" height="400" fill="url(#trail-sky)"/>
<g stroke="#9af0d4" opacity=".09">${repeat(12, (i) => `<path d="M${i * 30 - 20},0 l90,400"/>`)}${repeat(11, (i) => `<path d="M0,${i * 40} l300,-40"/>`)}</g>
${repeat(28, () => `<circle cx="${(rnd() * 300).toFixed(0)}" cy="${(rnd() * 400).toFixed(0)}" r="${(rnd() * 1.3 + 0.3).toFixed(1)}" fill="#e4fff2" opacity="${(rnd() * 0.45 + 0.1).toFixed(2)}"/>`)}
</g>
<g id="trail-mid" transform="rotate(4 150 165)">
<rect x="30" y="50" width="244" height="246" rx="22" fill="#010d08" opacity=".55" filter="url(#trail-blur)"/>
${cells.map(([k, r]) => blank(k, r)).join("")}
${num(1, 0, 3, 0.4)}
${num(3, 1, 2, 0.75)}
</g>
<g id="trail-hero" transform="rotate(4 150 165)">
<path d="M${mid(1, 2)} L${mid(3, 1)} L${mid(1, 0)}" fill="none" stroke="#ffd24a" stroke-width="9" stroke-linecap="round" stroke-linejoin="round" opacity=".16"/>
<path d="M${mid(1, 2)} L${mid(3, 1)} L${mid(1, 0)}" fill="none" stroke="#fff3c4" stroke-width="2.4" stroke-dasharray="1 8" stroke-linecap="round" stroke-linejoin="round" opacity=".9"/>
<g fill="none" stroke="#ffe680">${repeat(3, (i) => `<rect x="${hx - 12 - i * 9}" y="${hy - 12 - i * 9}" width="${S + 24 + i * 18}" height="${S + 24 + i * 18}" rx="${20 + i * 7}" stroke-width="${2 - i * 0.5}" opacity="${(0.55 - i * 0.16).toFixed(2)}"/>`)}</g>
<rect x="${hx - 8}" y="${hy - 8}" width="${S + 16}" height="${S + 16}" rx="16" fill="#ffc233" opacity=".7" filter="url(#trail-blur)"/>
<rect x="${hx - 2}" y="${hy + 4}" width="${S + 12}" height="${S + 10}" rx="14" fill="#010d08" opacity=".5"/>
<rect x="${hx - 7}" y="${hy - 9}" width="${S + 14}" height="${S + 14}" rx="14" fill="url(#trail-goldrim)"/>
<rect x="${hx - 4}" y="${hy - 6}" width="${S + 8}" height="${S + 6}" rx="11" fill="url(#trail-gold)"/>
<path d="M${hx + 2},${hy + 8} a9,9 0 0 1 9,-10 h28" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".9"/>
<text x="${hx + S / 2}" y="${hy + 42}" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-weight="900" font-size="50" fill="#3d1d00">1</text>
<g stroke="#fff7d1" stroke-linecap="round" stroke-width="2.4">${repeat(10, (i) => { const a = (i * 36 + 12) * Math.PI / 180, cx = hx + S / 2, cy = hy + S / 2; return `<path d="M${(cx + Math.cos(a) * 52).toFixed(1)},${(cy + Math.sin(a) * 52).toFixed(1)} L${(cx + Math.cos(a) * (60 + (i % 2) * 8)).toFixed(1)},${(cy + Math.sin(a) * (60 + (i % 2) * 8)).toFixed(1)}" opacity="${i % 2 ? 0.9 : 0.5}"/>`; })}</g>
</g>`;
};
