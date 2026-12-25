/** Lob: a ball thrown from the tower vanishes at the top of its arc; a flag waits where it should land. */
export default ({ rnd, repeat }) => {
  const X = (t) => 50 + 196 * t, Y = (t) => 150 - 330 * t + 468 * t * t;
  const tv = 0.5, bx = X(tv), by = Y(tv);
  const trail = Array.from({ length: 21 }, (_, i) => { const t = (i / 20) * tv; return `${i ? "L" : "M"}${X(t).toFixed(1)},${Y(t).toFixed(1)}`; }).join("");
  return `<defs>
<linearGradient id="lob-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#160c44"/><stop offset=".38" stop-color="#5a1f78"/><stop offset=".62" stop-color="#d4506a"/><stop offset=".76" stop-color="#ffab58"/></linearGradient>
<radialGradient id="lob-sun"><stop offset="0" stop-color="#fff6c8"/><stop offset=".4" stop-color="#ffd272" stop-opacity=".85"/><stop offset=".42" stop-color="#ffc45a" stop-opacity=".4"/><stop offset="1" stop-color="#ff9a4a" stop-opacity="0"/></radialGradient>
<linearGradient id="lob-hill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a1458"/><stop offset="1" stop-color="#0a0318"/></linearGradient>
<linearGradient id="lob-hill2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8a2f6a"/><stop offset="1" stop-color="#3a1458"/></linearGradient>
<linearGradient id="lob-tower" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#ffb07a"/><stop offset=".12" stop-color="#7a3a7c"/><stop offset=".5" stop-color="#341650"/><stop offset="1" stop-color="#150728"/></linearGradient>
<linearGradient id="lob-trail" gradientUnits="userSpaceOnUse" x1="50" y1="0" x2="${bx.toFixed(0)}" y2="0"><stop offset="0" stop-color="#ffe08a" stop-opacity=".1"/><stop offset="1" stop-color="#fff6d0"/></linearGradient>
<radialGradient id="lob-ball" cx="34%" cy="28%" r="80%"><stop offset="0" stop-color="#ffffff"/><stop offset=".4" stop-color="#ffe98a"/><stop offset="1" stop-color="#f08a1e"/></radialGradient>
<radialGradient id="lob-glow"><stop offset="0" stop-color="#fff3b8" stop-opacity=".9"/><stop offset=".35" stop-color="#ffd25a" stop-opacity=".4"/><stop offset="1" stop-color="#ffd25a" stop-opacity="0"/></radialGradient>
<linearGradient id="lob-flag" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#ffc9d8"/></linearGradient>
<filter id="lob-blur" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="7"/></filter>
</defs>
<g id="lob-bg">
<rect width="300" height="400" fill="url(#lob-sky)"/>
${repeat(44, () => { const y = rnd() * 170; return `<circle cx="${(rnd() * 300).toFixed(0)}" cy="${y.toFixed(0)}" r="${(rnd() * 1.1 + 0.3).toFixed(1)}" fill="#fff" opacity="${((1 - y / 190) * (rnd() * 0.6 + 0.25)).toFixed(2)}"/>`; })}
<circle cx="176" cy="252" r="150" fill="url(#lob-sun)"/>
<g fill="#ffd9a8" opacity=".3">${repeat(6, (i) => `<rect x="${(rnd() * 240 - 20).toFixed(0)}" y="${178 + i * 14}" width="${(60 + rnd() * 110).toFixed(0)}" height="${(2 + rnd() * 3).toFixed(1)}" rx="2"/>`)}</g>
<path d="M0,280 C50,250 110,262 160,274 C210,286 260,256 300,262 V400 H0Z" fill="url(#lob-hill2)"/>
<path d="M0,296 C70,280 120,300 180,294 C230,288 270,280 300,286 V400 H0Z" fill="url(#lob-hill)"/>
<path d="M0,296 C70,280 120,300 180,294 C230,288 270,280 300,286" fill="none" stroke="#ffb07a" stroke-width="1.4" opacity=".7"/>
</g>
<g id="lob-mid">
<path d="M26,154 h7 v-9 h8 v9 h8 v-9 h8 v9 h8 v-9 h8 v9 h1 l-5,12 V320 H31 V166Z" fill="url(#lob-tower)"/>
<path d="M27,155 V320" stroke="#ffd9a8" stroke-width="1.4" opacity=".8"/>
<path d="M44,196 a6,6 0 0 1 12,0 v12 h-12z" fill="#ffd25a"/><path d="M44,196 a6,6 0 0 1 12,0 v12 h-12z" fill="#ffd25a" opacity=".5" filter="url(#lob-blur)"/>
<g stroke="#150728" stroke-width="1" opacity=".5"><path d="M31,180 H69 M31,228 H69 M31,252 H69 M31,276 H69"/></g>
${repeat(9, (i) => { const t = tv + 0.07 + (i * (1 - tv - 0.07)) / 9; return `<circle cx="${X(t).toFixed(1)}" cy="${Y(t).toFixed(1)}" r="2.2" fill="#fff" opacity="${(0.55 - i * 0.03).toFixed(2)}"/>`; })}
<ellipse cx="246" cy="288" rx="34" ry="6" fill="#ffe08a" opacity=".55"/>
<ellipse cx="246" cy="288" rx="52" ry="10" fill="none" stroke="#ffe9a8" stroke-width="1.2" opacity=".6"/>
</g>
<g id="lob-hero">
<path d="${trail}" fill="none" stroke="#ffc85a" stroke-width="16" stroke-linecap="round" opacity=".5" filter="url(#lob-blur)"/>
<path d="${trail}" fill="none" stroke="url(#lob-trail)" stroke-width="9" stroke-linecap="round"/>
<path d="${trail}" fill="none" stroke="#fff" stroke-width="1.6" stroke-linecap="round" opacity=".8"/>
<circle cx="${bx.toFixed(1)}" cy="${by.toFixed(1)}" r="46" fill="url(#lob-glow)"/>
${repeat(3, (i) => `<circle cx="${X(tv + 0.045 * (i + 1)).toFixed(1)}" cy="${Y(tv + 0.045 * (i + 1)).toFixed(1)}" r="19" fill="none" stroke="#fff6d0" stroke-width="1.5" stroke-dasharray="3 5" opacity="${(0.7 - i * 0.22).toFixed(2)}"/>`)}
<circle cx="${bx.toFixed(1)}" cy="${by.toFixed(1)}" r="20" fill="url(#lob-ball)"/>
<ellipse cx="${(bx - 7).toFixed(1)}" cy="${(by - 8).toFixed(1)}" rx="6.5" ry="4" fill="#fff" transform="rotate(-35 ${(bx - 7).toFixed(1)} ${(by - 8).toFixed(1)})"/>
<g stroke="#fff6da" stroke-linecap="round" stroke-width="2">${repeat(7, (i) => { const a = (-70 + i * 26) * 0.01745; return `<path d="M${(bx + 34 + Math.cos(a) * 20).toFixed(0)},${(by + 8 + Math.sin(a) * 20).toFixed(0)} l${(Math.cos(a) * (7 + (i % 2) * 7)).toFixed(0)},${(Math.sin(a) * (7 + (i % 2) * 7)).toFixed(0)}" opacity="${i % 2 ? 0.9 : 0.5}"/>`; })}</g>
<path d="M246,288 V206" stroke="#2a0a30" stroke-width="5" stroke-linecap="round" opacity=".5" transform="translate(2 2)"/>
<path d="M246,288 V206" stroke="#fff" stroke-width="3.4" stroke-linecap="round"/>
<path d="M247,208 C258,202 266,216 282,210 C278,222 282,230 284,238 C268,244 258,232 247,238Z" fill="url(#lob-flag)"/>
<path d="M266,212.5 C264,222 267,232 268,239" fill="none" stroke="#e58aa8" stroke-width="1.2" opacity=".7"/>
<circle cx="246" cy="204" r="4" fill="#ffd25a" stroke="#fff" stroke-width="1"/>
</g>`;
};
