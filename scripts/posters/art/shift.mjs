/** Shift: a scene of glossy shapes caught mid-blink; the big one is changing colour along a flash of light. */
export default ({ rnd, repeat }) => {
  const cx = 150, cy = 176, r = 62;
  const sh = (x, y, body, rot = 0) => `<g transform="translate(${x} ${y}) rotate(${rot})"><g transform="translate(5 9)" fill="#030618" opacity=".5">${body.split("/>")[0].replace(/ (fill|stroke|stroke-width|stroke-linejoin)="[^"]*"/g, "")} stroke="#030618" stroke-width="8" stroke-linejoin="round"/></g>${body}</g>`;
  return `<defs>
<radialGradient id="shift-sky" cx="50%" cy="40%" r="90%"><stop offset="0" stop-color="#2b56d8"/><stop offset=".45" stop-color="#142a86"/><stop offset="1" stop-color="#050a2c"/></radialGradient>
<linearGradient id="shift-a" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff0a8"/><stop offset=".5" stop-color="#ffc63d"/><stop offset="1" stop-color="#e88a12"/></linearGradient>
<linearGradient id="shift-b" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ff9aa6"/><stop offset=".45" stop-color="#ff3f68"/><stop offset="1" stop-color="#a80f46"/></linearGradient>
<linearGradient id="shift-c1" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#9af3ff"/><stop offset="1" stop-color="#1d9fd8"/></linearGradient>
<linearGradient id="shift-c2" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#b4ffcf"/><stop offset="1" stop-color="#1fae6c"/></linearGradient>
<linearGradient id="shift-c3" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e3d6ff"/><stop offset="1" stop-color="#8460e8"/></linearGradient>
<linearGradient id="shift-flash" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
<radialGradient id="shift-halo" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#ffe9b0" stop-opacity=".8"/><stop offset=".5" stop-color="#ff8f8f" stop-opacity=".25"/><stop offset="1" stop-color="#ff5c8a" stop-opacity="0"/></radialGradient>
<filter id="shift-blur" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="9"/></filter>
</defs>
<g id="shift-bg">
<rect width="300" height="400" fill="url(#shift-sky)"/>
<g fill="none" stroke="#b9ccff" opacity=".16">${repeat(6, (i) => `<path d="M${-40 - i * 26},176 Q150,${176 - 150 - i * 44} ${340 + i * 26},176 Q150,${176 + 150 + i * 44} ${-40 - i * 26},176 Z" stroke-width="${i % 2 ? 0.7 : 1.2}"/>`)}</g>
${repeat(32, () => `<circle cx="${(rnd() * 300).toFixed(0)}" cy="${(rnd() * 400).toFixed(0)}" r="${(rnd() * 1.3 + 0.3).toFixed(1)}" fill="#e6edff" opacity="${(rnd() * 0.5 + 0.1).toFixed(2)}"/>`)}
</g>
<g id="shift-mid">
<ellipse cx="150" cy="318" rx="110" ry="13" fill="#02041a" opacity=".35"/>
${sh(62, 78, `<circle r="27" fill="url(#shift-c1)"/><path d="M-17,-9 A20,20 0 0 1 -3,-20" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".8"/>`)}
${sh(242, 92, `<rect x="-25" y="-25" width="50" height="50" rx="11" fill="url(#shift-c3)"/><path d="M-17,-20 h30" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" opacity=".7"/>`, 14)}
${sh(58, 268, `<path d="M0,-31 L30,22 L-30,22 Z" fill="url(#shift-c2)" stroke="url(#shift-c2)" stroke-width="8" stroke-linejoin="round"/><path d="M-4,-24 L-25,14" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" opacity=".7"/>`, -10)}
${sh(246, 262, `<path d="M0,-30 L26,0 L0,30 L-26,0 Z" fill="url(#shift-c1)" stroke="url(#shift-c1)" stroke-width="8" stroke-linejoin="round"/><path d="M-4,-25 L-23,-3" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" opacity=".7"/>`, 8)}
<circle cx="${cx}" cy="${cy}" r="118" fill="url(#shift-halo)"/>
</g>
<g id="shift-hero">
<circle cx="${cx + 6}" cy="${cy + 12}" r="${r}" fill="#030618" opacity=".6" filter="url(#shift-blur)"/>
<g transform="translate(${cx} ${cy}) rotate(14)">
${repeat(4, (i) => `<path d="M-5,${-r} A${r},${r} 0 0 0 -5,${r} Z" transform="translate(${-10 - i * 10} 0)" fill="#ffc63d" opacity="${(0.2 - i * 0.045).toFixed(2)}"/>`)}
<path d="M-5,${-r} A${r},${r} 0 0 0 -5,${r} Z" fill="url(#shift-a)"/>
<path d="M5,${-r + 4} h${r - 24} a16,16 0 0 1 16,16 v${2 * r - 40} a16,16 0 0 1 -16,16 H5 Z" fill="url(#shift-b)"/>
<path d="M-40,-36 A54,54 0 0 1 -12,-52" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".85"/>
<path d="M14,-51 h26 a11,11 0 0 1 11,11" fill="none" stroke="#ffd0d8" stroke-width="3" stroke-linecap="round" opacity=".7"/>
<rect x="-16" y="-150" width="32" height="300" fill="url(#shift-flash)" opacity=".35" filter="url(#shift-blur)"/>
<rect x="-2.2" y="-128" width="4.4" height="256" rx="2.2" fill="url(#shift-flash)"/>
<g stroke="#fff" stroke-linecap="round" stroke-width="2.2">${repeat(6, (i) => { const y = -70 + i * 28; return `<path d="M${(i % 2 ? 9 : -9)},${y} l${i % 2 ? 9 + i * 2 : -14 + i},${i % 2 ? -5 : 4}" opacity="${(0.9 - (i % 3) * 0.2).toFixed(2)}"/>`; })}</g>
</g>
<g fill="#fff">${repeat(8, () => { const a = rnd() * 6.28, d = 72 + rnd() * 34; return `<circle cx="${(cx + Math.cos(a) * d).toFixed(0)}" cy="${(cy + Math.sin(a) * d).toFixed(0)}" r="${(rnd() * 2 + 0.8).toFixed(1)}" opacity="${(rnd() * 0.5 + 0.4).toFixed(2)}"/>`; })}</g>
</g>`;
};
