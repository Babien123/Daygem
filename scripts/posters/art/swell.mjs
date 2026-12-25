/** Swell: a gold disc swelling to twice the area of the white square beside it. */
export default ({ rnd, repeat }) => {
  const cx = 182, cy = 152, r = 70, rad = Math.PI / 180;
  const pt = (deg, q) => `${(cx + Math.cos(deg * rad) * q).toFixed(1)},${(cy + Math.sin(deg * rad) * q).toFixed(1)}`;
  return `<defs>
<radialGradient id="swell-sky" cx="60%" cy="38%" r="95%"><stop offset="0" stop-color="#1f8a5c"/><stop offset=".45" stop-color="#0c4a36"/><stop offset="1" stop-color="#021410"/></radialGradient>
<radialGradient id="swell-halo"><stop offset="0" stop-color="#ffe08a" stop-opacity=".0"/><stop offset=".42" stop-color="#ffd25a" stop-opacity=".55"/><stop offset="1" stop-color="#ffd25a" stop-opacity="0"/></radialGradient>
<radialGradient id="swell-gold" cx="32%" cy="26%" r="90%"><stop offset="0" stop-color="#fffbe0"/><stop offset=".3" stop-color="#ffd45a"/><stop offset=".75" stop-color="#f09a1e"/><stop offset="1" stop-color="#a04e08"/></radialGradient>
<linearGradient id="swell-white" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".6" stop-color="#e4efe8"/><stop offset="1" stop-color="#9fbcae"/></linearGradient>
<filter id="swell-blur" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="8"/></filter>
</defs>
<g id="swell-bg">
<rect width="300" height="400" fill="url(#swell-sky)"/>
<g stroke="#a8ffd8" stroke-width=".7" opacity=".1">${repeat(11, (i) => `<path d="M${i * 30},0 V400"/>`)}${repeat(14, (i) => `<path d="M0,${i * 30 + 2} H300"/>`)}</g>
<g fill="none" stroke="#ffe9a0" stroke-width=".9" opacity=".16">${repeat(6, (i) => `<circle cx="${cx}" cy="${cy}" r="${r + 62 + i * 34}"/>`)}</g>
${repeat(30, () => `<circle cx="${(rnd() * 300).toFixed(0)}" cy="${(rnd() * 400).toFixed(0)}" r="${(rnd() * 1.2 + 0.3).toFixed(1)}" fill="#e0fff0" opacity="${(rnd() * 0.45 + 0.08).toFixed(2)}"/>`)}
</g>
<g id="swell-mid">
<ellipse cx="150" cy="330" rx="112" ry="12" fill="#010806" opacity=".55"/>
<circle cx="${cx}" cy="${cy}" r="${r + 80}" fill="url(#swell-halo)"/>
<g fill="none" stroke="#ffe9a0"><circle cx="${cx}" cy="${cy}" r="${r + 14}" stroke-width="2.4" opacity=".7"/><circle cx="${cx}" cy="${cy}" r="${r + 27}" stroke-width="1.6" opacity=".4"/><circle cx="${cx}" cy="${cy}" r="${r + 42}" stroke-width="1" opacity=".22"/></g>
<g stroke="#fff3c8" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" fill="none">${[-135, -45, 45].map((a) => `<path d="M${pt(a, r + 20)} L${pt(a, r + 40)} M${pt(a - 7, r + 31)} L${pt(a, r + 41)} L${pt(a + 7, r + 31)}"/>`).join("")}</g>
</g>
<g id="swell-hero">
<circle cx="${cx + 6}" cy="${cy + 10}" r="${r + 2}" fill="#010806" opacity=".6" filter="url(#swell-blur)"/>
<circle cx="${cx + 3}" cy="${cy + 5}" r="${r}" fill="#6a3004"/>
<circle cx="${cx}" cy="${cy}" r="${r}" fill="url(#swell-gold)"/>
<circle cx="${cx}" cy="${cy}" r="${(r * 0.707).toFixed(1)}" fill="none" stroke="#fff" stroke-width="2" stroke-dasharray="5 5" opacity=".8"/>
<circle cx="${cx}" cy="${cy}" r="${(r * 0.45).toFixed(1)}" fill="none" stroke="#fff" stroke-width="1.4" stroke-dasharray="3 5" opacity=".4"/>
<path d="M${pt(196, r - 3.5)} A${r - 3.5},${r - 3.5} 0 0 1 ${pt(268, r - 3.5)}" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" opacity=".9"/>
<ellipse cx="${cx - 28}" cy="${cy - 34}" rx="22" ry="11" fill="#fff" opacity=".35" transform="rotate(-38 ${cx - 28} ${cy - 34})"/>
<text x="${cx + 2}" y="${cy + 17}" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-weight="900" font-size="46" fill="#7a3a04" opacity=".9">2×</text>
<rect x="38" y="204" width="88" height="88" rx="5" fill="#010806" opacity=".6" filter="url(#swell-blur)"/>
<rect x="33" y="199" width="88" height="88" rx="5" fill="#4a6a5c"/>
<rect x="28" y="192" width="88" height="88" rx="5" fill="url(#swell-white)"/>
<path d="M31,275 V198 a3,3 0 0 1 3,-3 H110" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round"/>
<text x="72" y="252" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-weight="900" font-size="40" fill="#0c4a36" opacity=".85">1×</text>
<g fill="#fff3c8">${repeat(10, (i) => `<circle cx="${pt(i * 36 + 10, r + 8 + rnd() * 40).split(",").join('" cy="')}" r="${(rnd() * 1.8 + 0.8).toFixed(1)}" opacity="${(rnd() * 0.5 + 0.4).toFixed(2)}"/>`)}</g>
</g>`;
};
