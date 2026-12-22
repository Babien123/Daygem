/** Earlier: a brass hourglass mid-pour between two moments in history, on a clock dial that runs backwards. */
export default ({ rnd, repeat }) => {
  const cx = 150, cy = 178;
  const pt = (deg, rad) => `${(cx + Math.cos((deg * Math.PI) / 180) * rad).toFixed(1)},${(cy + Math.sin((deg * Math.PI) / 180) * rad).toFixed(1)}`;
  const glass = "M98,84 C98,138 143,158 143,178 C143,198 98,218 98,272 L202,272 C202,218 157,198 157,178 C157,158 202,138 202,84 Z";
  const cap = (y, flip) => `<rect x="80" y="${y}" width="140" height="15" rx="6" fill="url(#earlier-brass)"/><rect x="88" y="${flip ? y - 5 : y + 15}" width="124" height="5" rx="2" fill="#7a4a12"/><rect x="86" y="${y + 2}" width="128" height="2" rx="1" fill="#fff6d8" opacity=".8"/>`;
  return `<defs>
<radialGradient id="earlier-sky" cx="50%" cy="42%" r="85%"><stop offset="0" stop-color="#5a3fc4"/><stop offset=".45" stop-color="#2a1a78"/><stop offset="1" stop-color="#090524"/></radialGradient>
<radialGradient id="earlier-halo" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#ffd27a" stop-opacity=".75"/><stop offset=".45" stop-color="#ff9a4a" stop-opacity=".25"/><stop offset="1" stop-color="#ff9a4a" stop-opacity="0"/></radialGradient>
<linearGradient id="earlier-brass" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff1b8"/><stop offset=".4" stop-color="#f0b040"/><stop offset="1" stop-color="#8a4f12"/></linearGradient>
<linearGradient id="earlier-glass" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#d9e8ff" stop-opacity=".5"/><stop offset=".35" stop-color="#8fa8ff" stop-opacity=".16"/><stop offset="1" stop-color="#1c1460" stop-opacity=".5"/></linearGradient>
<linearGradient id="earlier-sand" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff3b0"/><stop offset=".5" stop-color="#ffb93c"/><stop offset="1" stop-color="#d96a14"/></linearGradient>
<linearGradient id="earlier-card" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#5d6fe0"/><stop offset="1" stop-color="#1a1660"/></linearGradient>
<linearGradient id="earlier-card2" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e0689a"/><stop offset="1" stop-color="#4a1458"/></linearGradient>
<clipPath id="earlier-clip"><path d="${glass}"/></clipPath>
<filter id="earlier-blur" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="8"/></filter>
</defs>
<g id="earlier-bg">
<rect width="300" height="400" fill="url(#earlier-sky)"/>
${repeat(22, () => `<circle cx="${(rnd() * 300).toFixed(0)}" cy="${(rnd() * 400).toFixed(0)}" r="${(rnd() * 1.1 + 0.3).toFixed(1)}" fill="#e6dcff" opacity="${(rnd() * 0.5 + 0.1).toFixed(2)}"/>`)}
<circle cx="${cx}" cy="${cy}" r="138" fill="none" stroke="#b8a8ff" stroke-width="1" opacity=".3"/>
<circle cx="${cx}" cy="${cy}" r="118" fill="none" stroke="#b8a8ff" stroke-width=".6" opacity=".22"/>
<g stroke="#d6caff" stroke-linecap="round">${repeat(12, (i) => `<path d="M${pt(i * 30, 126)} L${pt(i * 30, 138)}" stroke-width="2" opacity=".6"/>`)}</g>
<circle cx="${cx}" cy="${cy}" r="135" fill="none" stroke="#d6caff" stroke-width="6" stroke-dasharray=".8 13.34" opacity=".3"/>
${repeat(9, (i) => `<path d="M${pt(-40 - i * 13, 150)} A150,150 0 0 0 ${pt(-53 - i * 13, 150)}" fill="none" stroke="#ffd27a" stroke-width="${(5 - i * 0.45).toFixed(1)}" stroke-linecap="round" opacity="${(0.8 - i * 0.085).toFixed(2)}"/>`)}
<path d="M${pt(-164, 150)} l13,-4 -6,13Z" fill="#ffd27a" opacity=".5"/>
</g>
<g id="earlier-mid">
<ellipse cx="152" cy="316" rx="104" ry="14" fill="#04020f" opacity=".65"/>
<circle cx="${cx}" cy="${cy}" r="140" fill="url(#earlier-halo)"/>
<g transform="translate(52 128) rotate(-13)"><rect x="-33" y="-44" width="66" height="88" rx="9" fill="#05031a" opacity=".5" transform="translate(4 6)"/><rect x="-33" y="-44" width="66" height="88" rx="9" fill="url(#earlier-card)" stroke="#aab6ff" stroke-width="1.5"/>
<path d="M-22,20 L0,-16 L22,20Z" fill="#ffd98a"/><path d="M0,-16 L22,20 L6,20Z" fill="#b8742a"/><path d="M-26,20 h52" stroke="#fff1c9" stroke-width="2" stroke-linecap="round"/><circle cx="16" cy="-26" r="6" fill="#fff1c9" opacity=".9"/></g>
<g transform="translate(250 226) rotate(12)"><rect x="-33" y="-44" width="66" height="88" rx="9" fill="#05031a" opacity=".5" transform="translate(4 6)"/><rect x="-33" y="-44" width="66" height="88" rx="9" fill="url(#earlier-card2)" stroke="#ffc0dc" stroke-width="1.5"/>
<path d="M0,-28 C12,-14 12,6 8,16 L-8,16 C-12,6 -12,-14 0,-28Z" fill="#fff"/><path d="M-8,6 L-18,22 L-8,16Z M8,6 L18,22 L8,16Z" fill="#ffd0e0"/><circle cx="0" cy="-6" r="4.5" fill="#4a1458"/><path d="M-5,18 L0,34 L5,18Z" fill="#ffd27a"/></g>
</g>
<g id="earlier-hero" transform="rotate(7 150 178)">
<rect x="86" y="80" width="6" height="196" rx="3" fill="url(#earlier-brass)"/><rect x="208" y="80" width="6" height="196" rx="3" fill="#8a4f12"/><rect x="209" y="80" width="1.6" height="196" fill="#ffd98a" opacity=".7"/>
<path d="${glass}" fill="#150d4a" opacity=".55"/>
<g clip-path="url(#earlier-clip)">
<path d="M90,128 Q150,146 210,128 L210,180 L90,180Z" fill="url(#earlier-sand)"/>
<path d="M90,128 Q150,146 210,128" fill="none" stroke="#fffbe0" stroke-width="2" opacity=".8"/>
<path d="M90,274 L90,262 Q124,256 150,222 Q176,256 210,262 L210,274Z" fill="url(#earlier-sand)"/>
<path d="M104,259 Q128,252 150,222" fill="none" stroke="#fffbe0" stroke-width="1.6" opacity=".8"/>
<rect x="148.6" y="176" width="2.8" height="52" fill="#ffe9a0"/>
${repeat(14, () => `<circle cx="${(150 + (rnd() - 0.5) * 34).toFixed(1)}" cy="${(206 + rnd() * 26).toFixed(1)}" r="${(rnd() * 1 + 0.5).toFixed(1)}" fill="#fff0b0" opacity="${(rnd() * 0.6 + 0.3).toFixed(2)}"/>`)}
</g>
<path d="M150,176 v54" stroke="#ffcf6a" stroke-width="9" opacity=".35" filter="url(#earlier-blur)"/>
<path d="${glass}" fill="url(#earlier-glass)" stroke="#e8f0ff" stroke-width="1.8" stroke-opacity=".75"/>
<path d="M107,92 C108,128 128,148 139,164" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".6"/>
<path d="M107,262 C109,238 122,218 136,202" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".4"/>
<path d="M193,96 C192,120 180,140 166,158" fill="none" stroke="#fff" stroke-width="1.4" stroke-linecap="round" opacity=".35"/>
${cap(68, false)}${cap(272, true)}
<circle cx="118" cy="104" r="2.6" fill="#fff"/>
</g>`;
};
