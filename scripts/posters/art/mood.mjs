/** Mood: one orb split down the middle, a blazing sun for bright and a cool moon for dark, with a three-note chord hanging on the line. */
export default ({ rnd, repeat }) => {
  const cx = 150, cy = 176, r = 88;
  return `<defs>
<linearGradient id="mood-sky" x1="0" y1="0" x2="1" y2=".25"><stop offset="0" stop-color="#e0457a"/><stop offset=".42" stop-color="#8a1c7c"/><stop offset=".56" stop-color="#2a1470"/><stop offset="1" stop-color="#0a0a36"/></linearGradient>
<radialGradient id="mood-shade" cx="50%" cy="42%" r="75%"><stop offset=".3" stop-color="#05021a" stop-opacity="0"/><stop offset="1" stop-color="#05021a" stop-opacity=".85"/></radialGradient>
<radialGradient id="mood-warm" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#ffd27a" stop-opacity=".8"/><stop offset=".5" stop-color="#ff7a8a" stop-opacity=".25"/><stop offset="1" stop-color="#ff7a8a" stop-opacity="0"/></radialGradient>
<radialGradient id="mood-cool" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#7df9ff" stop-opacity=".5"/><stop offset=".6" stop-color="#5a7aff" stop-opacity=".14"/><stop offset="1" stop-color="#5a7aff" stop-opacity="0"/></radialGradient>
<radialGradient id="mood-sun" cx="38%" cy="32%" r="80%"><stop offset="0" stop-color="#fffbe0"/><stop offset=".4" stop-color="#ffd257"/><stop offset="1" stop-color="#ff7a3c"/></radialGradient>
<radialGradient id="mood-moon" cx="72%" cy="34%" r="85%"><stop offset="0" stop-color="#e3ecff"/><stop offset=".35" stop-color="#8f9df0"/><stop offset="1" stop-color="#2a2580"/></radialGradient>
<linearGradient id="mood-note" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#ff9be8"/></linearGradient>
<clipPath id="mood-l"><rect x="0" y="0" width="${cx}" height="400"/></clipPath><clipPath id="mood-r"><rect x="${cx}" y="0" width="150" height="400"/></clipPath>
<filter id="mood-blur" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="9"/></filter>
</defs>
<g id="mood-bg">
<rect width="300" height="400" fill="url(#mood-sky)"/><rect width="300" height="400" fill="url(#mood-shade)"/>
<g stroke="#ffe0b0" stroke-linecap="round" opacity=".2">${repeat(12, (i) => { const a = Math.PI * (0.52 + i * 0.088); return `<path d="M${(cx + Math.cos(a) * 150).toFixed(0)},${(cy - Math.sin(a) * 150).toFixed(0)} L${(cx + Math.cos(a) * 330).toFixed(0)},${(cy - Math.sin(a) * 330).toFixed(0)}" stroke-width="${1 + (i % 3)}"/>`; })}</g>
${repeat(40, () => `<circle cx="${(158 + rnd() * 142).toFixed(0)}" cy="${(rnd() * 400).toFixed(0)}" r="${(rnd() * 1.3 + 0.3).toFixed(1)}" fill="#dfe6ff" opacity="${(rnd() * 0.6 + 0.12).toFixed(2)}"/>`)}
${repeat(10, () => `<circle cx="${(rnd() * 140).toFixed(0)}" cy="${(rnd() * 400).toFixed(0)}" r="${(rnd() * 1.6 + 0.5).toFixed(1)}" fill="#ffe9c0" opacity="${(rnd() * 0.4 + 0.1).toFixed(2)}"/>`)}
</g>
<g id="mood-mid" transform="rotate(9 ${cx} ${cy})">
<ellipse cx="150" cy="322" rx="104" ry="14" fill="#04010f" opacity=".5" transform="rotate(-9 150 176)"/>
<g clip-path="url(#mood-l)"><circle cx="${cx}" cy="${cy}" r="170" fill="url(#mood-warm)"/>
<g fill="#ffd257">${repeat(9, (i) => { const a = Math.PI * (0.56 + i * 0.11), c = Math.cos(a), s = Math.sin(a), l = i % 2 ? 34 : 22; return `<path d="M${(cx + c * (r + 10) - s * 7).toFixed(1)},${(cy - s * (r + 10) - c * 7).toFixed(1)} L${(cx + c * (r + 10 + l)).toFixed(1)},${(cy - s * (r + 10 + l)).toFixed(1)} L${(cx + c * (r + 10) + s * 7).toFixed(1)},${(cy - s * (r + 10) + c * 7).toFixed(1)} Z" opacity="${i % 2 ? 1 : 0.8}"/>`; })}</g></g>
<g clip-path="url(#mood-r)"><circle cx="${cx}" cy="${cy}" r="160" fill="url(#mood-cool)"/>
<g fill="none" stroke="#a9b8ff">${repeat(3, (i) => `<circle cx="${cx}" cy="${cy}" r="${r + 16 + i * 17}" stroke-width="1.2" opacity="${0.4 - i * 0.11}"/>`)}</g></g>
</g>
<g id="mood-hero" transform="rotate(9 ${cx} ${cy})">
<circle cx="${cx + 5}" cy="${cy + 8}" r="${r}" fill="#04010f" opacity=".45"/>
<g clip-path="url(#mood-l)"><circle cx="${cx}" cy="${cy}" r="${r}" fill="url(#mood-sun)"/>
<path d="M${cx - 62},${cy - 44} a76,76 0 0 1 50,-32" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".8"/>
<circle cx="${cx}" cy="${cy}" r="${r - 1}" fill="none" stroke="#fff3c0" stroke-width="2" opacity=".9"/></g>
<g clip-path="url(#mood-r)"><circle cx="${cx}" cy="${cy}" r="${r}" fill="url(#mood-moon)"/>
<circle cx="${cx - 34}" cy="${cy + 6}" r="${r + 4}" fill="#120c4a" opacity=".78"/>
<g fill="#1c1766" opacity=".55"><circle cx="202" cy="140" r="9"/><circle cx="218" cy="186" r="13"/><circle cx="196" cy="226" r="7"/><circle cx="226" cy="150" r="4"/></g>
<path d="M${cx + 28},${cy - 82} a${r},${r} 0 0 1 28,150" fill="none" stroke="#f2f6ff" stroke-width="2.4" stroke-linecap="round" opacity=".95"/>
${repeat(7, () => `<circle cx="${(158 + rnd() * 40).toFixed(0)}" cy="${(120 + rnd() * 110).toFixed(0)}" r="${(rnd() * 1.2 + 0.5).toFixed(1)}" fill="#fff" opacity=".7"/>`)}</g>
<path d="M${cx},${cy - r - 26} V${cy + r + 26}" stroke="#fff" stroke-width="7" opacity=".35" filter="url(#mood-blur)"/>
<path d="M${cx},${cy - r - 22} V${cy + r + 22}" stroke="#fff" stroke-width="2" stroke-linecap="round"/>
<g transform="rotate(-9 ${cx} ${cy})">
<path d="M167,96 V226" stroke="#3a0f5c" stroke-width="6" stroke-linecap="round" opacity=".5" transform="translate(3 4)"/>
${repeat(3, (i) => `<ellipse cx="${153 + (i % 2) * 2}" cy="${232 - i * 34 + 5}" rx="17" ry="12" fill="#1a063a" opacity=".5" transform="rotate(-20 153 ${232 - i * 34 + 5})"/>`)}
<path d="M167,94 V228" stroke="#fff" stroke-width="5.5" stroke-linecap="round"/>
${repeat(3, (i) => { const y = 232 - i * 34; return `<ellipse cx="151" cy="${y}" rx="17" ry="12" fill="url(#mood-note)" stroke="#fff" stroke-width="1.6" transform="rotate(-20 151 ${y})"/><ellipse cx="144" cy="${y - 5}" rx="6" ry="2.6" fill="#fff" opacity=".9" transform="rotate(-20 144 ${y - 5})"/>`; })}
</g>
</g>`;
};
