/** Dead On: a sweep of light comes round to the mark as the 5.00 readout dissolves. */
export default ({ rnd, repeat }) => {
  const cx = 150, cy = 184, r = 96, rad = Math.PI / 180;
  const pt = (deg, q) => `${(cx + Math.cos(deg * rad) * q).toFixed(1)},${(cy + Math.sin(deg * rad) * q).toFixed(1)}`;
  const arc = (a0, a1, q) => `M${pt(a0, q)} A${q},${q} 0 ${a1 - a0 > 180 ? 1 : 0} 1 ${pt(a1, q)}`;
  const N = 22;
  return `<defs>
<radialGradient id="deadon-sky" cx="50%" cy="42%" r="88%"><stop offset="0" stop-color="#0f7d78"/><stop offset=".45" stop-color="#07403f"/><stop offset="1" stop-color="#01110f"/></radialGradient>
<radialGradient id="deadon-halo"><stop offset="0" stop-color="#ffd76a" stop-opacity=".0"/><stop offset=".6" stop-color="#ffc54a" stop-opacity=".34"/><stop offset="1" stop-color="#ffb43a" stop-opacity="0"/></radialGradient>
<radialGradient id="deadon-face" cx="36%" cy="26%" r="95%"><stop offset="0" stop-color="#17413f"/><stop offset=".6" stop-color="#082321"/><stop offset="1" stop-color="#020c0c"/></radialGradient>
<linearGradient id="deadon-rim" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#d9fff6"/><stop offset=".3" stop-color="#3fb7a6"/><stop offset="1" stop-color="#062b2a"/></linearGradient>
<radialGradient id="deadon-flare"><stop offset="0" stop-color="#fff" stop-opacity="1"/><stop offset=".25" stop-color="#fff0b0" stop-opacity=".8"/><stop offset="1" stop-color="#ffc54a" stop-opacity="0"/></radialGradient>
<linearGradient id="deadon-num" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#ffffff"/><stop offset=".42" stop-color="#fff6dc"/><stop offset=".8" stop-color="#ffe7a8" stop-opacity=".35"/><stop offset="1" stop-color="#ffe7a8" stop-opacity=".05"/></linearGradient>
<filter id="deadon-blur" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="8"/></filter>
</defs>
<g id="deadon-bg">
<rect width="300" height="400" fill="url(#deadon-sky)"/>
<circle cx="${cx}" cy="${cy}" r="216" fill="none" stroke="#a8fff0" stroke-width="168" stroke-dasharray=".8 ${(216 * 2 * Math.PI / 36 - 0.8).toFixed(2)}" opacity=".13"/>
<g fill="none" stroke="#a8fff0" stroke-width=".7" opacity=".12"><circle cx="${cx}" cy="${cy}" r="132"/><circle cx="${cx}" cy="${cy}" r="158"/><circle cx="${cx}" cy="${cy}" r="196"/></g>
${repeat(30, () => `<circle cx="${(rnd() * 300).toFixed(0)}" cy="${(rnd() * 400).toFixed(0)}" r="${(rnd() * 1.2 + 0.3).toFixed(1)}" fill="#d8fff6" opacity="${(rnd() * 0.4 + 0.08).toFixed(2)}"/>`)}
</g>
<g id="deadon-mid">
<ellipse cx="150" cy="332" rx="104" ry="13" fill="#000706" opacity=".6"/>
<circle cx="${cx}" cy="${cy}" r="150" fill="url(#deadon-halo)"/>
<circle cx="${cx + 4}" cy="${cy + 8}" r="${r + 18}" fill="#000807" opacity=".55" filter="url(#deadon-blur)"/>
<circle cx="${cx}" cy="${cy}" r="${r + 16}" fill="url(#deadon-rim)"/>
<circle cx="${cx}" cy="${cy}" r="${r + 10}" fill="url(#deadon-face)"/>
<path d="${arc(196, 262, r + 13)}" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round" opacity=".7"/>
<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="#041716" stroke-width="13"/>
<circle cx="${cx}" cy="${cy}" r="${r - 15}" fill="none" stroke="#bff5ea" stroke-width="4" stroke-dasharray=".9 ${((r - 15) * 2 * Math.PI / 60 - 0.9).toFixed(3)}" opacity=".4"/><circle cx="${cx}" cy="${cy}" r="${r - 17}" fill="none" stroke="#bff5ea" stroke-width="9" stroke-dasharray="1.8 ${((r - 17) * 2 * Math.PI / 12 - 1.8).toFixed(3)}" opacity=".7"/>
</g>
<g id="deadon-hero">
<path d="${arc(150, 268, r)}" fill="none" stroke="#ffb43a" stroke-width="26" stroke-linecap="round" opacity=".6" filter="url(#deadon-blur)"/>
<g fill="none" stroke-width="11">${repeat(N, (i) => { const a0 = -90 + (i * 358) / N, a1 = a0 + 358 / N + 0.8, t = i / (N - 1); return `<path d="${arc(a0, a1, r)}" stroke="${t > 0.8 ? "#fff0b8" : t > 0.5 ? "#ffcf5a" : "#ff9d2e"}" opacity="${(0.06 + 0.94 * t * t).toFixed(2)}"/>`; })}</g>
<path d="${arc(200, 268, r + 3)}" fill="none" stroke="#fff" stroke-width="1.6" stroke-linecap="round" opacity=".85"/>
<path d="M${cx - 9},${cy - r - 27} h18 l-9,13z" fill="#7dffc8" stroke="#eafff6" stroke-width="1.2" stroke-linejoin="round"/>
<circle cx="${cx - 2}" cy="${cy - r}" r="34" fill="url(#deadon-flare)"/>
<g stroke="#fff6d2" stroke-linecap="round" stroke-width="1.6">${repeat(8, (i) => { const a = -150 + i * 17 + rnd() * 8; const x = cx - 2, y = cy - r; const q0 = 14 + rnd() * 6, q1 = q0 + 8 + rnd() * 14; return `<path d="M${(x + Math.cos(a * rad) * q0).toFixed(1)},${(y + Math.sin(a * rad) * q0).toFixed(1)} L${(x + Math.cos(a * rad) * q1).toFixed(1)},${(y + Math.sin(a * rad) * q1).toFixed(1)}" opacity="${(rnd() * 0.5 + 0.45).toFixed(2)}"/>`; })}</g>
<circle cx="${cx - 2}" cy="${cy - r}" r="5" fill="#fff"/>
<text x="${cx + 3}" y="${cy + 24}" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-weight="900" font-size="62" letter-spacing="-2" fill="#000" opacity=".45">5.00</text>
<text x="${cx}" y="${cy + 20}" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-weight="900" font-size="62" letter-spacing="-2" fill="url(#deadon-num)">5.00</text>
${repeat(24, () => { const x = 168 + rnd() * 62, y = cy - 28 + rnd() * 52, s = rnd() * 3.4 + 1; return `<rect x="${x.toFixed(0)}" y="${(y - (x - 168) * 0.25).toFixed(0)}" width="${s.toFixed(1)}" height="${s.toFixed(1)}" fill="#fff1c4" opacity="${(0.85 - (x - 168) / 90).toFixed(2)}"/>`; })}
</g>`;
};
