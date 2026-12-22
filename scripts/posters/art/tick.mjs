/** Tick: a steel stopwatch just clicked into motion; the face is going dark behind the hand. */
export default ({ rnd, repeat }) => {
  const cx = 150, cy = 204, r = 90, rad = Math.PI / 180, hand = -32;
  const pt = (deg, q) => `${(cx + Math.cos(deg * rad) * q).toFixed(1)},${(cy + Math.sin(deg * rad) * q).toFixed(1)}`;
  const dash = (q, n, w) => `${w} ${((q * 2 * Math.PI) / n - w).toFixed(3)}`;
  return `<defs>
<radialGradient id="tick-sky" cx="44%" cy="40%" r="92%"><stop offset="0" stop-color="#4658b8"/><stop offset=".45" stop-color="#1c2460"/><stop offset="1" stop-color="#05071c"/></radialGradient>
<radialGradient id="tick-halo"><stop offset="0" stop-color="#ffb36a" stop-opacity=".55"/><stop offset=".55" stop-color="#ff8a3a" stop-opacity=".16"/><stop offset="1" stop-color="#ff8a3a" stop-opacity="0"/></radialGradient>
<linearGradient id="tick-steel" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".3" stop-color="#b9c6e8"/><stop offset=".62" stop-color="#55628f"/><stop offset="1" stop-color="#1a1f40"/></linearGradient>
<linearGradient id="tick-steel2" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#e9efff"/><stop offset=".45" stop-color="#8f9cc6"/><stop offset="1" stop-color="#2a3160"/></linearGradient>
<radialGradient id="tick-face" cx="36%" cy="26%" r="95%"><stop offset="0" stop-color="#2b3470"/><stop offset=".6" stop-color="#10143a"/><stop offset="1" stop-color="#05061a"/></radialGradient>
<radialGradient id="tick-sweep" gradientUnits="userSpaceOnUse" cx="${cx}" cy="${cy}" r="${r - 14}"><stop offset="0" stop-color="#ff9a3a" stop-opacity=".1"/><stop offset="1" stop-color="#ffb35a" stop-opacity=".75"/></radialGradient>
<linearGradient id="tick-hand" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff3d6"/><stop offset="1" stop-color="#ff8a2e"/></linearGradient>
<filter id="tick-blur" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="8"/></filter>
</defs>
<g id="tick-bg">
<rect width="300" height="400" fill="url(#tick-sky)"/>
<g fill="none" stroke="#b9c6ff" opacity=".14"><circle cx="${cx}" cy="${cy}" r="136" stroke-width=".8"/><circle cx="${cx}" cy="${cy}" r="170" stroke-width="10" stroke-dasharray="${dash(170, 60, 1)}"/><circle cx="${cx}" cy="${cy}" r="206" stroke-width=".8"/><circle cx="${cx}" cy="${cy}" r="250" stroke-width="16" stroke-dasharray="${dash(250, 60, 1.2)}"/></g>
${repeat(30, () => `<circle cx="${(rnd() * 300).toFixed(0)}" cy="${(rnd() * 400).toFixed(0)}" r="${(rnd() * 1.2 + 0.3).toFixed(1)}" fill="#dfe6ff" opacity="${(rnd() * 0.45 + 0.08).toFixed(2)}"/>`)}
</g>
<g id="tick-mid">
<ellipse cx="156" cy="336" rx="100" ry="13" fill="#02030c" opacity=".6"/>
<circle cx="170" cy="170" r="150" fill="url(#tick-halo)"/>
<g stroke="#fff1d8" stroke-linecap="round" stroke-width="2.4">${repeat(7, (i) => { const a = -150 + i * 20; const x = 132, y = 74; const c = Math.cos(a * rad), s = Math.sin(a * rad); return `<path d="M${(x + c * 22).toFixed(0)},${(y + s * 18).toFixed(0)} L${(x + c * (32 + (i % 2) * 9)).toFixed(0)},${(y + s * (27 + (i % 2) * 8)).toFixed(0)}" opacity="${i % 2 ? 0.9 : 0.5}"/>`; })}</g>
</g>
<g id="tick-hero" transform="rotate(-9 150 204)">
<circle cx="${cx + 5}" cy="${cy + 9}" r="${r + 16}" fill="#02030c" opacity=".6" filter="url(#tick-blur)"/>
<g transform="rotate(40 ${cx} ${cy})"><rect x="${cx - 9}" y="${cy - r - 30}" width="18" height="22" rx="4" fill="url(#tick-steel2)"/></g>
<rect x="${cx - 7}" y="${cy - r - 26}" width="14" height="16" fill="url(#tick-steel2)"/>
<rect x="${cx - 17}" y="${cy - r - 40}" width="34" height="19" rx="5" fill="url(#tick-steel2)" stroke="#12163a" stroke-width="1"/>
<path d="M${cx - 10},${cy - r - 38} v15 M${cx - 4},${cy - r - 38} v15 M${cx + 2},${cy - r - 38} v15 M${cx + 8},${cy - r - 38} v15" stroke="#12163a" stroke-width="1.2" opacity=".5"/>
<rect x="${cx - 14}" y="${cy - r - 39}" width="22" height="2" rx="1" fill="#fff" opacity=".8"/>
<circle cx="${cx}" cy="${cy}" r="${r + 15}" fill="url(#tick-steel)"/>
<circle cx="${cx}" cy="${cy}" r="${r + 8}" fill="#0b0e2a"/>
<circle cx="${cx}" cy="${cy}" r="${r + 5}" fill="url(#tick-face)"/>
<path d="M${pt(196, r + 11.5)} A${r + 11.5},${r + 11.5} 0 0 1 ${pt(268, r + 11.5)}" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".85"/>
<circle cx="${cx}" cy="${cy}" r="${r - 6}" fill="none" stroke="#c9d3ff" stroke-width="6" stroke-dasharray="${dash(r - 6, 60, 1)}" opacity=".3" transform="rotate(-90.3 ${cx} ${cy})"/>
<circle cx="${cx}" cy="${cy}" r="${r - 8}" fill="none" stroke="#e6ebff" stroke-width="11" stroke-dasharray="${dash(r - 8, 12, 2.4)}" opacity=".55" transform="rotate(-90.8 ${cx} ${cy})"/>
<path d="M${cx},${cy} L${pt(-90, r - 14)} A${r - 14},${r - 14} 0 0 1 ${pt(hand, r - 14)} Z" fill="url(#tick-sweep)"/>
<path d="M${pt(-90, r - 2)} A${r - 2},${r - 2} 0 0 1 ${pt(hand, r - 2)}" fill="none" stroke="#ffc978" stroke-width="5" stroke-linecap="round"/>
<path d="M${pt(-90, r - 2)} A${r - 2},${r - 2} 0 0 1 ${pt(hand, r - 2)}" fill="none" stroke="#ff9a3a" stroke-width="14" stroke-linecap="round" opacity=".5" filter="url(#tick-blur)"/>
<rect x="${cx - 37}" y="${cy + 26}" width="74" height="30" rx="7" fill="#03040f" stroke="#39427c" stroke-width="1.4"/>
<text x="${cx}" y="${cy + 49}" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-weight="900" font-size="22" fill="#6f7bc0" opacity=".8">?.??</text>
<rect x="${cx - 33}" y="${cy + 29}" width="66" height="9" rx="4" fill="#fff" opacity=".06"/>
${repeat(4, (i) => `<path d="M${cx},${cy} L${pt(hand - 7 - i * 7, r - 20)}" stroke="#ffd9a0" stroke-width="4" stroke-linecap="round" opacity="${(0.2 - i * 0.045).toFixed(2)}"/>`)}
<path d="M${pt(hand + 90, 5)} L${pt(hand, r - 14)} L${pt(hand - 90, 5)} L${pt(hand + 180, 20)} Z" fill="#03040f" opacity=".5" transform="translate(3 6)"/>
<path d="M${pt(hand + 90, 5)} L${pt(hand, r - 14)} L${pt(hand - 90, 5)} L${pt(hand + 180, 20)} Z" fill="url(#tick-hand)"/>
<circle cx="${cx}" cy="${cy}" r="10" fill="url(#tick-steel)" stroke="#12163a" stroke-width="1.5"/><circle cx="${cx - 3}" cy="${cy - 3}" r="2.6" fill="#fff"/>
<path d="M${pt(205, r - 22)} A${r - 22},${r - 22} 0 0 1 ${pt(250, r - 22)}" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" opacity=".07"/>
</g>`;
};
