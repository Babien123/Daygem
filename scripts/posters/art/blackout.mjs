/** Blackout: a board of chunky light keys, a glowing plus of lamps caught the instant one is tapped. */
export default ({ rnd, repeat }) => {
  const S = 56, G = 8, X0 = 150 - (4 * S + 3 * G) / 2, Y0 = 50;
  const on = new Set([1, 4, 5, 6, 9, 15]);
  const xy = (k) => [X0 + (k % 4) * (S + G), Y0 + ((k / 4) | 0) * (S + G)];
  const c5 = xy(5);
  return `<defs>
<radialGradient id="blackout-sky" cx="42%" cy="38%" r="90%"><stop offset="0" stop-color="#27356e"/><stop offset=".45" stop-color="#0c1230"/><stop offset="1" stop-color="#02030a"/></radialGradient>
<radialGradient id="blackout-halo" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#ffe680" stop-opacity=".8"/><stop offset=".5" stop-color="#ffb020" stop-opacity=".22"/><stop offset="1" stop-color="#ffb020" stop-opacity="0"/></radialGradient>
<linearGradient id="blackout-on" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fffde0"/><stop offset=".45" stop-color="#ffd84a"/><stop offset="1" stop-color="#ff8a1c"/></linearGradient>
<linearGradient id="blackout-off" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#2b3566"/><stop offset=".5" stop-color="#151b3c"/><stop offset="1" stop-color="#0a0d20"/></linearGradient>
<linearGradient id="blackout-case" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#1b2248"/><stop offset="1" stop-color="#05060f"/></linearGradient>
<radialGradient id="blackout-dome" cx="36%" cy="28%" r="75%"><stop offset="0" stop-color="#fff" stop-opacity=".75"/><stop offset=".5" stop-color="#fff" stop-opacity=".1"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
<filter id="blackout-blur" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="12"/></filter>
</defs>
<g id="blackout-bg">
<rect width="300" height="400" fill="url(#blackout-sky)"/>
<g stroke="#8fa2ff" stroke-width="1" opacity=".07">${repeat(13, (i) => `<path d="M${i * 25},0 V400 M0,${i * 34} H300"/>`)}</g>
${repeat(30, () => `<circle cx="${(rnd() * 300).toFixed(0)}" cy="${(rnd() * 400).toFixed(0)}" r="${(rnd() * 1.2 + 0.3).toFixed(1)}" fill="#ffe9a8" opacity="${(rnd() * 0.45 + 0.08).toFixed(2)}"/>`)}
</g>
<g id="blackout-mid" transform="rotate(-7 150 180)">
<rect x="${X0 - 14}" y="${Y0 - 2}" width="${4 * S + 3 * G + 28}" height="${4 * S + 3 * G + 34}" rx="30" fill="#01020a" opacity=".7" filter="url(#blackout-blur)"/>
<rect x="${X0 - 22}" y="${Y0 - 42}" width="${4 * S + 3 * G + 44}" height="${3 * S + 2 * G + 60}" rx="60" fill="#ffb020" opacity=".3" filter="url(#blackout-blur)"/>
<rect x="${X0 - 13}" y="${Y0 - 13}" width="${4 * S + 3 * G + 26}" height="${4 * S + 3 * G + 26}" rx="24" fill="url(#blackout-case)" stroke="#55639c" stroke-width="1.4"/>
<path d="M${X0 - 12},${Y0 + 20} v-9 a23,23 0 0 1 23,-23 h${4 * S + 3 * G - 40}" fill="none" stroke="#c9d3ff" stroke-width="1.6" stroke-linecap="round" opacity=".7"/>
</g>
<g id="blackout-hero" transform="rotate(-7 150 180)">
${repeat(16, (k) => { const [x, y] = xy(k); if (on.has(k)) return ""; return `<rect x="${x}" y="${y + 4}" width="${S}" height="${S}" rx="13" fill="#04050e"/><rect x="${x}" y="${y}" width="${S}" height="${S}" rx="13" fill="url(#blackout-off)"/><rect x="${x + 0.8}" y="${y + 0.8}" width="${S - 1.6}" height="${S - 1.6}" rx="12.2" fill="none" stroke="#8090d0" stroke-opacity=".35" stroke-width="1.2"/><circle cx="${x + S / 2}" cy="${y + S / 2}" r="9" fill="#0a0d20" stroke="#3a4680" stroke-width="1.2"/>`; })}
${[...on].map((k) => { const [x, y] = xy(k); return `<circle cx="${x + S / 2}" cy="${y + S / 2}" r="66" fill="url(#blackout-halo)"/>`; }).join("")}
${[...on].map((k) => { const [x, y] = xy(k); const d = k === 5 ? 3 : 0; return `<rect x="${x}" y="${y + 4}" width="${S}" height="${S}" rx="13" fill="#9c4a06"/><rect x="${x}" y="${y + d}" width="${S}" height="${S}" rx="13" fill="url(#blackout-on)"/><rect x="${x + 1}" y="${y + d + 1}" width="${S - 2}" height="${S - 2}" rx="12" fill="none" stroke="#fff" stroke-opacity=".85" stroke-width="1.6"/><circle cx="${x + S / 2}" cy="${y + d + S / 2}" r="22" fill="url(#blackout-dome)"/><circle cx="${x + S / 2}" cy="${y + d + S / 2}" r="8" fill="#fffbe0"/>`; }).join("")}
<g fill="none" stroke="#fff">${repeat(2, (i) => `<rect x="${c5[0] - 7 - i * 13}" y="${c5[1] - 4 - i * 13}" width="${S + 14 + i * 26}" height="${S + 14 + i * 26}" rx="${18 + i * 12}" stroke-width="${(2.6 - i * 0.7).toFixed(1)}" opacity="${(0.85 - i * 0.25).toFixed(2)}"/>`)}</g>
<g stroke="#fffbe0" stroke-linecap="round" stroke-width="2.4">${repeat(8, (i) => { const a = (i * 45 + 22.5) * Math.PI / 180, cx = c5[0] + S / 2, cy = c5[1] + S / 2 + 3; return `<path d="M${(cx + Math.cos(a) * 62).toFixed(1)},${(cy + Math.sin(a) * 62).toFixed(1)} L${(cx + Math.cos(a) * (74 + (i % 2) * 10)).toFixed(1)},${(cy + Math.sin(a) * (74 + (i % 2) * 10)).toFixed(1)}" opacity="${i % 2 ? 0.9 : 0.55}"/>`; })}</g>
${repeat(12, () => `<circle cx="${(40 + rnd() * 220).toFixed(0)}" cy="${(40 + rnd() * 230).toFixed(0)}" r="${(rnd() * 1.7 + 0.6).toFixed(1)}" fill="#fff6c0" opacity="${(rnd() * 0.6 + 0.3).toFixed(2)}"/>`)}
</g>`;
};
