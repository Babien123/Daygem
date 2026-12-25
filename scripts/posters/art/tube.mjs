/** Tube: a gem dropping into a sealed tube, colours glowing faintly through the sleeve. What is third from the top? */
export default ({ rnd, repeat }) => {
  const gem = (x, y, s, rot, c1, c2, c3, kind) => { const d = kind === "dia" ? "M0,-30 L24,-6 L0,30 L-24,-6Z" : kind === "tri" ? "M0,-27 L27,22 L-27,22Z" : kind === "sq" ? "M-22,-22 H22 V22 H-22Z" : "M0,-26 A26,26 0 1 1 -0.1,-26Z"; return `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${s})"><circle r="44" fill="${c2}" opacity=".22"/><path d="${d}" fill="#07030f" opacity=".5" transform="translate(4 6)"/><path d="${d}" fill="${c2}" stroke="${c1}" stroke-width="2.2" stroke-linejoin="round"/><path d="${d}" fill="${c3}" opacity=".55" transform="scale(.56) translate(8 10)"/><path d="${d}" fill="${c1}" opacity=".75" transform="scale(.4) translate(-18 -20)"/><circle cx="-9" cy="-11" r="3.2" fill="#fff"/></g>`; };
  const glow = (y, c) => `<ellipse cx="150" cy="${y}" rx="30" ry="19" fill="${c}" opacity=".5" filter="url(#tube-blur)"/>`;
  return `<defs>
<radialGradient id="tube-sky" cx="50%" cy="34%" r="95%"><stop offset="0" stop-color="#ff8f6b"/><stop offset=".32" stop-color="#c2415a"/><stop offset=".7" stop-color="#4a1440"/><stop offset="1" stop-color="#12051a"/></radialGradient>
<radialGradient id="tube-halo" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#bfe9ff" stop-opacity=".9"/><stop offset=".5" stop-color="#4dabf7" stop-opacity=".3"/><stop offset="1" stop-color="#4dabf7" stop-opacity="0"/></radialGradient>
<linearGradient id="tube-sleeve" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#150c26"/><stop offset=".2" stop-color="#4c3d6e"/><stop offset=".42" stop-color="#2a1f45"/><stop offset=".8" stop-color="#150c26"/><stop offset="1" stop-color="#09040f"/></linearGradient>
<linearGradient id="tube-rim" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".4" stop-color="#b9a6e6"/><stop offset="1" stop-color="#2f2052"/></linearGradient>
<filter id="tube-blur" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="8"/></filter>
</defs>
<g id="tube-bg">
<rect width="300" height="400" fill="url(#tube-sky)"/>
<g stroke="#ffd9c9" stroke-linecap="round" opacity=".17">${repeat(22, (i) => `<path d="M${(8 + i * 13.5 + rnd() * 6).toFixed(0)},${(rnd() * 230).toFixed(0)} v${(30 + rnd() * 110).toFixed(0)}" stroke-width="${(rnd() * 1.6 + 0.5).toFixed(1)}"/>`)}</g>
${repeat(28, () => `<circle cx="${(rnd() * 300).toFixed(0)}" cy="${(rnd() * 400).toFixed(0)}" r="${(rnd() * 1.4 + 0.3).toFixed(1)}" fill="#fff0e6" opacity="${(rnd() * 0.5 + 0.15).toFixed(2)}"/>`)}
</g>
<g id="tube-mid">
<ellipse cx="150" cy="352" rx="104" ry="15" fill="#07030f" opacity=".7"/>
${gem(54, 156, 0.8, -14, "#ffe1e1", "#ff5d5d", "#b3202f", "circ")}
${gem(248, 132, 0.78, 12, "#e6ffe9", "#5fd98a", "#1c8a4c", "sq")}
${gem(244, 238, 0.7, -8, "#fffbe0", "#ffd84d", "#d98a0c", "tri")}
${gem(58, 248, 0.6, 18, "#f3e0ff", "#c98bd9", "#7a3a9e", "dia")}
</g>
<g id="tube-hero">
<rect x="102" y="128" width="96" height="240" rx="22" fill="#07030f" opacity=".6" transform="translate(7 6)"/>
<rect x="100" y="126" width="100" height="240" rx="24" fill="url(#tube-rim)"/>
<rect x="104" y="128" width="92" height="236" rx="21" fill="url(#tube-sleeve)"/>
${glow(180, "#ffd84d")}${glow(222, "#5fd98a")}${glow(264, "#ff5d5d")}${glow(306, "#4dabf7")}
<g fill="none" stroke="#d9c9ff" stroke-width="1.2" opacity=".35">${repeat(4, (i) => `<path d="M108,${201 + i * 42} H192" stroke-dasharray="3 5"/>`)}</g>
<path d="M115,150 V340" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".22"/>
<path d="M123,146 V250" stroke="#fff" stroke-width="1.6" stroke-linecap="round" opacity=".6"/>
<ellipse cx="150" cy="128" rx="56" ry="15" fill="#07030f" opacity=".5" transform="translate(3 5)"/>
<ellipse cx="150" cy="126" rx="56" ry="15" fill="url(#tube-rim)"/>
<ellipse cx="150" cy="127" rx="46" ry="10.5" fill="#0a0414"/>
<ellipse cx="150" cy="131" rx="34" ry="6" fill="#4dabf7" opacity=".45"/>
<path d="M98,122 a54,13 0 0 1 60,-11" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".9"/>
<g stroke="#bfe9ff" stroke-linecap="round">${repeat(7, (i) => `<path d="M${127 + i * 7.6},${(8 + rnd() * 16).toFixed(0)} V${(40 + (i % 3) * 7).toFixed(0)}" stroke-width="${i % 2 ? 2.8 : 1.4}" opacity="${(0.2 + (i % 3) * 0.14).toFixed(2)}"/>`)}</g>
<circle cx="150" cy="76" r="62" fill="url(#tube-halo)"/>
${gem(150, 74, 1.25, 8, "#eaf6ff", "#4dabf7", "#1b5fd0", "dia")}
<g stroke="#eaf6ff" stroke-linecap="round" stroke-width="2.4"><path d="M196,50 l11,-8 M202,78 l13,1 M104,50 l-11,-8 M98,78 l-13,1" opacity=".85"/></g>
</g>`;
};
