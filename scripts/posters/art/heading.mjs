/** Heading: a brass compass, its needle swung to the north-east and locked on a far city with a beam of light. */
export default ({ rnd, repeat }) => {
  const cx = 146, cy = 192, R = 100, rad = Math.PI / 180, B = 48;
  const t = (b, l) => `${(cx + Math.sin(b * rad) * l).toFixed(1)},${(cy - Math.cos(b * rad) * l).toFixed(1)}`;
  const tx = cx + Math.sin(B * rad) * 150, ty = cy - Math.cos(B * rad) * 150;
  const needle = (b, len, w) => `M${t(b, len)} L${t(b + 90, w)} L${t(b - 90, w)}Z`;
  return `<defs>
<radialGradient id="heading-sky" cx="70%" cy="24%" r="100%"><stop offset="0" stop-color="#1f9a78"/><stop offset=".4" stop-color="#0c4a4c"/><stop offset="1" stop-color="#03121c"/></radialGradient>
<linearGradient id="heading-brass" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff4c9"/><stop offset=".3" stop-color="#f3c15a"/><stop offset=".65" stop-color="#b9772a"/><stop offset="1" stop-color="#5a300f"/></linearGradient>
<linearGradient id="heading-brass2" x1="1" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#ffe9a8"/><stop offset=".5" stop-color="#c48a35"/><stop offset="1" stop-color="#6b3c14"/></linearGradient>
<radialGradient id="heading-face" cx="36%" cy="28%" r="90%"><stop offset="0" stop-color="#1e4c58"/><stop offset=".6" stop-color="#0b2430"/><stop offset="1" stop-color="#040e16"/></radialGradient>
<linearGradient id="heading-red" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#c3272f"/><stop offset=".6" stop-color="#ff6a55"/><stop offset="1" stop-color="#ffd0b8"/></linearGradient>
<linearGradient id="heading-beam" gradientUnits="userSpaceOnUse" x1="${cx}" y1="${cy}" x2="${tx.toFixed(0)}" y2="${ty.toFixed(0)}"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".55" stop-color="#ffe9a8" stop-opacity=".9"/><stop offset="1" stop-color="#fff" stop-opacity="1"/></linearGradient>
<radialGradient id="heading-halo" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#fff3c4" stop-opacity=".95"/><stop offset=".4" stop-color="#ffc85a" stop-opacity=".35"/><stop offset="1" stop-color="#ffc85a" stop-opacity="0"/></radialGradient>
<filter id="heading-blur" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="10"/></filter>
</defs>
<g id="heading-bg">
<rect width="300" height="400" fill="url(#heading-sky)"/>
<g fill="none" stroke="#9af0d4" stroke-width="1">${repeat(7, (i) => `<path d="M-10,${30 + i * 58} q${70 + i * 6},${-34 + i * 9} 150,${-6 + i * 3} t170,${10 - i * 5}" opacity="${(0.07 + (i % 2) * 0.05).toFixed(2)}"/>`)}
${repeat(5, (i) => `<circle cx="${tx.toFixed(0)}" cy="${ty.toFixed(0)}" r="${20 + i * 30}" opacity="${(0.22 - i * 0.035).toFixed(2)}"/>`)}</g>
${repeat(30, () => `<circle cx="${(rnd() * 300).toFixed(0)}" cy="${(rnd() * 400).toFixed(0)}" r="${(rnd() * 1.2 + 0.3).toFixed(1)}" fill="#e6fff4" opacity="${(rnd() * 0.5 + 0.1).toFixed(2)}"/>`)}
</g>
<g id="heading-mid">
<ellipse cx="150" cy="328" rx="112" ry="14" fill="#01080c" opacity=".6"/>
<circle cx="${cx + 6}" cy="${cy + 12}" r="${R + 16}" fill="#010a0e" opacity=".6" filter="url(#heading-blur)"/>
<circle cx="${tx.toFixed(0)}" cy="${ty.toFixed(0)}" r="48" fill="url(#heading-halo)"/>
<circle cx="${cx}" cy="${cy + 5}" r="${R + 17}" fill="#3d1f08"/>
<circle cx="${cx}" cy="${cy}" r="${R + 17}" fill="url(#heading-brass)"/>
<circle cx="${cx}" cy="${cy}" r="${R + 8}" fill="url(#heading-brass2)"/>
<circle cx="${cx}" cy="${cy}" r="${R + 3}" fill="url(#heading-face)"/>
<path d="M${t(-80, R + 14)} A${R + 14},${R + 14} 0 0 1 ${t(-5, R + 14)}" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" opacity=".75"/>
<g stroke="#e9d9a8" stroke-linecap="round">${repeat(36, (i) => `<path d="M${t(i * 10, R - 4)} L${t(i * 10, R - (i % 9 ? (i % 3 ? 10 : 14) : 20))}" stroke-width="${i % 9 ? 1.2 : 2.6}" opacity="${i % 9 ? 0.45 : 0.95}"/>`)}</g>
<g fill="#e9d9a8" opacity=".16"><path d="${needle(0, R - 26, 12)}"/><path d="${needle(90, R - 26, 12)}"/><path d="${needle(180, R - 26, 12)}"/><path d="${needle(270, R - 26, 12)}"/><path d="${needle(45, R - 44, 9)}"/><path d="${needle(135, R - 44, 9)}"/><path d="${needle(225, R - 44, 9)}"/><path d="${needle(315, R - 44, 9)}"/></g>
<circle cx="${cx}" cy="${cy}" r="${R - 30}" fill="none" stroke="#e9d9a8" stroke-width="1" opacity=".25"/>
<text x="${cx}" y="${cy - R + 52}" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-weight="900" font-size="24" fill="#ff7a66">N</text>
</g>
<g id="heading-hero">
${repeat(5, (i) => `<path d="${needle(B - 10 - i * 10, R - 12, 10)}" fill="#ffd9a0" opacity="${(0.17 - i * 0.03).toFixed(2)}"/>`)}
<path d="M${t(B - 62, R - 34)} A${R - 34},${R - 34} 0 0 1 ${t(B - 8, R - 34)}" fill="none" stroke="#ffe9a8" stroke-width="2" stroke-dasharray="3 6" stroke-linecap="round" opacity=".7"/>
<path d="M${cx},${cy} L${tx.toFixed(1)},${ty.toFixed(1)}" stroke="#ffc85a" stroke-width="12" stroke-linecap="round" opacity=".16"/>
<path d="M${cx},${cy} L${tx.toFixed(1)},${ty.toFixed(1)}" stroke="url(#heading-beam)" stroke-width="2.6" stroke-linecap="round" stroke-dasharray="1 7"/>
<g transform="translate(4 7)" fill="#02080c" opacity=".5"><path d="${needle(B, R - 10, 13)}"/><path d="${needle(B + 180, R - 34, 13)}"/></g>
<path d="${needle(B + 180, R - 34, 13)}" fill="#dfe9ee"/><path d="M${t(B + 180, R - 34)} L${t(B + 90, 13)} L${cx},${cy}Z" fill="#8fa3ad"/>
<path d="${needle(B, R - 10, 13)}" fill="url(#heading-red)"/><path d="M${t(B, R - 10)} L${t(B + 90, 13)} L${cx},${cy}Z" fill="#8f1420" opacity=".75"/>
<path d="M${t(B, R - 12)} L${t(B - 90, 12)}" stroke="#fff" stroke-width="1.4" stroke-linecap="round" opacity=".8"/>
<circle cx="${cx}" cy="${cy}" r="12" fill="url(#heading-brass)" stroke="#3d1f08" stroke-width="1.5"/><circle cx="${cx - 3}" cy="${cy - 4}" r="3.4" fill="#fff" opacity=".85"/>
<circle cx="${tx.toFixed(1)}" cy="${ty.toFixed(1)}" r="15" fill="none" stroke="#fff3c4" stroke-width="1.6" opacity=".8"/>
<circle cx="${tx.toFixed(1)}" cy="${ty.toFixed(1)}" r="7.5" fill="#fff8dc" stroke="#ffc85a" stroke-width="2.5"/>
<g stroke="#fff8dc" stroke-linecap="round" stroke-width="2.2">${repeat(8, (i) => { const a = i * 45 + 22; return `<path d="M${(tx + Math.cos(a * rad) * 21).toFixed(1)},${(ty + Math.sin(a * rad) * 21).toFixed(1)} L${(tx + Math.cos(a * rad) * (27 + (i % 2) * 5)).toFixed(1)},${(ty + Math.sin(a * rad) * (27 + (i % 2) * 5)).toFixed(1)}" opacity="${i % 2 ? 0.9 : 0.55}"/>`; })}</g>
</g>`;
};
