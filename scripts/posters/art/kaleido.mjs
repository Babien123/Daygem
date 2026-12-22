/** Kaleido: a mirrored stained-glass board standing on its corner; one tile is turned the wrong way and flares up. */
export default ({ rnd, repeat }) => {
  const S = 27, cx = 150, cy = 172;
  const COL = ["a", "b", "c", "d"];
  const PATHS = ["M0 0 L9.4 0 A9.4 9.4 0 0 1 0 9.4 Z", "M0 0 L10 0 L0 10 Z", "M4 0 L8.6 0 A8.6 8.6 0 0 1 0 8.6 L0 4 A4 4 0 0 0 4 0 Z"];
  const QUAD = [[0, 2, 0], [1, 0, 1], [2, 2, 2], [2, 1, 3], [3, 0, 0], [0, 3, 1], [1, 2, 2], [0, 0, 3], [0, 2, 0]];
  const LR = [1, 0, 3, 2], UD = [3, 2, 1, 0];
  const tiles = [];
  QUAD.forEach(([shape, corner, color], k) => {
    const r = Math.floor(k / 3), c = k % 3;
    tiles.push([r, c, shape, corner, color], [r, 5 - c, shape, LR[corner], color], [5 - r, c, shape, UD[corner], color], [5 - r, 5 - c, shape, UD[LR[corner]], color]);
  });
  const isOdd = (t) => t[0] === 0 && t[1] === 3;
  const art = (t, odd) => {
    const [r, c, shape, corner, color] = t;
    const x = (c - 3) * S, y = (r - 3) * S, rot = ((corner + (odd ? 2 : 0)) % 4) * 90;
    return `${odd ? `<rect x="${x + 1.5}" y="${y + 1.5}" width="${S - 3}" height="${S - 3}" rx="4" fill="#fff6dd"/>` : ""}<use href="#kaleido-p${shape}" transform="translate(${x + 1.5} ${y + 1.5}) scale(${(S - 3) / 10})${rot ? ` rotate(${rot} 5 5)` : ""}" fill="url(#kaleido-${COL[color]})"/>`;
  };
  const odd = tiles.find(isOdd), ox = (odd[1] - 2.5) * S, oy = (odd[0] - 2.5) * S;
  const B = 3 * S + 7;
  return `<defs>
${PATHS.map((d, i) => `<path id="kaleido-p${i}" d="${d}"/>`).join("")}<circle id="kaleido-p3" cx="5" cy="5" r="3.3"/>
<radialGradient id="kaleido-sky" cx="50%" cy="42%" r="90%"><stop offset="0" stop-color="#c0206e"/><stop offset=".45" stop-color="#5e0f52"/><stop offset="1" stop-color="#14031f"/></radialGradient>
<linearGradient id="kaleido-a" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#b6f6ff"/><stop offset="1" stop-color="#1fb4e0"/></linearGradient>
<linearGradient id="kaleido-b" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff0a6"/><stop offset="1" stop-color="#ffab1f"/></linearGradient>
<linearGradient id="kaleido-c" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#b9ffd6"/><stop offset="1" stop-color="#1fc98a"/></linearGradient>
<linearGradient id="kaleido-d" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffc0e4"/><stop offset="1" stop-color="#ff4fa0"/></linearGradient>
<linearGradient id="kaleido-sheen" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".22"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#0a0118" stop-opacity=".4"/></linearGradient>
<linearGradient id="kaleido-beam" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
<radialGradient id="kaleido-halo" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#fff3c2" stop-opacity=".95"/><stop offset=".4" stop-color="#ffc85e" stop-opacity=".4"/><stop offset="1" stop-color="#ff9a3d" stop-opacity="0"/></radialGradient>
<radialGradient id="kaleido-back" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#ff7ac8" stop-opacity=".7"/><stop offset="1" stop-color="#ff7ac8" stop-opacity="0"/></radialGradient>
<filter id="kaleido-blur" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="9"/></filter>
</defs>
<g id="kaleido-bg">
<rect width="300" height="400" fill="url(#kaleido-sky)"/>
<g stroke="#ffc9ec" opacity=".14">${repeat(24, (i) => { const a = (i / 24) * 6.283; return `<path d="M${cx},${cy} L${(cx + Math.cos(a) * 420).toFixed(0)},${(cy + Math.sin(a) * 420).toFixed(0)}" stroke-width="${i % 2 ? 0.6 : 1.2}"/>`; })}</g>
${repeat(30, () => `<circle cx="${(rnd() * 300).toFixed(0)}" cy="${(rnd() * 400).toFixed(0)}" r="${(rnd() * 1.3 + 0.3).toFixed(1)}" fill="#ffe2f4" opacity="${(rnd() * 0.5 + 0.1).toFixed(2)}"/>`)}
</g>
<g id="kaleido-mid">
<circle cx="${cx}" cy="${cy}" r="165" fill="url(#kaleido-back)"/>
<ellipse cx="150" cy="322" rx="92" ry="13" fill="#0c0114" opacity=".6"/>
<g transform="translate(${cx} ${cy + 16}) rotate(45)"><rect x="${-B}" y="${-B}" width="${2 * B}" height="${2 * B}" rx="12" fill="#0a0116" opacity=".75" filter="url(#kaleido-blur)"/></g>
<g transform="translate(${cx} ${cy + 9}) rotate(45)"><rect x="${-B}" y="${-B}" width="${2 * B}" height="${2 * B}" rx="12" fill="#3b0b45"/></g>
<g transform="translate(${cx} ${cy}) rotate(45)">
<rect x="${-B}" y="${-B}" width="${2 * B}" height="${2 * B}" rx="12" fill="#0e0520" stroke="#ff9ad6" stroke-width="1.6"/>
<path d="${repeat(5, (i) => `M${(i - 2) * S},${-3 * S} v${6 * S} M${-3 * S},${(i - 2) * S} h${6 * S}`)}" stroke="#3a1a5c" stroke-width="1"/>
${tiles.filter((t) => !isOdd(t)).map((t) => art(t, false)).join("")}
<rect x="${-B}" y="${-B}" width="${2 * B}" height="${2 * B}" rx="12" fill="url(#kaleido-sheen)"/>
<rect x="-140" y="-1.3" width="280" height="2.6" fill="url(#kaleido-beam)" opacity=".9"/><rect x="-140" y="-1.3" width="280" height="2.6" fill="url(#kaleido-beam)" opacity=".9" transform="rotate(90)"/>
<path d="M${-B + 12},${-B + 3} H${B - 12}" stroke="#fff" stroke-width="1.6" stroke-linecap="round" opacity=".7"/>
</g>
</g>
<g id="kaleido-hero">
<g transform="translate(${cx} ${cy}) rotate(45)">
<circle cx="${ox}" cy="${oy}" r="62" fill="url(#kaleido-halo)"/>
<g transform="translate(${ox} ${oy}) scale(1.75) translate(${-(odd[1] - 2.5) * S} ${-(odd[0] - 2.5) * S})">${art(odd, true)}</g>
<rect x="${ox - 23}" y="${oy - 23}" width="46" height="46" rx="8" fill="none" stroke="#fff" stroke-width="2.2"/>
<g stroke="#fff6dd" stroke-linecap="round" stroke-width="2.2">${repeat(8, (i) => { const a = (i / 8) * 6.283 + 0.39; return `<path d="M${(ox + Math.cos(a) * 36).toFixed(1)},${(oy + Math.sin(a) * 36).toFixed(1)} L${(ox + Math.cos(a) * (45 + (i % 2) * 8)).toFixed(1)},${(oy + Math.sin(a) * (45 + (i % 2) * 8)).toFixed(1)}" opacity="${i % 2 ? 0.9 : 0.6}"/>`; })}</g>
</g>
${repeat(7, () => `<circle cx="${(130 + rnd() * 120).toFixed(0)}" cy="${(50 + rnd() * 110).toFixed(0)}" r="${(rnd() * 1.8 + 0.8).toFixed(1)}" fill="#fff6dd" opacity="${(rnd() * 0.5 + 0.4).toFixed(2)}"/>`)}
</g>`;
};
