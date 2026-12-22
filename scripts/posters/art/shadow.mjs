/** Shadow: a little coloured gadget on a shelf in a beam of lamplight, throwing its giant shadow up the wall. */
export default ({ rnd, repeat }) => {
  const parts = (flat) => {
    const fl = (g) => (flat ? "" : ` fill="url(#shadow-${g})"`);
    return `<circle cx="-13" cy="-6" r="8"${fl("d")}/><circle cx="13" cy="-6" r="8"${fl("d")}/>
<rect x="-34" y="-40" width="14" height="20" rx="4"${fl("d")}/>
<path d="M20,-44 L44,-31 L20,-18 Z"${flat ? "" : ` fill="url(#shadow-c)" stroke="url(#shadow-c)"`} stroke-width="5" stroke-linejoin="round"/>
<rect x="-24" y="-58" width="48" height="50" rx="15"${fl("a")}/>
<rect x="-2.5" y="-96" width="5" height="16" rx="2"${fl("d")}/><circle cx="0" cy="-99" r="5"${fl("c")}/>
<circle cx="0" cy="-70" r="16"${fl("b")}/>`;
  };
  return `<defs>
<radialGradient id="shadow-wall" cx="62%" cy="38%" r="80%"><stop offset="0" stop-color="#ffd980"/><stop offset=".3" stop-color="#f0a13c"/><stop offset=".62" stop-color="#9a4c16"/><stop offset="1" stop-color="#2a1006"/></radialGradient>
<linearGradient id="shadow-beam" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff3c2" stop-opacity=".5"/><stop offset="1" stop-color="#fff3c2" stop-opacity="0"/></linearGradient>
<linearGradient id="shadow-a" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#cfc2ff"/><stop offset=".45" stop-color="#8f74f5"/><stop offset="1" stop-color="#4226a8"/></linearGradient>
<linearGradient id="shadow-b" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fffbe0"/><stop offset=".5" stop-color="#ffd24d"/><stop offset="1" stop-color="#c7780f"/></linearGradient>
<linearGradient id="shadow-c" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#b8fff0"/><stop offset="1" stop-color="#12a892"/></linearGradient>
<linearGradient id="shadow-d" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffb8d0"/><stop offset="1" stop-color="#d42f6e"/></linearGradient>
<linearGradient id="shadow-ink" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#3a1608"/><stop offset="1" stop-color="#1a0803"/></linearGradient>
<linearGradient id="shadow-top" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#ffe2a0"/><stop offset="1" stop-color="#b56a22"/></linearGradient>
<linearGradient id="shadow-front" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7a3c12"/><stop offset="1" stop-color="#3a1806"/></linearGradient>
<filter id="shadow-blur" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="2.2"/></filter>
<filter id="shadow-soft" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="7"/></filter>
</defs>
<g id="shadow-bg">
<rect width="300" height="400" fill="url(#shadow-wall)"/>
<g stroke="#5a2a0c" stroke-width="1" opacity=".22">${repeat(9, (i) => `<path d="M0,${20 + i * 30} H300"/>`)}${repeat(22, (i) => `<path d="M${(i % 6) * 54 + ((Math.floor(i / 6) % 2) * 27)},${20 + Math.floor(i / 6) * 60 + (i % 2) * 30} v30"/>`)}</g>
<path d="M-10,150 L300,30 L300,300 L-10,250 Z" fill="url(#shadow-beam)" opacity=".5"/>
${repeat(30, () => `<circle cx="${(rnd() * 300).toFixed(0)}" cy="${(40 + rnd() * 230).toFixed(0)}" r="${(rnd() * 1.4 + 0.4).toFixed(1)}" fill="#fff6d6" opacity="${(rnd() * 0.55 + 0.15).toFixed(2)}"/>`)}
</g>
<g id="shadow-mid">
<g transform="translate(192 266) scale(2.1 2.25) skewX(-5)" fill="url(#shadow-ink)" stroke="#2a1006" opacity=".86" filter="url(#shadow-blur)">${parts(true)}</g>
<path d="M0,264 H300 V400 H0 Z" fill="url(#shadow-front)"/>
<path d="M0,262 H300 L300,278 H0 Z" fill="url(#shadow-top)"/>
<path d="M0,263 H300" stroke="#fff6d6" stroke-width="1.6" opacity=".8"/>
<path d="M0,278 H300 V300 H0 Z" fill="url(#shadow-front)"/>
<path d="M74,270 L290,266 L300,278 H60 Z" fill="#2a1006" opacity=".45"/>
</g>
<g id="shadow-hero">
<ellipse cx="86" cy="271" rx="54" ry="7" fill="#1a0803" opacity=".7"/>
<g transform="translate(80 268) scale(1.38)">
<g transform="translate(5 3)" fill="#1a0803" stroke="#1a0803" opacity=".35" filter="url(#shadow-soft)">${parts(true)}</g>
${parts(false)}
<path d="M-17,-38 v-8 a8,8 0 0 1 8,-8 h14" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" opacity=".8"/>
<path d="M-10,-76 a12,12 0 0 1 9,-7" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" opacity=".9"/>
<circle cx="-3" cy="-101" r="1.6" fill="#fff"/>
<rect x="-12" y="-36" width="24" height="12" rx="4" fill="#2a1670" opacity=".55"/><circle cx="-5" cy="-30" r="2.5" fill="#7dffd9"/><circle cx="5" cy="-30" r="2.5" fill="#ffd24d"/>
</g>
<g stroke="#fff6d6" stroke-linecap="round" opacity=".7">${repeat(5, (i) => `<path d="M${2 + i * 2},${150 + i * 20} l${20 - i * 2},${-2 + i * 1.2}" stroke-width="${2 - i * 0.2}"/>`)}</g>
</g>`;
};
