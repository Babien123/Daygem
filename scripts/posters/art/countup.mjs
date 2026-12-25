/** Count Up: a 3x3 number grid; 1, 2 and 3 are found and sunk, a glowing trail runs on to the 4 that lights up next. */
export default ({ rnd, repeat }) => {
  const nums = [7, 2, 9, 4, 1, 6, 3, 8, 5], S = 68, G = 8, X0 = 40, Y0 = 62;
  const pos = (n) => { const i = nums.indexOf(n); return [X0 + (i % 3) * (S + G), Y0 + Math.floor(i / 3) * (S + G)]; };
  const mid = (n) => { const [x, y] = pos(n); return `${x + S / 2},${y + S / 2 + (n < 4 ? 5 : 0)}`; };
  const tsp = (list, dy) => list.map((n) => { const [x, y] = pos(n); return `<tspan x="${x + S / 2}" y="${y + S / 2 + 15 + dy}">${n}</tspan>`; }).join("");
  return `<defs>
<radialGradient id="countup-sky" cx="46%" cy="40%" r="88%"><stop offset="0" stop-color="#c2641c"/><stop offset=".5" stop-color="#6a2610"/><stop offset="1" stop-color="#1c0806"/></radialGradient>
<linearGradient id="countup-tile" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fffdf2"/><stop offset=".6" stop-color="#ffe9c4"/><stop offset="1" stop-color="#e9b98a"/></linearGradient>
<linearGradient id="countup-done" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#7a3418"/><stop offset="1" stop-color="#4a180c"/></linearGradient>
<linearGradient id="countup-next" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#b8fff0"/><stop offset=".45" stop-color="#2fe0c0"/><stop offset="1" stop-color="#0a8f8a"/></linearGradient>
<radialGradient id="countup-halo" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#5cffe0" stop-opacity=".8"/><stop offset=".5" stop-color="#2fe0c0" stop-opacity=".22"/><stop offset="1" stop-color="#2fe0c0" stop-opacity="0"/></radialGradient>
<filter id="countup-blur" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="9"/></filter>
</defs>
<g id="countup-bg">
<rect width="300" height="400" fill="url(#countup-sky)"/>
<g stroke="#ffd9a0" stroke-width="1" opacity=".09">${repeat(11, (i) => `<path d="M${i * 30},0 v400 M0,${i * 40} h300"/>`)}</g>
${repeat(28, () => `<circle cx="${(rnd() * 300).toFixed(0)}" cy="${(rnd() * 400).toFixed(0)}" r="${(rnd() * 1.3 + 0.3).toFixed(1)}" fill="#fff0d0" opacity="${(rnd() * 0.45 + 0.1).toFixed(2)}"/>`)}
</g>
<g id="countup-mid">
<ellipse cx="150" cy="324" rx="128" ry="15" fill="#0a0302" opacity=".6"/>
<g transform="rotate(-5 150 176)">
<rect x="${X0 - 4}" y="${Y0 + 4}" width="236" height="240" rx="24" fill="#120402" opacity=".6" filter="url(#countup-blur)"/>
<rect x="${X0 - 12}" y="${Y0 - 12}" width="244" height="250" rx="26" fill="#2a0d07"/>
<rect x="${X0 - 12}" y="${Y0 - 12}" width="244" height="244" rx="26" fill="#3d150b" stroke="#ffb46a" stroke-opacity=".5" stroke-width="1.6"/>
<circle cx="${mid(4)}" r="96" fill="url(#countup-halo)"/>
</g>
</g>
<g id="countup-hero">
<g transform="rotate(-5 150 176)">
${nums.map((n) => { const [x, y] = pos(n); if (n < 4) return `<rect x="${x}" y="${y + 5}" width="${S}" height="${S}" rx="14" fill="url(#countup-done)" stroke="#1c0604" stroke-width="2"/><path d="M${x + 12},${y + 8} h${S - 24}" stroke="#000" stroke-width="3" stroke-linecap="round" opacity=".35"/>`;
    const f = n === 4 ? "url(#countup-next)" : "url(#countup-tile)", d = n === 4 ? "#065a5c" : "#a86a3c";
    return `<rect x="${x}" y="${y + 8}" width="${S}" height="${S}" rx="14" fill="${d}"/><rect x="${x}" y="${y}" width="${S}" height="${S}" rx="14" fill="${f}"/><rect x="${x + 1.2}" y="${y + 1.2}" width="${S - 2.4}" height="${S - 2.4}" rx="13" fill="none" stroke="#fff" stroke-width="1.8" opacity=".9"/><path d="M${x + 6},${y + 40} L${x + 6},${y + 16} Q${x + 6},${y + 6} ${x + 16},${y + 6} L${x + 46},${y + 6}Z" fill="#fff" opacity=".4"/>`; }).join("")}
<text text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-weight="900" font-size="42" fill="#5a2410">${tsp([7, 9, 6, 8, 5], 0)}</text>
<text text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-weight="900" font-size="42" fill="#a85a34">${tsp([1, 2, 3], 5)}</text>
<path d="M${mid(1)} L${mid(2)} L${mid(3)} L${pos(4)[0] + S / 2},${pos(4)[1] + S + 2}" fill="none" stroke="#5cffe0" stroke-width="9" stroke-linecap="round" stroke-linejoin="round" opacity=".22"/>
<path d="M${mid(1)} L${mid(2)} L${mid(3)} L${pos(4)[0] + S / 2},${pos(4)[1] + S + 2}" fill="none" stroke="#d6fff6" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="1 9" opacity=".95"/>
${[1, 2, 3].map((n) => `<circle cx="${mid(n)}" r="5" fill="#d6fff6"/>`).join("")}
<rect x="${pos(4)[0] - 5}" y="${pos(4)[1] - 5}" width="${S + 10}" height="${S + 10}" rx="18" fill="none" stroke="#b8fff0" stroke-width="2.4" opacity=".8"/>
<rect x="${pos(4)[0] - 12}" y="${pos(4)[1] - 12}" width="${S + 24}" height="${S + 24}" rx="24" fill="none" stroke="#b8fff0" stroke-width="1.4" opacity=".4"/>
<text text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-weight="900" font-size="46" fill="#fff" stroke="#065a5c" stroke-width="1">${tsp([4], 1)}</text>
</g>
<g stroke="#d6fff6" stroke-linecap="round" stroke-width="2.6">${repeat(6, (i) => { const a = (120 + i * 30) * Math.PI / 180, cx = 66, cy = 180; return `<path d="M${(cx + Math.cos(a) * 52).toFixed(1)},${(cy + Math.sin(a) * 52).toFixed(1)} L${(cx + Math.cos(a) * (62 + (i % 2) * 7)).toFixed(1)},${(cy + Math.sin(a) * (62 + (i % 2) * 7)).toFixed(1)}" opacity="${i % 2 ? 0.9 : 0.55}"/>`; })}</g>
${repeat(9, () => `<circle cx="${(24 + rnd() * 250).toFixed(0)}" cy="${(40 + rnd() * 250).toFixed(0)}" r="${(rnd() * 1.8 + 0.6).toFixed(1)}" fill="#fff" opacity="${(rnd() * 0.5 + 0.3).toFixed(2)}"/>`)}
</g>`;
};
