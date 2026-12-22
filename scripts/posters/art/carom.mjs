/** Carom: a cue ball banking off the cushions of a felt table, the third-cushion call glowing on the rail. */
export default ({ rnd, repeat }) => {
  const P = [[100, 262], [232, 192], [68, 105], [149, 62]];
  const bx = 136, by = 141; // ball, on its way to the second cushion
  const ring = (x, y, c) => `<circle cx="${x}" cy="${y}" r="5" fill="none" stroke="${c}" stroke-width="1.6"/><circle cx="${x}" cy="${y}" r="10" fill="none" stroke="${c}" stroke-width="1" opacity=".5"/>`;
  return `<defs>
<radialGradient id="carom-sky" cx="50%" cy="40%" r="90%"><stop offset="0" stop-color="#6a3a1c"/><stop offset=".5" stop-color="#2c1408"/><stop offset="1" stop-color="#0a0402"/></radialGradient>
<radialGradient id="carom-felt" gradientUnits="userSpaceOnUse" cx="128" cy="140" r="200"><stop offset="0" stop-color="#2fd08a"/><stop offset=".45" stop-color="#108a5c"/><stop offset="1" stop-color="#04382c"/></radialGradient>
<linearGradient id="carom-wood" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e0a060"/><stop offset=".3" stop-color="#9a5424"/><stop offset=".7" stop-color="#5a2a10"/><stop offset="1" stop-color="#2a1006"/></linearGradient>
<radialGradient id="carom-ball" cx="34%" cy="28%" r="80%"><stop offset="0" stop-color="#ffffff"/><stop offset=".45" stop-color="#f4ecd8"/><stop offset="1" stop-color="#a08a66"/></radialGradient>
<radialGradient id="carom-glow"><stop offset="0" stop-color="#ffe9a0" stop-opacity=".9"/><stop offset=".4" stop-color="#ffc94a" stop-opacity=".35"/><stop offset="1" stop-color="#ffc94a" stop-opacity="0"/></radialGradient>
<radialGradient id="carom-lamp"><stop offset="0" stop-color="#fff2c0" stop-opacity=".5"/><stop offset="1" stop-color="#fff2c0" stop-opacity="0"/></radialGradient>
<linearGradient id="carom-trail" gradientUnits="userSpaceOnUse" x1="232" y1="192" x2="${bx}" y2="${by}"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#fff" stop-opacity=".8"/></linearGradient>
<filter id="carom-blur" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="7"/></filter>
</defs>
<g id="carom-bg">
<rect width="300" height="400" fill="url(#carom-sky)"/>
<path d="M150,-40 L-60,400 H360Z" fill="#ffdf9a" opacity=".07"/>
<g stroke="#ffcf9a" stroke-width=".8" opacity=".1">${repeat(11, (i) => `<path d="M0,${20 + i * 38} H300"/>`)}</g>
${repeat(30, () => `<circle cx="${(rnd() * 300).toFixed(0)}" cy="${(rnd() * 400).toFixed(0)}" r="${(rnd() * 1.2 + 0.3).toFixed(1)}" fill="#ffe6c0" opacity="${(rnd() * 0.4 + 0.08).toFixed(2)}"/>`)}
</g>
<g id="carom-mid" transform="rotate(-7 150 180)">
<rect x="46" y="44" width="220" height="282" rx="18" fill="#050201" opacity=".6" filter="url(#carom-blur)"/>
<rect x="40" y="34" width="220" height="290" rx="18" fill="url(#carom-wood)"/>
<rect x="42.5" y="36.5" width="215" height="285" rx="16" fill="none" stroke="#ffd9a8" stroke-width="1.2" opacity=".7"/>
<rect x="58" y="52" width="184" height="254" rx="5" fill="#052a20"/>
<rect x="68" y="62" width="164" height="234" rx="2" fill="url(#carom-felt)"/>
<path d="M58,52 h184 l-10,10 h-164z" fill="#35e09a" opacity=".5"/><path d="M58,52 v254 l10,-10 v-234z" fill="#1fae74" opacity=".6"/>
<path d="M242,52 v254 l-10,-10 v-234z" fill="#031a14" opacity=".7"/><path d="M58,306 h184 l-10,-10 h-164z" fill="#020f0c" opacity=".8"/>
<g fill="#fff3d0" opacity=".85">${repeat(5, (i) => `<circle cx="${68 + 27.3 * (i + 0.5) * 1.2}" cy="43" r="1.8"/><circle cx="${68 + 27.3 * (i + 0.5) * 1.2}" cy="315" r="1.8"/>`)}${repeat(7, (i) => `<circle cx="49" cy="${79 + i * 33.4}" r="1.8"/><circle cx="251" cy="${79 + i * 33.4}" r="1.8"/>`)}</g>
<ellipse cx="128" cy="140" rx="90" ry="100" fill="url(#carom-lamp)"/>
</g>
<g id="carom-hero" transform="rotate(-7 150 180)">
<path d="M${P[0]} L${P[1]} L${bx},${by}" fill="none" stroke="#ffd35a" stroke-width="9" stroke-linejoin="round" stroke-linecap="round" opacity=".45" filter="url(#carom-blur)"/>
<path d="M${P[0]} L${P[1]} L${bx},${by}" fill="none" stroke="#ffe9a0" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>
<path d="M${bx},${by} L${P[2]} L${P[3]}" fill="none" stroke="#fff3c8" stroke-width="2.4" stroke-dasharray="1 7" stroke-linejoin="round" stroke-linecap="round" opacity=".95"/>
<circle cx="${P[0][0]}" cy="${P[0][1]}" r="11" fill="none" stroke="#fff" stroke-width="1.4" stroke-dasharray="3 3" opacity=".6"/>
${ring(P[1][0], P[1][1], "#ffe9a0")}${ring(P[2][0], P[2][1], "#ffe9a0")}
<path d="M232,192 L${bx},${by}" stroke="url(#carom-trail)" stroke-width="22" stroke-linecap="butt" opacity=".35"/>
<circle cx="${P[3][0]}" cy="${P[3][1] - 4}" r="40" fill="url(#carom-glow)"/>
<g fill="none" stroke="#ffe9a0"><circle cx="149" cy="58" r="15" stroke-width="1.5" opacity=".8"/><circle cx="149" cy="58" r="23" stroke-width="1" opacity=".4"/></g>
<path d="M149,44 l10,14 l-10,14 l-10,-14z" fill="#5a2a08" transform="translate(2 3)" opacity=".6"/>
<path d="M149,44 l10,14 l-10,14 l-10,-14z" fill="#ffc83a" stroke="#fff6d0" stroke-width="1.5" stroke-linejoin="round"/>
<path d="M149,47 l-7,10.5" stroke="#fff" stroke-width="1.6" stroke-linecap="round"/>
<ellipse cx="${bx + 7}" cy="${by + 11}" rx="20" ry="17" fill="#01140e" opacity=".55"/>
<circle cx="${bx}" cy="${by}" r="20" fill="url(#carom-ball)"/>
<ellipse cx="${bx - 6}" cy="${by - 7}" rx="6" ry="4" fill="#fff" transform="rotate(-35 ${bx - 6} ${by - 7})"/>
<path d="M${bx - 18},${by + 5} A19,19 0 0 0 ${bx + 4},${by + 18}" fill="none" stroke="#5a4a30" stroke-width="1" opacity=".5"/>
</g>`;
};
