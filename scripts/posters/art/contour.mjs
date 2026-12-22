/** Contour: three cards fanned out, each drawing a tune as a rising and falling line; the matching one is lifted and lit. */
export default ({ rnd, repeat }) => {
  const line = (ys) => ys.map((y, i) => [-38 + i * 19, y]);
  const path = (p) => "M" + p.map((q) => q.join(",")).join(" L");
  const card = (tf, ys, hot) => { const p = line(ys); return `<g transform="${tf}">
<rect x="-56" y="-78" width="112" height="156" rx="16" fill="#02040f" opacity=".5" transform="translate(${hot ? "9 16" : "5 8"})"/>
<rect x="-56" y="-78" width="112" height="156" rx="16" fill="url(#contour-${hot ? "hot" : "card"})" stroke="${hot ? "#ffffff" : "#6f86e8"}" stroke-width="${hot ? 2.4 : 1.4}"/>
<path d="M-56,-62 a16,16 0 0 1 16,-16 h80 a16,16 0 0 1 16,16 v26 q-56,-22 -112,18 Z" fill="#fff" opacity="${hot ? 0.22 : 0.1}"/>
<g stroke="${hot ? "#7a1668" : "#8ea2ff"}" stroke-width="1" opacity="${hot ? 0.3 : 0.22}">${repeat(5, (i) => `<path d="M-44,${-40 + i * 20} h88"/>`)}</g>
${hot ? `<path d="${path(p)}" fill="none" stroke="#fff" stroke-width="13" stroke-linejoin="round" stroke-linecap="round" opacity=".35"/>` : ""}
<path d="${path(p)}" fill="none" stroke="${hot ? "#5a0d58" : "#7df9ff"}" stroke-width="${hot ? 6 : 4}" stroke-linejoin="round" stroke-linecap="round" opacity="${hot ? 1 : 0.85}"/>
${p.map((q) => `<circle cx="${q[0]}" cy="${q[1]}" r="${hot ? 7.5 : 5}" fill="${hot ? "#fff" : "#cffcff"}" stroke="${hot ? "#5a0d58" : "#1b2a7a"}" stroke-width="${hot ? 3 : 1.5}"/>`).join("")}
</g>`; };
  const big = [[30, 262], [78, 196], [126, 232], [174, 128], [222, 164], [270, 84]];
  return `<defs>
<radialGradient id="contour-sky" cx="50%" cy="44%" r="88%"><stop offset="0" stop-color="#3144c8"/><stop offset=".45" stop-color="#1a1670"/><stop offset="1" stop-color="#070420"/></radialGradient>
<radialGradient id="contour-halo" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#ff8be6" stop-opacity=".8"/><stop offset=".5" stop-color="#e040c8" stop-opacity=".22"/><stop offset="1" stop-color="#e040c8" stop-opacity="0"/></radialGradient>
<linearGradient id="contour-card" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#3a4fc0"/><stop offset="1" stop-color="#141a5c"/></linearGradient>
<linearGradient id="contour-hot" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff0fb"/><stop offset=".35" stop-color="#ff8be6"/><stop offset="1" stop-color="#d42fb4"/></linearGradient>
<filter id="contour-blur" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="12"/></filter>
</defs>
<g id="contour-bg">
<rect width="300" height="400" fill="url(#contour-sky)"/>
<g stroke="#a9b8ff" stroke-width="1">${repeat(17, (i) => `<path d="M0,${14 + i * 24} h300" opacity="${i % 2 ? 0.05 : 0.11}"/>`)}${repeat(7, (i) => `<path d="M${30 + i * 48},0 v400" opacity=".05"/>`)}</g>
<path d="${path(big)}" fill="none" stroke="#7df9ff" stroke-width="16" stroke-linejoin="round" stroke-linecap="round" opacity=".07"/>
<path d="${path(big)}" fill="none" stroke="#7df9ff" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" opacity=".4"/>
${big.map((q) => `<circle cx="${q[0]}" cy="${q[1]}" r="4.5" fill="#0d1250" stroke="#7df9ff" stroke-width="1.6" opacity=".7"/>`).join("")}
${repeat(28, () => `<circle cx="${(rnd() * 300).toFixed(0)}" cy="${(rnd() * 400).toFixed(0)}" r="${(rnd() * 1.2 + 0.3).toFixed(1)}" fill="#e1e6ff" opacity="${(rnd() * 0.45 + 0.08).toFixed(2)}"/>`)}
</g>
<g id="contour-mid">
<ellipse cx="152" cy="322" rx="124" ry="15" fill="#02030f" opacity=".6"/>
${card("translate(78 204) rotate(-15)", [18, -8, 30, 6, 40], false)}
${card("translate(224 206) rotate(15)", [-30, 4, -14, 26, 34], false)}
<circle cx="150" cy="170" r="140" fill="url(#contour-halo)"/>
</g>
<g id="contour-hero">
<rect x="92" y="88" width="116" height="170" rx="22" fill="#ff6ad5" opacity=".7" filter="url(#contour-blur)" transform="rotate(-3 150 172)"/>
${card("translate(150 172) rotate(-3) scale(1.22)", [28, -4, 14, -38, -18], true)}
<g stroke="#fff" stroke-linecap="round" stroke-width="2.6">${repeat(8, (i) => { const a = -2.5 + i * 0.27, r0 = 122, r1 = 134 + (i % 2) * 9; return `<path d="M${(150 + Math.cos(a) * r0).toFixed(1)},${(176 + Math.sin(a) * r0).toFixed(1)} L${(150 + Math.cos(a) * r1).toFixed(1)},${(176 + Math.sin(a) * r1).toFixed(1)}" opacity="${i % 2 ? 0.9 : 0.5}"/>`; })}</g>
${repeat(10, () => `<circle cx="${(40 + rnd() * 220).toFixed(0)}" cy="${(40 + rnd() * 240).toFixed(0)}" r="${(rnd() * 1.8 + 0.7).toFixed(1)}" fill="#ffe3fa" opacity="${(rnd() * 0.6 + 0.3).toFixed(2)}"/>`)}
</g>`;
};
