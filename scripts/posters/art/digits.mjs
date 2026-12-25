/** Digits: a number burning on the display, its last digit already flickering out; the answer slots wait below. */
export default ({ rnd, repeat }) => {
  const tile = (x, y, d, rot, dim) => `<g transform="rotate(${rot} ${x + 36} ${y + 50})">
<rect x="${x + 5}" y="${y + 8}" width="72" height="100" rx="14" fill="#01040d" opacity=".55"/>
<rect x="${x}" y="${y}" width="72" height="100" rx="14" fill="url(#digits-rim)"${dim ? ' opacity=".55"' : ""}/>
<rect x="${x + 3}" y="${y + 3}" width="66" height="94" rx="11" fill="url(#digits-face)"/>
<path d="M${x + 3},${y + 50} h66" stroke="#020814" stroke-width="2"/>
<path d="M${x + 9},${y + 22} a10,10 0 0 1 10,-13 h34" fill="none" stroke="#bff6ff" stroke-width="1.6" stroke-linecap="round" opacity="${dim ? 0.3 : 0.8}"/>
${dim ? "" : `<ellipse cx="${x + 36}" cy="${y + 50}" rx="34" ry="44" fill="url(#digits-halo)"/>`}
<text x="${x + 36}" y="${y + 77}" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-weight="900" font-size="78" fill="url(#digits-ink)"${dim ? ' opacity=".22"' : ""}>${d}</text></g>`;
  return `<defs>
<radialGradient id="digits-sky" cx="46%" cy="34%" r="90%"><stop offset="0" stop-color="#1552a8"/><stop offset=".45" stop-color="#0a2158"/><stop offset="1" stop-color="#030717"/></radialGradient>
<radialGradient id="digits-halo" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#3df0ff" stop-opacity=".6"/><stop offset=".55" stop-color="#1c8cff" stop-opacity=".18"/><stop offset="1" stop-color="#1c8cff" stop-opacity="0"/></radialGradient>
<linearGradient id="digits-rim" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#d9fbff"/><stop offset=".3" stop-color="#3fb8ff"/><stop offset="1" stop-color="#0b2a7a"/></linearGradient>
<linearGradient id="digits-face" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#12325f"/><stop offset=".5" stop-color="#0a1c3e"/><stop offset=".5" stop-color="#061430"/><stop offset="1" stop-color="#030a1c"/></linearGradient>
<linearGradient id="digits-ink" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".55" stop-color="#b8f8ff"/><stop offset="1" stop-color="#38d4ff"/></linearGradient>
<linearGradient id="digits-slot" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0a1d44"/><stop offset="1" stop-color="#13346e"/></linearGradient>
<filter id="digits-blur" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="9"/></filter>
</defs>
<g id="digits-bg">
<rect width="300" height="400" fill="url(#digits-sky)"/>
<g fill="#7fd4ff">${repeat(40, () => { const x = Math.floor(rnd() * 15) * 20 + 6, h = 4 + rnd() * 26; return `<rect x="${x}" y="${(rnd() * 400).toFixed(0)}" width="2.5" height="${h.toFixed(0)}" rx="1.2" opacity="${(rnd() * 0.16 + 0.04).toFixed(2)}"/>`; })}</g>
<g stroke="#8fdcff" opacity=".1">${repeat(11, (i) => `<path d="M0,${i * 40} H300"/>`)}</g>
${repeat(22, () => `<circle cx="${(rnd() * 300).toFixed(0)}" cy="${(rnd() * 400).toFixed(0)}" r="${(rnd() * 1.2 + 0.3).toFixed(1)}" fill="#d6f6ff" opacity="${(rnd() * 0.5 + 0.1).toFixed(2)}"/>`)}
</g>
<g id="digits-mid">
<ellipse cx="150" cy="140" rx="170" ry="120" fill="url(#digits-halo)"/>
<ellipse cx="150" cy="338" rx="120" ry="14" fill="#01030a" opacity=".6"/>
<rect x="30" y="84" width="240" height="116" rx="20" fill="#19c8ff" opacity=".4" filter="url(#digits-blur)"/>
<g>${repeat(6, (i) => { const x = 33 + i * 40; return `<rect x="${x}" y="232" width="34" height="46" rx="9" fill="url(#digits-slot)" stroke="${i === 2 ? "#7defff" : "#3c7fd6"}" stroke-width="${i === 2 ? 2.2 : 1.2}" opacity="${i > 2 ? 0.6 : 1}"/>${i < 2 ? `<circle cx="${x + 17}" cy="255" r="6.5" fill="#bff6ff"/><circle cx="${x + 15}" cy="253" r="2" fill="#fff"/>` : i === 2 ? `<rect x="${x + 15}" y="242" width="3.5" height="26" rx="1.7" fill="#7defff"/>` : `<path d="M${x + 11},268 h12" stroke="#5aa2ee" stroke-width="2" stroke-linecap="round" opacity=".7"/>`}`; })}</g>
</g>
<g id="digits-hero">
${tile(196, 86, 3, 7, true)}
<g fill="#7defff">${repeat(26, () => { const x = 236 + rnd() * 52, y = 60 + rnd() * 110, s = rnd() * 5 + 2; return `<rect x="${x.toFixed(0)}" y="${y.toFixed(0)}" width="${s.toFixed(1)}" height="${s.toFixed(1)}" opacity="${(rnd() * 0.7 + 0.2).toFixed(2)}"/>`; })}</g>
${tile(32, 84, 7, -5, false)}
${tile(113, 78, 4, 1, false)}
<g stroke="#eaffff" stroke-linecap="round" stroke-width="2.4">${repeat(5, (i) => `<path d="M${40 + i * 34},${66 - (i % 2) * 6} l${-3 + i},-${10 + (i % 2) * 6}" opacity="${i % 2 ? 0.85 : 0.5}"/>`)}</g>
</g>`;
};
