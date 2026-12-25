/** Turn: two chunky block shapes, a cream one standing still and its coral twin caught mid-spin. Same piece, or mirror? */
export default ({ rnd, repeat }) => {
  const cells = [[0, 0], [0, 1], [0, 2], [1, 2], [1, 3]], S = 38;
  const piece = (cx, cy, rot, k, side, edge) => {
    const r = (-rot * Math.PI) / 180, dx = 7 * Math.cos(r) - 11 * Math.sin(r), dy = 7 * Math.sin(r) + 11 * Math.cos(r);
    const sq = (c, o, extra) => `<rect x="${(c[0] * S - S + dx * o).toFixed(1)}" y="${(c[1] * S - 2 * S + dy * o).toFixed(1)}" width="${S}" height="${S}" rx="5" ${extra}/>`;
    return `<g transform="translate(${cx} ${cy}) rotate(${rot})">
<g fill="${side}" stroke="${side}" stroke-width="2">${[1, 0.66, 0.33].map((o) => cells.map((c) => sq(c, o, "")).join("")).join("")}</g>
<g fill="url(#turn-${k})" stroke="url(#turn-${k})" stroke-width="2">${cells.map((c) => sq(c, 0, "")).join("")}</g>
<g fill="none" stroke="${edge}" stroke-width="1.4" opacity=".55">${cells.map((c) => `<rect x="${c[0] * S - S + 4}" y="${c[1] * S - 2 * S + 4}" width="${S - 8}" height="${S - 8}" rx="4"/>`).join("")}</g>
<g fill="#fff" opacity=".5">${cells.map((c) => `<circle cx="${c[0] * S - S + 10}" cy="${c[1] * S - 2 * S + 10}" r="2.2"/>`).join("")}</g></g>`;
  };
  const ghost = (cx, cy, rot, op) => `<g transform="translate(${cx} ${cy}) rotate(${rot})" fill="#ff8a6a" opacity="${op}">${cells.map((c) => `<rect x="${c[0] * S - S}" y="${c[1] * S - 2 * S}" width="${S}" height="${S}" rx="5"/>`).join("")}</g>`;
  const B = [205, 192];
  const pt = (deg, rad) => `${(B[0] + Math.cos((deg * Math.PI) / 180) * rad).toFixed(1)},${(B[1] + Math.sin((deg * Math.PI) / 180) * rad).toFixed(1)}`;
  return `<defs>
<radialGradient id="turn-sky" cx="52%" cy="42%" r="85%"><stop offset="0" stop-color="#2456b8"/><stop offset=".45" stop-color="#10246b"/><stop offset="1" stop-color="#040824"/></radialGradient>
<radialGradient id="turn-halo" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#ffb08a" stop-opacity=".6"/><stop offset=".5" stop-color="#ff6a5a" stop-opacity=".16"/><stop offset="1" stop-color="#ff6a5a" stop-opacity="0"/></radialGradient>
<linearGradient id="turn-a" gradientUnits="userSpaceOnUse" x1="-40" y1="-75" x2="40" y2="75"><stop offset="0" stop-color="#ffffff"/><stop offset=".5" stop-color="#e6ecff"/><stop offset="1" stop-color="#9fb2ea"/></linearGradient>
<linearGradient id="turn-b" gradientUnits="userSpaceOnUse" x1="-40" y1="60" x2="40" y2="-70"><stop offset="0" stop-color="#ffe0b0"/><stop offset=".45" stop-color="#ff8a5c"/><stop offset="1" stop-color="#ee3f5a"/></linearGradient>
<filter id="turn-blur" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="9"/></filter>
</defs>
<g id="turn-bg">
<rect width="300" height="400" fill="url(#turn-sky)"/>
<g fill="none" stroke="#9fc0ff">${repeat(7, (i) => `<circle cx="${B[0]}" cy="${B[1]}" r="${44 + i * 36}" stroke-width="${i % 2 ? 0.8 : 1.3}" opacity="${(0.2 - i * 0.022).toFixed(3)}" stroke-dasharray="${i % 2 ? "2 7" : "none"}"/>`)}</g>
<g stroke="#b9d0ff" stroke-width="1.2" opacity=".28">${repeat(36, (i) => `<path d="M${pt(i * 10, 128)} L${pt(i * 10, i % 3 ? 133 : 139)}"/>`)}</g>
${repeat(30, () => `<circle cx="${(rnd() * 300).toFixed(0)}" cy="${(rnd() * 400).toFixed(0)}" r="${(rnd() * 1.2 + 0.3).toFixed(1)}" fill="#dfe9ff" opacity="${(rnd() * 0.45 + 0.1).toFixed(2)}"/>`)}
</g>
<g id="turn-mid">
<circle cx="${B[0]}" cy="${B[1]}" r="150" fill="url(#turn-halo)"/>
<ellipse cx="150" cy="340" rx="112" ry="13" fill="#020414" opacity=".55"/>
<g filter="url(#turn-blur)" opacity=".55"><g transform="translate(98 182) rotate(-8)"><rect x="-30" y="-64" width="70" height="140" rx="8" fill="#020414"/></g><g transform="translate(217 206) rotate(160)"><rect x="-30" y="-64" width="70" height="140" rx="8" fill="#020414"/></g></g>
${ghost(B[0], B[1], 112, 0.1)}${ghost(B[0], B[1], 128, 0.16)}${ghost(B[0], B[1], 144, 0.24)}
</g>
<g id="turn-hero">
${piece(86, 168, -8, "a", "#4a5aa8", "#ffffff")}
${piece(B[0], B[1], 160, "b", "#8a1f44", "#fff0d0")}
<path d="M${pt(-128, 98)} A98,98 0 0 1 ${pt(-52, 98)}" fill="none" stroke="#fff" stroke-width="9" stroke-linecap="round" opacity=".14"/>
<path d="M${pt(-128, 98)} A98,98 0 0 1 ${pt(-52, 98)}" fill="none" stroke="#fff3d6" stroke-width="3.4" stroke-linecap="round"/>
<path d="M${pt(-38, 98)} L${pt(-55, 111)} L${pt(-56, 85)}Z" fill="#fff3d6"/>
<g stroke="#ffd9c0" stroke-linecap="round" stroke-width="2">${repeat(6, (i) => `<path d="M${pt(40 + i * 9, 100 + (i % 2) * 8)} L${pt(50 + i * 9, 100 + (i % 2) * 8)}" opacity="${(0.75 - i * 0.1).toFixed(2)}"/>`)}</g>
${repeat(10, () => `<circle cx="${(40 + rnd() * 230).toFixed(0)}" cy="${(40 + rnd() * 250).toFixed(0)}" r="${(rnd() * 1.8 + 0.7).toFixed(1)}" fill="#fff" opacity="${(rnd() * 0.5 + 0.3).toFixed(2)}"/>`)}
</g>`;
};
