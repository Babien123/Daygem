/** Coil: a ribbon of light wound into a tight square spiral, its burning head about to take the gem at the centre. */
export default ({ rnd, repeat }) => {
  const body = "M66,420 V94 H234 V262 H122 V150 H180 V178";
  return `<defs>
<radialGradient id="coil-sky" cx="52%" cy="44%" r="85%"><stop offset="0" stop-color="#5b2a86"/><stop offset=".5" stop-color="#2a1050"/><stop offset="1" stop-color="#0b0418"/></radialGradient>
<linearGradient id="coil-rib" x1="60" y1="400" x2="240" y2="90" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#ff5a3c"/><stop offset=".45" stop-color="#ff9a2e"/><stop offset=".8" stop-color="#ffd84d"/><stop offset="1" stop-color="#fff3a0"/></linearGradient>
<radialGradient id="coil-halo" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#fffbe0" stop-opacity=".95"/><stop offset=".3" stop-color="#ffd84d" stop-opacity=".5"/><stop offset="1" stop-color="#ff9a2e" stop-opacity="0"/></radialGradient>
<radialGradient id="coil-gemglow" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#7dfff0" stop-opacity=".85"/><stop offset="1" stop-color="#2be0d0" stop-opacity="0"/></radialGradient>
<linearGradient id="coil-wall" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#d7b8ff"/><stop offset=".5" stop-color="#7a4fd0"/><stop offset="1" stop-color="#2a1260"/></linearGradient>
<filter id="coil-blur" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="8"/></filter>
</defs>
<g id="coil-bg">
<rect width="300" height="400" fill="url(#coil-sky)"/>
<g stroke="#c9a8ff" opacity=".13">${repeat(11, (i) => `<path d="M${10 + i * 28},0 V400"/>`)}${repeat(15, (i) => `<path d="M0,${10 + i * 28} H300"/>`)}</g>
${repeat(40, () => `<rect x="${(10 + Math.floor(rnd() * 10) * 28 + 1).toFixed(0)}" y="${(10 + Math.floor(rnd() * 14) * 28 + 1).toFixed(0)}" width="26" height="26" fill="#b98cff" opacity="${(rnd() * 0.07 + 0.02).toFixed(2)}"/>`)}
${repeat(24, () => `<circle cx="${(rnd() * 300).toFixed(0)}" cy="${(rnd() * 400).toFixed(0)}" r="${(rnd() * 1.2 + 0.3).toFixed(1)}" fill="#f0e2ff" opacity="${(rnd() * 0.5 + 0.1).toFixed(2)}"/>`)}
</g>
<g id="coil-mid">
<rect x="24" y="40" width="252" height="400" rx="16" fill="none" stroke="#0b0418" stroke-width="10" opacity=".5" transform="translate(3 5)"/>
<rect x="24" y="40" width="252" height="400" rx="16" fill="none" stroke="url(#coil-wall)" stroke-width="6"/>
<path d="M40,43 H200" stroke="#fff" stroke-width="1.4" stroke-linecap="round" opacity=".7"/>
<path d="${body}" fill="none" stroke="#ff9a2e" stroke-width="44" stroke-linejoin="round" stroke-linecap="round" opacity=".33" filter="url(#coil-blur)"/>
<circle cx="180" cy="222" r="44" fill="url(#coil-gemglow)"/>
</g>
<g id="coil-hero">
<g fill="none" stroke-linejoin="round" stroke-linecap="round">
<path d="${body}" stroke="#12041c" stroke-width="22" opacity=".55" transform="translate(4 7)"/>
<path d="${body}" stroke="#7a1d10" stroke-width="24"/>
<path d="${body}" stroke="url(#coil-rib)" stroke-width="20"/>
<path d="${body}" stroke="#fff" stroke-width="3" opacity=".55" transform="translate(-5 -5)" stroke-dasharray="150 14"/>
<path d="${body}" stroke="#7a1d10" stroke-width="1.6" opacity=".3" stroke-dasharray="1.6 26.4"/>
</g>
<g transform="translate(180 222)"><path d="M0,-17 L15,-4 L0,18 L-15,-4Z" fill="#17b8ad"/><path d="M0,-17 L-15,-4 L0,0Z" fill="#d4fffa"/><path d="M0,-17 L15,-4 L0,0Z" fill="#5ff0e2"/><path d="M15,-4 L0,0 L0,18Z" fill="#0b7f86"/><path d="M0,-17 L15,-4 L0,18 L-15,-4Z" fill="none" stroke="#fff" stroke-width="1.1" opacity=".8"/><circle cx="-5" cy="-7" r="2.2" fill="#fff"/></g>
<g stroke="#d4fffa" stroke-linecap="round" stroke-width="1.8">${repeat(8, (i) => { const a = i * Math.PI / 4 + 0.4; return `<path d="M${(180 + Math.cos(a) * 25).toFixed(1)},${(222 + Math.sin(a) * 25).toFixed(1)} L${(180 + Math.cos(a) * (31 + (i % 2) * 5)).toFixed(1)},${(222 + Math.sin(a) * (31 + (i % 2) * 5)).toFixed(1)}" opacity=".8"/>`; })}</g>
<circle cx="180" cy="180" r="50" fill="url(#coil-halo)"/>
<circle cx="180" cy="180" r="13" fill="#fff8d6"/>
<circle cx="180" cy="180" r="13" fill="none" stroke="#fff" stroke-width="2"/>
<circle cx="176" cy="175" r="4" fill="#fff"/>
${repeat(10, () => `<circle cx="${(180 + (rnd() - 0.5) * 70).toFixed(0)}" cy="${(160 + (rnd() - 0.5) * 60).toFixed(0)}" r="${(rnd() * 1.8 + 0.7).toFixed(1)}" fill="#fff3a0" opacity="${(rnd() * 0.6 + 0.3).toFixed(2)}"/>`)}
</g>`;
};
