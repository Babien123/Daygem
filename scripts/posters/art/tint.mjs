/** Tint: a tilted wall of amber tiles, one a shade lighter, popping out of the grid in a burst of light. */
export default ({ rnd, repeat }) => {
  const n = 4, s = 50, g = 9, x0 = 150 - (n * s + (n - 1) * g) / 2, y0 = 178 - (n * s + (n - 1) * g) / 2;
  const odd = [2, 1];
  const ox = x0 + odd[0] * (s + g) + s / 2, oy = y0 + odd[1] * (s + g) + s / 2;
  const tile = (c, r) => {
    const x = x0 + c * (s + g), y = y0 + r * (s + g);
    return `<rect x="${x + 3}" y="${y + 7}" width="${s}" height="${s}" rx="11" fill="#3a0d2e"/><rect x="${x}" y="${y}" width="${s}" height="${s}" rx="11" fill="url(#tint-face)"/><path d="M${x + 11},${y + 3.5} h${s - 22}" stroke="#fff1d0" stroke-width="1.6" stroke-linecap="round" opacity=".55"/>`;
  };
  return `<defs>
<radialGradient id="tint-sky" cx="58%" cy="36%" r="90%"><stop offset="0" stop-color="#7a2a9c"/><stop offset=".45" stop-color="#3a1160"/><stop offset="1" stop-color="#0d0420"/></radialGradient>
<linearGradient id="tint-face" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffb44d"/><stop offset=".55" stop-color="#ff8a2a"/><stop offset="1" stop-color="#e2581c"/></linearGradient>
<linearGradient id="tint-odd" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fffbe6"/><stop offset=".5" stop-color="#ffe29a"/><stop offset="1" stop-color="#ffb85a"/></linearGradient>
<radialGradient id="tint-halo" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#fff3c2" stop-opacity=".95"/><stop offset=".35" stop-color="#ffc85e" stop-opacity=".45"/><stop offset="1" stop-color="#ff9a3d" stop-opacity="0"/></radialGradient>
<radialGradient id="tint-under" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#ff8a2a" stop-opacity=".5"/><stop offset="1" stop-color="#ff8a2a" stop-opacity="0"/></radialGradient>
<filter id="tint-blur" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="8"/></filter>
</defs>
<g id="tint-bg">
<rect width="300" height="400" fill="url(#tint-sky)"/>
<g fill="none" stroke="#e7b6ff" opacity=".13">${repeat(7, (i) => `<circle cx="${ox.toFixed(0)}" cy="${oy.toFixed(0)}" r="${70 + i * 38}" stroke-width="${i % 2 ? 0.7 : 1.2}"/>`)}</g>
${repeat(34, () => `<circle cx="${(rnd() * 300).toFixed(0)}" cy="${(rnd() * 400).toFixed(0)}" r="${(rnd() * 1.3 + 0.3).toFixed(1)}" fill="#ffe2f7" opacity="${(rnd() * 0.5 + 0.1).toFixed(2)}"/>`)}
</g>
<g id="tint-mid" transform="rotate(-9 150 178)">
<rect x="${x0 - 2}" y="${y0 + 20}" width="${n * (s + g) - g + 16}" height="${n * (s + g) - g + 6}" rx="24" fill="#07020f" opacity=".7" filter="url(#tint-blur)"/>
<ellipse cx="150" cy="178" rx="170" ry="150" fill="url(#tint-under)"/>
${repeat(n * n, (i) => (i % n === odd[0] && Math.floor(i / n) === odd[1] ? `<rect x="${ox - s / 2 + 2}" y="${oy - s / 2 + 3}" width="${s - 4}" height="${s - 4}" rx="10" fill="#1c0520"/>` : tile(i % n, Math.floor(i / n))))}
</g>
<g id="tint-hero" transform="rotate(-9 150 178)">
<circle cx="${ox}" cy="${oy}" r="88" fill="url(#tint-halo)"/>
<g fill="none" stroke="#fff3c2">${repeat(3, (i) => `<rect x="${ox - 38 - i * 13}" y="${oy - 45 - i * 13}" width="${76 + i * 26}" height="${76 + i * 26}" rx="${17 + i * 6}" stroke-width="${2 - i * 0.6}" opacity="${0.6 - i * 0.18}"/>`)}</g>
<g transform="translate(${ox} ${oy - 7}) rotate(7) scale(1.26)">
<rect x="${-s / 2 + 5}" y="${-s / 2 + 12}" width="${s}" height="${s}" rx="11" fill="#12030f" opacity=".55" filter="url(#tint-blur)"/>
<rect x="${-s / 2 + 2.5}" y="${-s / 2 + 6}" width="${s}" height="${s}" rx="11" fill="#b8641c"/>
<rect x="${-s / 2}" y="${-s / 2}" width="${s}" height="${s}" rx="11" fill="url(#tint-odd)"/>
<rect x="${-s / 2 + 1}" y="${-s / 2 + 1}" width="${s - 2}" height="${s - 2}" rx="10" fill="none" stroke="#fff" stroke-width="1.6" opacity=".9"/>
<path d="M${-s / 2 + 8},${-s / 2 + 22} q2,-14 16,-15" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".85"/>
</g>
${repeat(7, (i) => { const a = rnd() * 6.28, d = 66 + rnd() * 50; const x = ox + Math.cos(a) * d, y = oy + Math.sin(a) * d, q = 2 + rnd() * 3.5; return `<path d="M${x.toFixed(1)},${(y - q).toFixed(1)} L${(x + q * 0.3).toFixed(1)},${(y - q * 0.3).toFixed(1)} L${(x + q).toFixed(1)},${y.toFixed(1)} L${(x + q * 0.3).toFixed(1)},${(y + q * 0.3).toFixed(1)} L${x.toFixed(1)},${(y + q).toFixed(1)} L${(x - q * 0.3).toFixed(1)},${(y + q * 0.3).toFixed(1)} L${(x - q).toFixed(1)},${y.toFixed(1)} L${(x - q * 0.3).toFixed(1)},${(y - q * 0.3).toFixed(1)} Z" fill="#fff6d6" opacity="${(0.55 + rnd() * 0.4).toFixed(2)}"/>`; })}
</g>`;
};
