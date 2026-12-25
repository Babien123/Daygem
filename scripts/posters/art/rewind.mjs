/** Rewind: a gem token that hopped across the board, with ghost copies and arrows showing the way back home. */
export default ({ rnd, repeat }) => {
  const S = 44, G = 6, X0 = 28, Y0 = 34;
  const m = (k, r) => [X0 + k * (S + G) + S / 2, Y0 + r * (S + G) + S / 2];
  const route = [[0, 4], [1, 4], [1, 3], [2, 3], [2, 2], [3, 2], [4, 2]];
  const pts = route.map(([k, r]) => m(k, r));
  const on = new Set(route.map(([k, r]) => `${k},${r}`));
  const gem = (x, y, s, o) => `<g transform="translate(${x} ${y}) scale(${s})" opacity="${o}"><path d="M0,-30 L22,-10 L0,28 L-22,-10Z" fill="url(#rewind-gem)" stroke="#fff" stroke-opacity=".85" stroke-width="1.6" stroke-linejoin="round"/><path d="M0,-30 L8,-10 L0,28 L-8,-10Z" fill="#fff" opacity=".28"/><path d="M-22,-10 H22" stroke="#fff" stroke-width="1.2" opacity=".7"/><path d="M-14,-13 L-2,-25" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/></g>`;
  const cells = []; for (let r = 0; r < 5; r++) for (let k = 0; k < 5; k++) cells.push([k, r]);
  const [gx, gy] = pts[pts.length - 1], [hx, hy] = pts[0];
  return `<defs>
<radialGradient id="rewind-sky" cx="62%" cy="30%" r="95%"><stop offset="0" stop-color="#b02a4a"/><stop offset=".45" stop-color="#55102e"/><stop offset="1" stop-color="#14030e"/></radialGradient>
<radialGradient id="rewind-halo" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#9dfcff" stop-opacity=".85"/><stop offset=".5" stop-color="#38d6ff" stop-opacity=".25"/><stop offset="1" stop-color="#38d6ff" stop-opacity="0"/></radialGradient>
<linearGradient id="rewind-gem" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#eaffff"/><stop offset=".4" stop-color="#4fe3ff"/><stop offset="1" stop-color="#1668d6"/></linearGradient>
<linearGradient id="rewind-tile" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#5c1c3a"/><stop offset="1" stop-color="#2a0a1e"/></linearGradient>
<linearGradient id="rewind-lit" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#a23a62"/><stop offset="1" stop-color="#5a1638"/></linearGradient>
<linearGradient id="rewind-rim" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffb9c9"/><stop offset=".4" stop-color="#8a2a50"/><stop offset="1" stop-color="#22061a"/></linearGradient>
<filter id="rewind-blur" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="8"/></filter>
</defs>
<g id="rewind-bg">
<rect width="300" height="400" fill="url(#rewind-sky)"/>
<g fill="#ff9db5" opacity=".1"><path d="M150,330 L60,372 L150,414Z M250,330 L160,372 L250,414Z"/></g>
<g stroke="#ffb9c9" stroke-linecap="round" opacity=".15">${repeat(16, (i) => `<path d="M${(rnd() * 200 + 60).toFixed(0)},${14 + i * 25} h${(40 + rnd() * 120).toFixed(0)}" stroke-width="${(rnd() * 1.6 + 0.5).toFixed(1)}"/>`)}</g>
${repeat(24, () => `<circle cx="${(rnd() * 300).toFixed(0)}" cy="${(rnd() * 400).toFixed(0)}" r="${(rnd() * 1.3 + 0.3).toFixed(1)}" fill="#ffe3ea" opacity="${(rnd() * 0.45 + 0.1).toFixed(2)}"/>`)}
</g>
<g id="rewind-mid" transform="rotate(-3 150 160)">
<rect x="26" y="40" width="250" height="250" rx="20" fill="#0a0107" opacity=".6" filter="url(#rewind-blur)"/>
${cells.map(([k, r]) => { const x = X0 + k * (S + G), y = Y0 + r * (S + G), lit = on.has(`${k},${r}`); return `<rect x="${x}" y="${y}" width="${S}" height="${S}" rx="9" fill="url(#rewind-rim)"/><rect x="${x + 1.5}" y="${y + 1.5}" width="${S - 3}" height="${S - 4}" rx="7.5" fill="url(#rewind-${lit ? "lit" : "tile"})"/>`; }).join("")}
<circle cx="${hx}" cy="${hy}" r="15" fill="none" stroke="#9dfcff" stroke-width="2.4" stroke-dasharray="5 4"/>
<circle cx="${hx}" cy="${hy}" r="5" fill="#9dfcff" opacity=".8"/>
</g>
<g id="rewind-hero" transform="rotate(-3 150 160)">
<path d="M${pts.map((p) => p.join(",")).join(" L")}" fill="none" stroke="#38d6ff" stroke-width="12" stroke-linecap="round" stroke-linejoin="round" opacity=".2"/>
<path d="M${pts.map((p) => p.join(",")).join(" L")}" fill="none" stroke="#d6fbff" stroke-width="2.6" stroke-dasharray="1 8" stroke-linecap="round" stroke-linejoin="round"/>
<g fill="#eaffff">${repeat(pts.length - 1, (i) => { const [a, b] = pts[i], [c, d] = pts[i + 1], x = (a + c) / 2, y = (b + d) / 2, ang = Math.atan2(b - d, a - c) * 180 / Math.PI; return `<path d="M7,0 L-5,-7 L-5,7Z" transform="translate(${x} ${y}) rotate(${ang.toFixed(0)})" opacity="${(0.45 + i * 0.07).toFixed(2)}"/>`; })}</g>
${gem(pts[3][0], pts[3][1] - 4, 0.6, 0.25)}${gem(pts[4][0], pts[4][1] - 6, 0.75, 0.35)}${gem(pts[5][0], pts[5][1] - 8, 0.95, 0.5)}
<circle cx="${gx}" cy="${gy - 14}" r="80" fill="url(#rewind-halo)"/>
<ellipse cx="${gx + 3}" cy="${gy + 14}" rx="19" ry="6" fill="#0a0107" opacity=".7"/>
${gem(gx - 4, gy - 26, 1.7, 1)}
<g stroke="#eaffff" stroke-linecap="round" stroke-width="2.4"><path d="M${gx + 32},${gy - 50} l9,-7 M${gx + 12},${gy - 70} l3,-11 M${gx - 26},${gy - 60} l-8,-8" opacity=".85"/></g>
<g transform="translate(84 84)"><circle r="40" fill="#1a0512" opacity=".75"/><circle r="40" fill="none" stroke="#ffb9c9" stroke-width="2" opacity=".7"/><path d="M-2,-17 L-26,0 L-2,17Z M22,-17 L-2,0 L22,17Z" fill="#ffe3ea"/><path d="M-22,-39 A45,45 0 0 0 -44,-8" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".7"/></g>
</g>`;
};
