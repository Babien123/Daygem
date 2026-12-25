/** Tempo: a neon metronome mid-swing, the arm cutting a bright arc while four count-in lights glow on its base. */
export default ({ rnd, repeat }) => {
  const px = 150, py = 262, len = 214;
  const tip = (deg, l = len) => { const a = ((deg - 90) * Math.PI) / 180; return `${(px + Math.cos(a) * l).toFixed(1)},${(py + Math.sin(a) * l).toFixed(1)}`; };
  const ang = -21;
  return `<defs>
<radialGradient id="tempo-sky" cx="46%" cy="40%" r="88%"><stop offset="0" stop-color="#8a1fa0"/><stop offset=".45" stop-color="#3a0c5e"/><stop offset="1" stop-color="#0c0320"/></radialGradient>
<radialGradient id="tempo-halo" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#ff7ae0" stop-opacity=".7"/><stop offset=".55" stop-color="#d33ad0" stop-opacity=".2"/><stop offset="1" stop-color="#d33ad0" stop-opacity="0"/></radialGradient>
<linearGradient id="tempo-front" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffb3ea"/><stop offset=".3" stop-color="#f04fc0"/><stop offset="1" stop-color="#7a1590"/></linearGradient>
<linearGradient id="tempo-side" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#8d1c9c"/><stop offset="1" stop-color="#2c0a4e"/></linearGradient>
<linearGradient id="tempo-well" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1a0630"/><stop offset="1" stop-color="#3b0f5c"/></linearGradient>
<linearGradient id="tempo-base" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff8fe0"/><stop offset=".25" stop-color="#b72bb4"/><stop offset="1" stop-color="#3a0a58"/></linearGradient>
<linearGradient id="tempo-rod" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#7df9ff"/></linearGradient>
<linearGradient id="tempo-bob" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".4" stop-color="#8ffbff"/><stop offset="1" stop-color="#1c9fc4"/></linearGradient>
<radialGradient id="tempo-cy" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#7df9ff" stop-opacity=".8"/><stop offset="1" stop-color="#7df9ff" stop-opacity="0"/></radialGradient>
<filter id="tempo-blur" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="10"/></filter>
</defs>
<g id="tempo-bg">
<rect width="300" height="400" fill="url(#tempo-sky)"/>
<g fill="none" stroke="#ffb0f0">${repeat(8, (i) => `<circle cx="${px}" cy="${py}" r="${60 + i * 38}" stroke-width="${i % 2 ? 0.8 : 1.3}" opacity="${(0.17 - i * 0.017).toFixed(3)}"/>`)}</g>
<g stroke="#ffd0f7" stroke-linecap="round">${repeat(25, (i) => { const d = -72 + i * 6; return `<path d="M${tip(d, 236)} L${tip(d, i % 4 ? 243 : 252)}" stroke-width="${i % 4 ? 1 : 2}" opacity="${i % 4 ? 0.22 : 0.45}"/>`; })}</g>
${repeat(30, () => `<circle cx="${(rnd() * 300).toFixed(0)}" cy="${(rnd() * 400).toFixed(0)}" r="${(rnd() * 1.2 + 0.3).toFixed(1)}" fill="#ffe1fb" opacity="${(rnd() * 0.45 + 0.08).toFixed(2)}"/>`)}
</g>
<g id="tempo-mid">
<circle cx="150" cy="180" r="150" fill="url(#tempo-halo)"/>
<ellipse cx="156" cy="318" rx="112" ry="15" fill="#05010f" opacity=".65"/>
<path d="M150,262 L${tip(ang)} A${len},${len} 0 0 1 ${tip(31)} Z" fill="url(#tempo-cy)" opacity=".2"/>
<path d="M${tip(ang)} A${len},${len} 0 0 1 ${tip(31)}" fill="none" stroke="#7df9ff" stroke-width="1.4" stroke-dasharray="1 7" stroke-linecap="round" opacity=".7"/>
</g>
<g id="tempo-hero">
<path d="M186,58 L212,74 L246,300 L222,300 Z" fill="url(#tempo-side)"/>
<path d="M114,58 L186,58 L222,300 L78,300 Z" fill="url(#tempo-front)"/>
<path d="M114,58 L150,40 L186,58 Z" fill="#ffd3f3"/><path d="M150,40 L186,58 L212,74 Z" fill="#a52aa8"/>
<path d="M115.5,60 L80,298" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".7"/>
<path d="M126,74 L174,74 L201,268 L99,268 Z" fill="url(#tempo-well)" stroke="#5b1474" stroke-width="2"/>
<path d="M174,74 L201,268" stroke="#ff9be8" stroke-width="1.2" opacity=".6"/>
<g stroke="#ffb0f0" stroke-linecap="round">${repeat(13, (i) => `<path d="M${i % 3 ? 144 : 140},${88 + i * 13} h${i % 3 ? 12 : 20}" stroke-width="${i % 3 ? 1 : 1.8}" opacity="${i % 3 ? 0.35 : 0.65}"/>`)}</g>
${repeat(5, (i) => `<path d="M${px},${py} L${tip(ang + 9 + i * 9, len - 10)}" stroke="#7df9ff" stroke-width="${7 - i}" stroke-linecap="round" opacity="${(0.26 - i * 0.048).toFixed(3)}"/>`)}
<path d="M${px},${py} L${tip(ang)}" stroke="#07020f" stroke-width="7" stroke-linecap="round" opacity=".45" transform="translate(5 6)"/>
<path d="M${px},${py} L${tip(ang)}" stroke="#7df9ff" stroke-width="13" stroke-linecap="round" opacity=".25"/>
<path d="M${px},${py} L${tip(ang)}" stroke="url(#tempo-rod)" stroke-width="5" stroke-linecap="round"/>
<circle cx="${tip(ang).split(",")[0]}" cy="${tip(ang).split(",")[1]}" r="26" fill="url(#tempo-cy)"/>
<circle cx="${tip(ang).split(",")[0]}" cy="${tip(ang).split(",")[1]}" r="5" fill="#fff"/>
<g transform="translate(${tip(ang, 128).replace(",", " ")}) rotate(${ang})">
<circle r="44" fill="url(#tempo-cy)" opacity=".8"/>
<path d="M-15,-17 h30 l7,34 h-44 Z" fill="#05010f" opacity=".45" transform="translate(5 6)"/>
<path d="M-15,-17 h30 l7,34 h-44 Z" fill="url(#tempo-bob)" stroke="#eaffff" stroke-width="1.4" stroke-linejoin="round"/>
<path d="M-11,-12 h14" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/><circle r="4" cy="3" fill="#0b5f80"/>
</g>
<path d="M66,292 h172 l12,26 h-196 Z" fill="url(#tempo-base)"/><path d="M68,293 h168" stroke="#fff" stroke-width="1.6" opacity=".75" stroke-linecap="round"/>
<path d="M54,318 h196 v10 a6,6 0 0 1 -6,6 h-184 a6,6 0 0 1 -6,-6 Z" fill="#22063c"/>
${repeat(4, (i) => `<circle cx="${111 + i * 26}" cy="306" r="11" fill="url(#tempo-cy)" opacity="${i < 3 ? 0.9 : 0}"/><circle cx="${111 + i * 26}" cy="306" r="5" fill="${i < 3 ? "#eaffff" : "#3a0f5c"}" stroke="${i < 3 ? "#7df9ff" : "#8a3aa8"}" stroke-width="1.5"/>`)}
<circle cx="${px}" cy="${py}" r="9" fill="#ffd3f3" stroke="#5b1474" stroke-width="2"/><circle cx="147" cy="259" r="3" fill="#fff"/>
${repeat(9, () => `<circle cx="${(40 + rnd() * 90).toFixed(0)}" cy="${(40 + rnd() * 110).toFixed(0)}" r="${(rnd() * 1.6 + 0.6).toFixed(1)}" fill="#dffeff" opacity="${(rnd() * 0.6 + 0.3).toFixed(2)}"/>`)}
</g>`;
};
