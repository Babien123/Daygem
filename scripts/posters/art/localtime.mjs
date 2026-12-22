/** Local Time: a sunlit 9 o'clock and a moonlit 5 o'clock, two clocks across the line between day and night. */
export default ({ rnd, repeat }) => {
  const rad = Math.PI / 180, R = 66;
  const p = (cx, cy, deg, l) => `${(cx + Math.sin(deg * rad) * l).toFixed(1)},${(cy - Math.cos(deg * rad) * l).toFixed(1)}`;
  const clock = (cx, cy, night, hour) => {
    const k = night ? "n" : "d", ink = night ? "#eaf2ff" : "#3a1c0a", ha = hour * 30;
    return `<circle cx="${cx + 5}" cy="${cy + 12}" r="${R + 9}" fill="#0a0418" opacity=".5" filter="url(#localtime-blur)"/>
<circle cx="${cx}" cy="${cy + 5}" r="${R + 9}" fill="${night ? "#141a4a" : "#7a3a0c"}"/>
<circle cx="${cx}" cy="${cy}" r="${R + 9}" fill="url(#localtime-rim${k})"/>
<circle cx="${cx}" cy="${cy}" r="${R}" fill="url(#localtime-face${k})"/>
<path d="M${p(cx, cy, -78, R + 6)} A${R + 6},${R + 6} 0 0 1 ${p(cx, cy, -8, R + 6)}" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".85"/>
<g stroke="${ink}" stroke-linecap="round">${repeat(12, (i) => `<path d="M${p(cx, cy, i * 30, R - 7)} L${p(cx, cy, i * 30, R - (i % 3 ? 12 : 17))}" stroke-width="${i % 3 ? 1.6 : 3.2}" opacity="${i % 3 ? 0.5 : 0.9}"/>`)}</g>
${night ? `<path d="M${p(cx, cy, 0, 0)} L${p(cx, cy, ha - 0, R - 4)} A${R - 4},${R - 4} 0 0 0 ${p(cx, cy, 0, R - 4)}Z" fill="#8fd0ff" opacity=".13"/>${repeat(7, () => `<circle cx="${(cx - 40 + rnd() * 60).toFixed(0)}" cy="${(cy - 30 + rnd() * 70).toFixed(0)}" r="${(rnd() + 0.5).toFixed(1)}" fill="#fff" opacity=".6"/>`)}` : `<path d="M${p(cx, cy, 0, 0)} L${p(cx, cy, 0, R - 4)} A${R - 4},${R - 4} 0 1 0 ${p(cx, cy, ha, R - 4)}Z" fill="#ff9a2e" opacity=".0"/>`}
<path d="M${p(cx + 2, cy + 4, ha + 180, 8)} L${p(cx + 2, cy + 4, ha, R - 32)}" stroke="#000" stroke-width="7" stroke-linecap="round" opacity=".25"/>
<path d="M${p(cx + 2, cy + 4, 180, 10)} L${p(cx + 2, cy + 4, 0, R - 15)}" stroke="#000" stroke-width="4.5" stroke-linecap="round" opacity=".25"/>
<path d="M${p(cx, cy, ha + 180, 8)} L${p(cx, cy, ha, R - 32)}" stroke="${ink}" stroke-width="7" stroke-linecap="round"/>
<path d="M${p(cx, cy, 180, 10)} L${p(cx, cy, 0, R - 15)}" stroke="${ink}" stroke-width="4.5" stroke-linecap="round"/>
<circle cx="${cx}" cy="${cy}" r="6.5" fill="${night ? "#ffd76a" : "#ff6a3c"}" stroke="${ink}" stroke-width="2"/><circle cx="${cx - 1.6}" cy="${cy - 2}" r="1.8" fill="#fff" opacity=".9"/>`;
  };
  return `<defs>
<radialGradient id="localtime-day" cx="16%" cy="14%" r="110%"><stop offset="0" stop-color="#fff0a8"/><stop offset=".3" stop-color="#ffa53c"/><stop offset=".7" stop-color="#d9482e"/><stop offset="1" stop-color="#7a1a3a"/></radialGradient>
<radialGradient id="localtime-night" cx="80%" cy="34%" r="95%"><stop offset="0" stop-color="#3a3fc0"/><stop offset=".5" stop-color="#191a6e"/><stop offset="1" stop-color="#060520"/></radialGradient>
<linearGradient id="localtime-rimd" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fffbe0"/><stop offset=".4" stop-color="#ffc94d"/><stop offset="1" stop-color="#b85a14"/></linearGradient>
<linearGradient id="localtime-rimn" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f1f6ff"/><stop offset=".4" stop-color="#8fa8f0"/><stop offset="1" stop-color="#2a2f8a"/></linearGradient>
<radialGradient id="localtime-faced" cx="36%" cy="28%" r="90%"><stop offset="0" stop-color="#fffdf2"/><stop offset=".65" stop-color="#ffe9c0"/><stop offset="1" stop-color="#f0b878"/></radialGradient>
<radialGradient id="localtime-facen" cx="36%" cy="28%" r="90%"><stop offset="0" stop-color="#3a4ab8"/><stop offset=".6" stop-color="#161a5c"/><stop offset="1" stop-color="#090a2e"/></radialGradient>
<radialGradient id="localtime-sun" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#fffbe0"/><stop offset=".35" stop-color="#ffe27a" stop-opacity=".8"/><stop offset="1" stop-color="#ffb84d" stop-opacity="0"/></radialGradient>
<radialGradient id="localtime-moon" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#cfe0ff" stop-opacity=".6"/><stop offset="1" stop-color="#8fa8f0" stop-opacity="0"/></radialGradient>
<filter id="localtime-blur" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="8"/></filter>
</defs>
<g id="localtime-bg">
<rect width="300" height="400" fill="url(#localtime-day)"/>
<g stroke="#fff3c4" stroke-linecap="round">${repeat(13, (i) => { const a = (4 + i * 7) * rad; return `<path d="M${(30 + Math.cos(a) * 70).toFixed(0)},${(30 + Math.sin(a) * 70).toFixed(0)} L${(30 + Math.cos(a) * 420).toFixed(0)},${(30 + Math.sin(a) * 420).toFixed(0)}" stroke-width="${i % 2 ? 9 : 3}" opacity="${i % 2 ? 0.07 : 0.14}"/>`; })}</g>
<path d="M214,0 Q92,190 176,400 H300 V0Z" fill="#1a1050" opacity=".35" transform="translate(-12 0)"/>
<path d="M214,0 Q92,190 176,400 H300 V0Z" fill="url(#localtime-night)"/>
<path d="M214,0 Q92,190 176,400" fill="none" stroke="#ffd9a0" stroke-width="5" opacity=".2"/><path d="M214,0 Q92,190 176,400" fill="none" stroke="#fff3d6" stroke-width="1.3" opacity=".8"/>
${repeat(40, () => { const y = rnd() * 400, x = 165 + rnd() * 135; return `<circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="${(rnd() * 1.2 + 0.3).toFixed(1)}" fill="#eef2ff" opacity="${(rnd() * 0.6 + 0.15).toFixed(2)}"/>`; })}
<g fill="none" stroke="#b9c4ff" stroke-width="1" opacity=".12">${repeat(4, (i) => `<circle cx="198" cy="214" r="${96 + i * 30}"/>`)}</g>
</g>
<g id="localtime-mid">
<ellipse cx="152" cy="326" rx="116" ry="14" fill="#0a0418" opacity=".55"/>
<circle cx="52" cy="58" r="70" fill="url(#localtime-sun)"/><circle cx="52" cy="58" r="17" fill="#fffbe0"/>
<circle cx="250" cy="74" r="46" fill="url(#localtime-moon)"/>
<path d="M262,52 A24,24 0 1 0 270,92 A19,19 0 1 1 262,52Z" fill="#f1f6ff"/>
<path d="M118,62 Q196,28 228,122" fill="none" stroke="#fff" stroke-width="2.4" stroke-dasharray="2 7" stroke-linecap="round" opacity=".85"/>
<path d="M219,112 L228,124 L234,109" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" opacity=".9"/>
</g>
<g id="localtime-hero">
${clock(100, 146, 0, 9)}
${clock(198, 214, 1, 5)}
<g stroke="#eaf2ff" stroke-linecap="round" stroke-width="2.4">${repeat(6, (i) => `<path d="M${p(198, 214, 60 + i * 22, R + 16)} L${p(198, 214, 60 + i * 22, R + 22 + (i % 2) * 6)}" opacity="${i % 2 ? 0.9 : 0.5}"/>`)}</g>
</g>`;
};
