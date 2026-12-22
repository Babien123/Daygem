/** Lantern: a lit lantern in a pitch-dark maze, its flame leaning toward glowing stairs; walls catch the light and fade to black. */
export default ({ rnd, repeat }) => {
  const walls = "M30,60 H130 V116 M30,60 V300 M86,116 V172 H30 M186,60 H270 V172 M186,116 H230 M230,116 V228 M86,228 V284 H186 V340 M30,340 H130 M270,228 V340 H230 M186,228 H230";
  return `<defs>
<radialGradient id="lantern-sky" cx="50%" cy="50%" r="80%"><stop offset="0" stop-color="#2a1608"/><stop offset=".5" stop-color="#100814"/><stop offset="1" stop-color="#040308"/></radialGradient>
<radialGradient id="lantern-pool" cx="150" cy="196" r="150" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#ffd27a" stop-opacity=".9"/><stop offset=".3" stop-color="#ff9a2e" stop-opacity=".5"/><stop offset=".7" stop-color="#c2531a" stop-opacity=".14"/><stop offset="1" stop-color="#c2531a" stop-opacity="0"/></radialGradient>
<radialGradient id="lantern-wall" cx="150" cy="196" r="190" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#fff3d0"/><stop offset=".35" stop-color="#f0b45a"/><stop offset=".7" stop-color="#6b4a8a"/><stop offset="1" stop-color="#241a40"/></radialGradient>
<linearGradient id="lantern-brass" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffe9b0"/><stop offset=".4" stop-color="#c98a2e"/><stop offset="1" stop-color="#4a2608"/></linearGradient>
<linearGradient id="lantern-glass" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff6d0" stop-opacity=".55"/><stop offset=".5" stop-color="#ffc24d" stop-opacity=".25"/><stop offset="1" stop-color="#ff8a2e" stop-opacity=".4"/></linearGradient>
<linearGradient id="lantern-flame" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#fff"/><stop offset=".4" stop-color="#ffe27a"/><stop offset="1" stop-color="#ff7a1c"/></linearGradient>
<radialGradient id="lantern-stair" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#7dffd6" stop-opacity=".7"/><stop offset="1" stop-color="#2fd9a6" stop-opacity="0"/></radialGradient>
<filter id="lantern-blur" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="7"/></filter>
</defs>
<g id="lantern-bg">
<rect width="300" height="400" fill="url(#lantern-sky)"/>
<rect width="300" height="400" fill="url(#lantern-pool)"/>
<g stroke="#ffcf8a" opacity=".12">${repeat(6, (i) => `<path d="M${30 + i * 48},0 V400"/>`)}${repeat(8, (i) => `<path d="M0,${4 + i * 56} H300"/>`)}</g>
${repeat(30, () => `<circle cx="${(rnd() * 300).toFixed(0)}" cy="${(rnd() * 400).toFixed(0)}" r="${(rnd() * 1.3 + 0.3).toFixed(1)}" fill="#ffe3b0" opacity="${(rnd() * 0.4 + 0.08).toFixed(2)}"/>`)}
</g>
<g id="lantern-mid">
<g fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="${walls}" stroke="#020104" stroke-width="13" opacity=".7" transform="translate(4 7)"/><path d="${walls}" stroke="url(#lantern-wall)" stroke-width="12"/><path d="${walls}" stroke="#fff" stroke-width="1.6" opacity=".3" transform="translate(-3 -3)"/></g>
<circle cx="230" cy="88" r="50" fill="url(#lantern-stair)"/>
<g transform="translate(206 70)"><path d="M0,0 h48 v10 h-48Z" fill="#b6ffe6"/><path d="M5,13 h38 v10 h-38Z" fill="#4fd9ae"/><path d="M10,26 h28 v9 h-28Z" fill="#1f8f74"/><path d="M0,0 h48" stroke="#fff" stroke-width="1.6"/></g>
<ellipse cx="152" cy="262" rx="46" ry="10" fill="#020104" opacity=".7" filter="url(#lantern-blur)"/>
</g>
<g id="lantern-hero">
<circle cx="150" cy="186" r="62" fill="#ffc24d" opacity=".5" filter="url(#lantern-blur)"/>
<path d="M122,128 Q150,74 178,128" fill="none" stroke="url(#lantern-brass)" stroke-width="5" stroke-linecap="round"/>
<path d="M150,96 v-10" stroke="#ffe9b0" stroke-width="3" stroke-linecap="round"/><circle cx="150" cy="82" r="7" fill="none" stroke="url(#lantern-brass)" stroke-width="3.4"/>
<path d="M126,140 Q150,112 174,140Z" fill="url(#lantern-brass)"/>
<rect x="116" y="138" width="68" height="11" rx="4" fill="url(#lantern-brass)"/>
<path d="M122,149 H178 L184,236 H116Z" fill="#3a1a06" opacity=".55"/>
<path d="M122,149 H178 L184,236 H116Z" fill="url(#lantern-glass)"/>
<path d="M150,224 C128,214 138,188 154,176 C156,166 164,154 178,146 C170,164 176,174 172,192 C170,210 166,220 150,224Z" fill="url(#lantern-flame)"/>
<path d="M151,222 C140,214 146,200 156,192 C158,202 164,208 151,222Z" fill="#fff"/>
<path d="M122,149 L116,236 M178,149 L184,236 M150,149 V172" stroke="url(#lantern-brass)" stroke-width="4" stroke-linecap="round"/>
<path d="M127,154 L122,228" stroke="#fff" stroke-width="2.4" stroke-linecap="round" opacity=".7"/>
<rect x="108" y="234" width="84" height="13" rx="4" fill="url(#lantern-brass)"/><rect x="116" y="246" width="68" height="9" rx="3" fill="#5a300c"/>
<path d="M112,237 h60" stroke="#fff" stroke-width="1.4" stroke-linecap="round" opacity=".7"/>
<g stroke="#ffe27a" stroke-linecap="round" stroke-width="2.2">${repeat(5, (i) => `<path d="M${190 + i * 5},${126 - i * 8} l${7 + (i % 2) * 5},-${6 + (i % 2) * 4}" opacity="${(0.9 - i * 0.15).toFixed(2)}"/>`)}</g>
${repeat(10, () => `<circle cx="${(150 + (rnd() - 0.3) * 110).toFixed(0)}" cy="${(170 - rnd() * 90).toFixed(0)}" r="${(rnd() * 1.8 + 0.6).toFixed(1)}" fill="#ffe9a8" opacity="${(rnd() * 0.6 + 0.3).toFixed(2)}"/>`)}
</g>`;
};
