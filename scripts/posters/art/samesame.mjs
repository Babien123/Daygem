/** Same Same: two glass panels with the same three shapes, except one triangle is turned; a "not equal" badge snaps in between. */
export default ({ rnd, repeat }) => {
  const panel = (alt) => `<rect x="-52" y="-86" width="116" height="190" rx="16" fill="#05040f" opacity=".6" filter="url(#samesame-blur)"/>
<rect x="-58" y="-95" width="116" height="190" rx="16" fill="url(#samesame-glass)"/>
<rect x="-58" y="-95" width="116" height="190" rx="16" fill="none" stroke="${alt ? "#ff8a9a" : "#8dffc9"}" stroke-width="2" opacity=".9"/>
<path d="M-44,-91.5 h88" stroke="#fff" stroke-width="1.6" stroke-linecap="round" opacity=".8"/>
<g transform="translate(0 -58)"><circle cx="3" cy="6" r="23" fill="#07051a" opacity=".5"/><circle r="23" fill="url(#samesame-a)"/><path d="M-15,-8 A17,17 0 0 1 -3,-17" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".8"/></g>
${alt ? `<circle r="46" fill="url(#samesame-halo)"/>` : ""}
<g transform="rotate(${alt ? 180 : 0})"><path d="M0,-24 L25,19 L-25,19 Z" transform="translate(${alt ? -3 : 3} ${alt ? -6 : 6})" fill="#07051a" stroke="#07051a" stroke-width="8" stroke-linejoin="round" opacity=".5"/><path d="M0,-24 L25,19 L-25,19 Z" fill="url(#samesame-b)" stroke="url(#samesame-b)" stroke-width="8" stroke-linejoin="round"/></g>
<path d="${alt ? "M-22,-19 h40" : "M-3,-20 L-21,11"}" stroke="#fff" stroke-width="2.4" stroke-linecap="round" opacity=".7"/>
${alt ? `<circle r="37" fill="none" stroke="#fff" stroke-width="2" stroke-dasharray="5 6" stroke-linecap="round" opacity=".9"/>` : ""}
<g transform="translate(0 58)"><rect x="-18" y="-15" width="42" height="42" rx="9" fill="#07051a" opacity=".5"/><rect x="-21" y="-21" width="42" height="42" rx="9" fill="url(#samesame-c)"/><path d="M-13,-17 h24" stroke="#fff" stroke-width="2.4" stroke-linecap="round" opacity=".7"/></g>`;
  return `<defs>
<radialGradient id="samesame-l" cx="18%" cy="42%" r="75%"><stop offset="0" stop-color="#16a06e"/><stop offset=".6" stop-color="#0b4a52" stop-opacity=".6"/><stop offset="1" stop-color="#0b4a52" stop-opacity="0"/></radialGradient>
<radialGradient id="samesame-r" cx="84%" cy="42%" r="75%"><stop offset="0" stop-color="#d0274f"/><stop offset=".6" stop-color="#6a1250" stop-opacity=".6"/><stop offset="1" stop-color="#6a1250" stop-opacity="0"/></radialGradient>
<linearGradient id="samesame-glass" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#3c3a78"/><stop offset=".5" stop-color="#1f1c4c"/><stop offset="1" stop-color="#120f30"/></linearGradient>
<linearGradient id="samesame-a" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff0a0"/><stop offset="1" stop-color="#ffab1f"/></linearGradient>
<linearGradient id="samesame-b" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#b6f6ff"/><stop offset="1" stop-color="#1fa4e8"/></linearGradient>
<linearGradient id="samesame-c" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffc0e4"/><stop offset="1" stop-color="#f0469a"/></linearGradient>
<radialGradient id="samesame-halo" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#fff" stop-opacity=".55"/><stop offset="1" stop-color="#ff8a9a" stop-opacity="0"/></radialGradient>
<radialGradient id="samesame-badge" cx="35%" cy="28%" r="85%"><stop offset="0" stop-color="#ffffff"/><stop offset=".6" stop-color="#ffe3c2"/><stop offset="1" stop-color="#e79a6a"/></radialGradient>
<filter id="samesame-blur" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="8"/></filter>
</defs>
<g id="samesame-bg">
<rect width="300" height="400" fill="#0a0820"/>
<rect width="300" height="400" fill="url(#samesame-l)"/><rect width="300" height="400" fill="url(#samesame-r)"/>
<g stroke-linecap="round" opacity=".2">${repeat(14, (i) => `<path d="M${(rnd() * 110).toFixed(0)},${16 + i * 28} h${(20 + rnd() * 50).toFixed(0)}" stroke="#a9ffd9" stroke-width="${(rnd() * 1.6 + 0.6).toFixed(1)}"/><path d="M${(180 + rnd() * 80).toFixed(0)},${26 + i * 28} h${(20 + rnd() * 50).toFixed(0)}" stroke="#ffb3c0" stroke-width="${(rnd() * 1.6 + 0.6).toFixed(1)}"/>`)}</g>
${repeat(24, () => `<circle cx="${(rnd() * 300).toFixed(0)}" cy="${(rnd() * 400).toFixed(0)}" r="${(rnd() * 1.2 + 0.3).toFixed(1)}" fill="#fff" opacity="${(rnd() * 0.4 + 0.1).toFixed(2)}"/>`)}
</g>
<g id="samesame-mid">
<ellipse cx="150" cy="318" rx="116" ry="11" fill="#030210" opacity=".3"/>
<g transform="translate(84 172) rotate(-5)">${panel(false)}</g>
</g>
<g id="samesame-hero">
<g transform="translate(216 172) rotate(5)">${panel(true)}</g>
<circle cx="152" cy="180" r="27" fill="#05040f" opacity=".6" filter="url(#samesame-blur)"/>
<circle cx="150" cy="172" r="25" fill="url(#samesame-badge)"/>
<circle cx="150" cy="172" r="24" fill="none" stroke="#fff" stroke-width="1.5" opacity=".9"/>
<g stroke="#2a1040" stroke-width="5.5" stroke-linecap="round"><path d="M139,166 h22 M139,178 h22 M157,159 L143,185"/></g>
<g stroke="#fff" stroke-linecap="round" stroke-width="2.2">${repeat(6, (i) => { const a = -2.6 + i * 0.42; return `<path d="M${(150 + Math.cos(a) * 33).toFixed(1)},${(172 + Math.sin(a) * 33).toFixed(1)} L${(150 + Math.cos(a) * (40 + (i % 2) * 6)).toFixed(1)},${(172 + Math.sin(a) * (40 + (i % 2) * 6)).toFixed(1)}" opacity="${i % 2 ? 0.9 : 0.55}"/>`; })}</g>
</g>`;
};
