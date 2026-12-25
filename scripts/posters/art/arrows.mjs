/** Arrows: five chunky arrows in a row; four pale ones rush left, the big golden middle one points right. */
export default ({ rnd, repeat }) => {
  const A = "M-25,-6 H1 V-20 L25,0 L1,20 V6 H-25Z";
  const arrow = (x, y, s, flip, fill, edge, depth, o = 1) => `<g transform="translate(${x} ${y}) scale(${flip ? -s : s} ${s})" opacity="${o}"><path d="${A}" fill="${depth}" stroke="${depth}" stroke-width="5" stroke-linejoin="round" transform="translate(${flip ? -2.4 : 2.4} 3.4)"/><path d="${A}" fill="${fill}" stroke="${fill}" stroke-width="5" stroke-linejoin="round"/><path d="M-25,-8.5 H-1.5 V-22.3" fill="none" stroke="${edge}" stroke-width="${(1.8 / s + 0.4).toFixed(2)}" stroke-linecap="round" stroke-linejoin="round" transform="${flip ? "scale(-1 1) translate(-0 0)" : ""}"/></g>`;
  return `<defs>
<radialGradient id="arrows-sky" cx="50%" cy="44%" r="85%"><stop offset="0" stop-color="#a81f48"/><stop offset=".5" stop-color="#4a0d33"/><stop offset="1" stop-color="#12041a"/></radialGradient>
<radialGradient id="arrows-halo" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#ffe07a" stop-opacity=".8"/><stop offset=".5" stop-color="#ff9a3c" stop-opacity=".25"/><stop offset="1" stop-color="#ff9a3c" stop-opacity="0"/></radialGradient>
<linearGradient id="arrows-gold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fffbd6"/><stop offset=".4" stop-color="#ffd23f"/><stop offset="1" stop-color="#ff8a1f"/></linearGradient>
<linearGradient id="arrows-pale" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fbeaf2"/><stop offset=".5" stop-color="#d9a9c4"/><stop offset="1" stop-color="#8a5580"/></linearGradient>
<linearGradient id="arrows-tr" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#ffd23f" stop-opacity="0"/><stop offset="1" stop-color="#ffe9a0" stop-opacity=".7"/></linearGradient>
<linearGradient id="arrows-tl" x1="1" y1="0" x2="0" y2="0"><stop offset="0" stop-color="#f3c9dd" stop-opacity="0"/><stop offset="1" stop-color="#f3c9dd" stop-opacity=".4"/></linearGradient>
<filter id="arrows-blur" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="11"/></filter>
</defs>
<g id="arrows-bg">
<rect width="300" height="400" fill="url(#arrows-sky)"/>
<g stroke="#ffb9d0" stroke-linecap="round" opacity=".2">${repeat(22, (i) => `<path d="M${(-30 + rnd() * 260).toFixed(0)},${10 + i * 18} h${(30 + rnd() * 120).toFixed(0)}" stroke-width="${(rnd() * 1.8 + 0.5).toFixed(1)}"/>`)}</g>
<g fill="none" stroke="#ffc2d6" stroke-width="1">${repeat(5, (i) => `<ellipse cx="150" cy="186" rx="${120 + i * 44}" ry="${60 + i * 30}" opacity="${(0.14 - i * 0.022).toFixed(3)}"/>`)}</g>
${repeat(24, () => `<circle cx="${(rnd() * 300).toFixed(0)}" cy="${(rnd() * 400).toFixed(0)}" r="${(rnd() * 1.2 + 0.3).toFixed(1)}" fill="#ffe3ee" opacity="${(rnd() * 0.45 + 0.1).toFixed(2)}"/>`)}
</g>
<g id="arrows-mid">
<ellipse cx="150" cy="300" rx="132" ry="15" fill="#070109" opacity=".6"/>
<ellipse cx="150" cy="186" rx="170" ry="130" fill="url(#arrows-halo)"/>
<g fill="url(#arrows-tl)"><rect x="40" y="96" width="250" height="9"/><rect x="90" y="118" width="200" height="5"/><rect x="60" y="262" width="230" height="9"/><rect x="100" y="246" width="190" height="5"/></g>
${arrow(60, 104, 1.3, 1, "url(#arrows-pale)", "#fff", "#3d1238", 0.7)}
${arrow(246, 100, 1.3, 1, "url(#arrows-pale)", "#fff", "#3d1238", 0.7)}
${arrow(88, 258, 1.5, 1, "url(#arrows-pale)", "#fff", "#3d1238", 0.9)}
${arrow(232, 262, 1.5, 1, "url(#arrows-pale)", "#fff", "#3d1238", 0.9)}
</g>
<g id="arrows-hero">
<g fill="url(#arrows-tr)"><rect x="-10" y="150" width="120" height="12"/><rect x="-10" y="178" width="100" height="18"/><rect x="-10" y="210" width="130" height="10"/></g>
<g transform="translate(152 186) scale(4.3)"><path d="${A}" fill="#ffb02e" opacity=".7" filter="url(#arrows-blur)" transform="scale(.9)"/></g>
${arrow(152, 184, 4.3, 0, "url(#arrows-gold)", "#fff", "#8a2a10")}
<path d="M62,170 L150,170 L150,120 L200,160 L62,196Z" fill="#fff" opacity=".16"/>
<g stroke="#fff6d0" stroke-linecap="round" stroke-width="2.8">${repeat(5, (i) => `<path d="M${268 + (i % 2) * 4},${148 + i * 18} h${10 + (i % 3) * 6}" opacity="${i % 2 ? 0.9 : 0.55}"/>`)}</g>
<path d="M236,128 l3,9 l9,3 l-9,3 l-3,9 l-3,-9 l-9,-3 l9,-3Z" fill="#fff"/>
${repeat(12, () => `<circle cx="${(20 + rnd() * 260).toFixed(0)}" cy="${(70 + rnd() * 220).toFixed(0)}" r="${(rnd() * 1.9 + 0.6).toFixed(1)}" fill="#fff3c4" opacity="${(rnd() * 0.55 + 0.3).toFixed(2)}"/>`)}
</g>`;
};
