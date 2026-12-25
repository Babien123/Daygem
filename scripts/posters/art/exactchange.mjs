/** Exact Change: odd-valued coins (9, 4, 15) tossed onto a stack, one still spinning in the air. */
export default ({ rnd, repeat }) => {
  const F = `font-family="Arial, Helvetica, sans-serif" font-weight="900" text-anchor="middle"`;
  const coin = (x, y, r, sq, rot, m, label, fs, dark) => `<g transform="translate(${x} ${y}) rotate(${rot}) scale(1 ${sq})">
<circle cx="${(r * 0.05).toFixed(1)}" cy="${(r * 0.16 / sq).toFixed(1)}" r="${r}" fill="url(#exactchange-${m}d)"/>
<circle r="${r}" fill="url(#exactchange-${m})"/>
<circle r="${r - 2}" fill="none" stroke="${dark}" stroke-width="3.4" stroke-dasharray="1.6 2.6" opacity=".4"/>
<circle r="${(r * 0.8).toFixed(1)}" fill="none" stroke="${dark}" stroke-width="1.6" opacity=".55"/>
<circle r="${(r * 0.8 - 1.8).toFixed(1)}" fill="none" stroke="#fff" stroke-width="1.2" opacity=".5"/>
<path d="M${(-r * 0.93).toFixed(1)},${(-r * 0.3).toFixed(1)} A${r * 0.97},${r * 0.97} 0 0 1 ${(r * 0.3).toFixed(1)},${(-r * 0.93).toFixed(1)}" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" opacity=".9"/>
<path d="M${(-r * 0.6).toFixed(1)},${(r * 0.1).toFixed(1)} Q0,${(-r * 0.5).toFixed(1)} ${(r * 0.62).toFixed(1)},${(-r * 0.35).toFixed(1)} L${(r * 0.3).toFixed(1)},${(-r * 0.72).toFixed(1)} Q${(-r * 0.4).toFixed(1)},${(-r * 0.8).toFixed(1)} ${(-r * 0.72).toFixed(1)},${(-r * 0.2).toFixed(1)}Z" fill="#fff" opacity=".22"/>
</g>`;
  const lab = (x, y, sq, rot, fs, label, fill) => `<g transform="translate(${x} ${y}) rotate(${rot}) scale(1 ${sq})"><text y="${(fs * 0.36).toFixed(1)}" font-size="${fs}" fill="${fill}" ${F}>${label}</text></g>`;
  const metal = (id, a, b, c, d) => `<radialGradient id="exactchange-${id}" cx="32%" cy="24%" r="95%"><stop offset="0" stop-color="${a}"/><stop offset=".45" stop-color="${b}"/><stop offset="1" stop-color="${c}"/></radialGradient><linearGradient id="exactchange-${id}d" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${c}"/><stop offset="1" stop-color="${d}"/></linearGradient>`;
  const stack = (x, y, n, m) => repeat(n, (i) => { const yy = y - i * 9, dx = ((i * 7) % 5) - 2; return `<path d="M${x - 46 + dx},${yy} v8 a46,13 0 0 0 92,0 v-8Z" fill="url(#exactchange-${m}d)"/><ellipse cx="${x + dx}" cy="${yy}" rx="46" ry="13" fill="url(#exactchange-${m})"/>`; });
  return `<defs>
<radialGradient id="exactchange-sky" cx="50%" cy="40%" r="85%"><stop offset="0" stop-color="#1c9c7c"/><stop offset=".45" stop-color="#0a4f4a"/><stop offset="1" stop-color="#03141a"/></radialGradient>
<radialGradient id="exactchange-halo" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#fff2a8" stop-opacity=".8"/><stop offset=".45" stop-color="#ffcf4a" stop-opacity=".25"/><stop offset="1" stop-color="#ffcf4a" stop-opacity="0"/></radialGradient>
${metal("au", "#fffbe0", "#ffc531", "#c06a10", "#5e2c05")}${metal("ag", "#ffffff", "#c3d3e6", "#6b7f9c", "#2c3a52")}${metal("cu", "#ffe6cf", "#f08a4b", "#96401a", "#45180a")}
<filter id="exactchange-blur" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="9"/></filter>
</defs>
<g id="exactchange-bg">
<rect width="300" height="400" fill="url(#exactchange-sky)"/>
<g fill="none" stroke="#9ff5d6" opacity=".12">${repeat(7, (i) => `<ellipse cx="150" cy="300" rx="${50 + i * 36}" ry="${(50 + i * 36) * 0.3}"/>`)}</g>
<g stroke="#c9ffe9" stroke-width="1" opacity=".07">${repeat(9, (i) => `<path d="M${-60 + i * 50},0 L${40 + i * 50},400"/>`)}</g>
${repeat(30, () => `<circle cx="${(rnd() * 300).toFixed(0)}" cy="${(rnd() * 400).toFixed(0)}" r="${(rnd() * 1.3 + 0.3).toFixed(1)}" fill="#e6fff3" opacity="${(rnd() * 0.45 + 0.1).toFixed(2)}"/>`)}
</g>
<g id="exactchange-mid">
<circle cx="158" cy="160" r="150" fill="url(#exactchange-halo)"/>
<ellipse cx="150" cy="306" rx="120" ry="20" fill="#010a0c" opacity=".6"/>
${stack(92, 290, 4, "cu")}${stack(204, 292, 6, "ag")}
<g fill="none" stroke="#fff3b8" stroke-linecap="round">${repeat(4, (i) => `<path d="M${58 + i * 5},${214 - i * 3} Q${34 + i * 6},${150} ${62 + i * 4},${104 + i * 5}" stroke-width="${4 - i * 0.7}" opacity="${(0.1 + i * 0.07).toFixed(2)}"/>`)}
${repeat(4, (i) => `<path d="M${262 - i * 4},${190 - i * 3} Q${286 - i * 6},${130} ${254 - i * 3},${82 + i * 4}" stroke-width="${3.6 - i * 0.6}" opacity="${(0.1 + i * 0.07).toFixed(2)}"/>`)}</g>
${coin(84, 96, 34, 0.5, -24, "ag", "", 30, "#243247")}
${lab(84, 96, 0.5, -24, 40, "4", "#243247")}
</g>
<g id="exactchange-hero">
${stack(150, 296, 7, "au")}
<ellipse cx="160" cy="180" rx="80" ry="76" fill="#021114" opacity=".55" filter="url(#exactchange-blur)"/>
${coin(228, 92, 37, 0.82, 16, "cu", "", 30, "#4a1a08")}
${lab(228, 92, 0.82, 16, 36, "15", "#4a1a08")}
${coin(150, 168, 78, 0.94, -10, "au", "", 30, "#6b3306")}
${lab(150, 168, 0.94, -10, 96, "9", "#6b3306")}
<path d="M118,104 l4,11 l11,4 l-11,4 l-4,11 l-4,-11 l-11,-4 l11,-4Z" fill="#fff"/>
<path d="M252,150 l2.6,7 l7,2.6 l-7,2.6 l-2.6,7 l-2.6,-7 l-7,-2.6 l7,-2.6Z" fill="#fff" opacity=".9"/>
<path d="M52,214 l2,5.5 l5.5,2 l-5.5,2 l-2,5.5 l-2,-5.5 l-5.5,-2 l5.5,-2Z" fill="#fff" opacity=".8"/>
${repeat(12, () => `<circle cx="${(30 + rnd() * 240).toFixed(0)}" cy="${(40 + rnd() * 230).toFixed(0)}" r="${(rnd() * 1.8 + 0.7).toFixed(1)}" fill="#fff6c4" opacity="${(rnd() * 0.6 + 0.3).toFixed(2)}"/>`)}
</g>`;
};
