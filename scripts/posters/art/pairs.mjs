/** Pairs: a table of face-down cards, two matching stars turned up and blazing, a third card caught mid-flip. */
export default ({ rnd, repeat }) => {
  const W = 66, H = 76, GX = 12, GY = 10, X0 = 39, Y0 = 36;
  const pos = (c, r) => [X0 + c * (W + GX), Y0 + r * (H + GY)];
  const star = (cx, cy, R) => { let d = ""; for (let i = 0; i < 10; i++) { const a = (-90 + i * 36) * Math.PI / 180, r = i % 2 ? R * 0.46 : R; d += `${i ? "L" : "M"}${(cx + Math.cos(a) * r).toFixed(1)},${(cy + Math.sin(a) * r).toFixed(1)}`; } return d + "Z"; };
  const back = (c, r) => { const [x, y] = pos(c, r); return `<rect x="${x + 4}" y="${y + 6}" width="${W}" height="${H}" rx="11" fill="#12021a" opacity=".5"/><rect x="${x}" y="${y}" width="${W}" height="${H}" rx="11" fill="url(#pairs-rim)"/><rect x="${x + 2.5}" y="${y + 2.5}" width="${W - 5}" height="${H - 5}" rx="9" fill="url(#pairs-back)"/><path d="M${x + W / 2},${y + 16} l17,22 -17,22 -17,-22z" fill="none" stroke="#ff9be0" stroke-width="1.6" opacity=".55"/><path d="M${x + W / 2},${y + 27} l8,11 -8,11 -8,-11z" fill="#ff9be0" opacity=".4"/><path d="M${x + 8},${y + 18} a8,8 0 0 1 8,-10 h26" fill="none" stroke="#fff" stroke-width="1.4" stroke-linecap="round" opacity=".5"/>`; };
  const up = (c, r) => { const [x, y] = pos(c, r); const cx = x + W / 2, cy = y + H / 2; return `<circle cx="${cx}" cy="${cy}" r="62" fill="url(#pairs-halo)"/><rect x="${x + 4}" y="${y + 6}" width="${W}" height="${H}" rx="11" fill="#12021a" opacity=".5"/><rect x="${x - 2}" y="${y - 2}" width="${W + 4}" height="${H + 4}" rx="13" fill="#ffe27a"/><rect x="${x + 1.5}" y="${y + 1.5}" width="${W - 3}" height="${H - 3}" rx="9.5" fill="url(#pairs-face)"/><path d="${star(cx + 2, cy + 5, 24)}" fill="#7a3a00" opacity=".3"/><path d="${star(cx, cy + 2, 24)}" fill="url(#pairs-star)" stroke="#c96a00" stroke-width="1.2" stroke-linejoin="round"/><path d="${star(cx - 3, cy - 2, 9)}" fill="#fff" opacity=".6"/>`; };
  const cells = []; for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) cells.push([c, r]);
  const isUp = (c, r) => (c === 0 && r === 0) || (c === 2 && r === 1);
  const [fx, fy] = pos(1, 1);
  return `<defs>
<radialGradient id="pairs-sky" cx="48%" cy="36%" r="90%"><stop offset="0" stop-color="#c2298f"/><stop offset=".45" stop-color="#5d1270"/><stop offset="1" stop-color="#14041f"/></radialGradient>
<radialGradient id="pairs-halo" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#ffe680" stop-opacity=".75"/><stop offset=".5" stop-color="#ffb84d" stop-opacity=".22"/><stop offset="1" stop-color="#ffb84d" stop-opacity="0"/></radialGradient>
<linearGradient id="pairs-rim" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffc4f0"/><stop offset=".35" stop-color="#b44ddb"/><stop offset="1" stop-color="#3a0f63"/></linearGradient>
<linearGradient id="pairs-back" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#7a2fc0"/><stop offset="1" stop-color="#2c0c57"/></linearGradient>
<linearGradient id="pairs-face" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".6" stop-color="#fff0d6"/><stop offset="1" stop-color="#f0c79a"/></linearGradient>
<linearGradient id="pairs-star" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff2a0"/><stop offset=".5" stop-color="#ffc21f"/><stop offset="1" stop-color="#f08a00"/></linearGradient>
<linearGradient id="pairs-flip" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#ffd9f6"/><stop offset=".5" stop-color="#c05ae6"/><stop offset="1" stop-color="#4a1680"/></linearGradient>
<filter id="pairs-blur" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="8"/></filter>
</defs>
<g id="pairs-bg">
<rect width="300" height="400" fill="url(#pairs-sky)"/>
<g fill="none" stroke="#ffb0e8" opacity=".13">${repeat(9, (i) => `<ellipse cx="150" cy="170" rx="${40 + i * 30}" ry="${30 + i * 24}"/>`)}</g>
${repeat(30, () => `<circle cx="${(rnd() * 300).toFixed(0)}" cy="${(rnd() * 400).toFixed(0)}" r="${(rnd() * 1.4 + 0.3).toFixed(1)}" fill="#ffe3f6" opacity="${(rnd() * 0.5 + 0.1).toFixed(2)}"/>`)}
</g>
<g id="pairs-mid" transform="rotate(-5 150 170)">
<rect x="34" y="40" width="240" height="266" rx="22" fill="#0d0216" opacity=".5" filter="url(#pairs-blur)"/>
${cells.filter(([c, r]) => !isUp(c, r) && !(c === 1 && r === 1)).map(([c, r]) => back(c, r)).join("")}
</g>
<g id="pairs-hero" transform="rotate(-5 150 170)">
<path d="M${X0 + W / 2},${Y0 + H / 2} Q150,90 ${X0 + 2 * (W + GX) + W / 2},${Y0 + H + GY + H / 2}" fill="none" stroke="#ffe27a" stroke-width="10" opacity=".25" stroke-linecap="round"/>
<path d="M${X0 + W / 2},${Y0 + H / 2} Q150,90 ${X0 + 2 * (W + GX) + W / 2},${Y0 + H + GY + H / 2}" fill="none" stroke="#fff7c9" stroke-width="2" stroke-dasharray="1 7" stroke-linecap="round"/>
${up(0, 0)}${up(2, 1)}
<ellipse cx="${fx + W / 2 + 4}" cy="${fy + H + 6}" rx="26" ry="6" fill="#12021a" opacity=".55"/>
<g fill="none" stroke="#ffd9f6" stroke-linecap="round" stroke-width="2"><path d="M${fx + 2},${fy + 14} q-10,24 0,48" opacity=".7"/><path d="M${fx - 8},${fy + 22} q-7,16 0,32" opacity=".4"/><path d="M${fx + W - 2},${fy + 14} q10,24 0,48" opacity=".7"/><path d="M${fx + W + 8},${fy + 22} q7,16 0,32" opacity=".4"/></g>
<path d="M${fx + 24},${fy - 10} l18,5 v${H + 6} l-18,5z" fill="url(#pairs-flip)"/>
<path d="M${fx + 24},${fy - 10} l18,5 v${H + 6} l-18,5z" fill="none" stroke="#fff" stroke-opacity=".7" stroke-width="1.2" stroke-linejoin="round"/>
<path d="M${fx + 28},${fy - 2} v${H + 2}" stroke="#fff" stroke-width="1.6" opacity=".8" stroke-linecap="round"/>
<g stroke="#fff7c9" stroke-linecap="round" stroke-width="2.2">${repeat(8, (i) => { const a = i * 45 * Math.PI / 180, cx = X0 + W / 2, cy = Y0 + H / 2; return `<path d="M${(cx + Math.cos(a) * 46).toFixed(1)},${(cy + Math.sin(a) * 52).toFixed(1)} L${(cx + Math.cos(a) * (54 + (i % 2) * 6)).toFixed(1)},${(cy + Math.sin(a) * (60 + (i % 2) * 6)).toFixed(1)}" opacity="${i % 2 ? 0.9 : 0.55}"/>`; })}</g>
</g>`;
};
