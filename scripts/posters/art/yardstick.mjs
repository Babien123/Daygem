/** Yardstick: a white rod to match, and a gold one being pulled out along its rail the other way. */
export default ({ rnd, repeat }) => {
  const ax = 38, ay = 128, bx = 206, by = 72; // white reference
  const ox = 62, oy = 278, ex = 220, ey = 152, rx = 282, ry = 102.6; // gold: origin, current end, rail end
  const len = Math.hypot(bx - ax, by - ay), wa = (Math.atan2(by - ay, bx - ax) * 180) / Math.PI, ga = (Math.atan2(ey - oy, ex - ox) * 180) / Math.PI, gl = Math.hypot(ex - ox, ey - oy);
  const rod = (x, y, a, l, g, hi) => `<g transform="translate(${x} ${y}) rotate(${a.toFixed(1)})"><rect x="-9" y="-3" width="${(l + 18).toFixed(0)}" height="18" rx="9" fill="#020308" opacity=".45"/><rect x="-9" y="-9" width="${(l + 18).toFixed(0)}" height="18" rx="9" fill="url(#yardstick-${g})"/><rect x="-2" y="-6.4" width="${(l + 4).toFixed(0)}" height="2.6" rx="1.3" fill="${hi}" opacity=".9"/></g>`;
  return `<defs>
<radialGradient id="yardstick-sky" cx="50%" cy="42%" r="92%"><stop offset="0" stop-color="#46506e"/><stop offset=".5" stop-color="#1c2236"/><stop offset="1" stop-color="#06070e"/></radialGradient>
<linearGradient id="yardstick-w" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".55" stop-color="#e6e9f4"/><stop offset="1" stop-color="#8f97b8"/></linearGradient>
<linearGradient id="yardstick-g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff3b8"/><stop offset=".5" stop-color="#ffc03a"/><stop offset="1" stop-color="#b85a0a"/></linearGradient>
<radialGradient id="yardstick-halo"><stop offset="0" stop-color="#ffe9a0" stop-opacity=".95"/><stop offset=".3" stop-color="#ffc85a" stop-opacity=".45"/><stop offset="1" stop-color="#ffc85a" stop-opacity="0"/></radialGradient>
<radialGradient id="yardstick-knob" cx="34%" cy="28%" r="80%"><stop offset="0" stop-color="#ffffff"/><stop offset=".5" stop-color="#fff0c0"/><stop offset="1" stop-color="#e09a2a"/></radialGradient>
<radialGradient id="yardstick-dot" cx="34%" cy="28%" r="80%"><stop offset="0" stop-color="#fffbe0"/><stop offset=".45" stop-color="#ffc03a"/><stop offset="1" stop-color="#a84a08"/></radialGradient>
<filter id="yardstick-blur" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="8"/></filter>
</defs>
<g id="yardstick-bg">
<rect width="300" height="400" fill="url(#yardstick-sky)"/>
<g stroke="#b9c6ff" stroke-width=".7" opacity=".12">${repeat(13, (i) => `<path d="M${i * 25},0 V400"/>`)}${repeat(17, (i) => `<path d="M0,${i * 25} H300"/>`)}</g>
<g stroke="#b9c6ff" stroke-width="1" opacity=".16">${repeat(4, (i) => `<path d="M${i * 100},0 V400 M0,${i * 100 + 50} H300"/>`)}</g>
${repeat(28, () => `<circle cx="${(rnd() * 300).toFixed(0)}" cy="${(rnd() * 400).toFixed(0)}" r="${(rnd() * 1.2 + 0.3).toFixed(1)}" fill="#e4e9ff" opacity="${(rnd() * 0.45 + 0.08).toFixed(2)}"/>`)}
</g>
<g id="yardstick-mid">
<ellipse cx="150" cy="334" rx="110" ry="12" fill="#010206" opacity=".55"/>
<circle cx="${ex}" cy="${ey}" r="120" fill="url(#yardstick-halo)" opacity=".7"/>
<path d="M${ox},${oy} L${rx},${ry}" stroke="#04050c" stroke-width="9" stroke-linecap="round" opacity=".6"/>
<path d="M${ox},${oy} L${rx},${ry}" stroke="#c9d3ff" stroke-width="2" stroke-dasharray="2 7" stroke-linecap="round" opacity=".8"/>
<g transform="translate(${ax} ${ay}) rotate(${wa.toFixed(1)})" stroke="#e4e9ff" stroke-linecap="round" opacity=".7"><path d="M0,-18 V-34 M${len.toFixed(0)},-18 V-34" stroke-width="2"/><path d="M4,-26 H${(len - 4).toFixed(0)}" stroke-width="1.2" stroke-dasharray="2 5"/></g>
</g>
<g id="yardstick-hero">
${rod(ax, ay, wa, len, "w", "#fff")}
<path d="M${ox},${oy} L${ex},${ey}" stroke="#ffb43a" stroke-width="30" stroke-linecap="round" opacity=".5" filter="url(#yardstick-blur)"/>
${rod(ox, oy, ga, gl, "g", "#fffbe0")}
<g transform="translate(${ex} ${ey}) rotate(${ga.toFixed(1)})" stroke="#fff3c8" stroke-linecap="round" stroke-width="2.2">${repeat(5, (i) => `<path d="M${-30 - i * 22},${i % 2 ? 17 : -17} h${-12 - (i % 3) * 6}" opacity="${(0.8 - i * 0.13).toFixed(2)}"/>`)}<path d="M26,0 h14 M33,-6 l8,6 l-8,6" fill="none" stroke-linejoin="round" stroke-width="2.6"/></g>
<circle cx="${ox}" cy="${oy}" r="17" fill="#1a0a02" opacity=".6"/><circle cx="${ox}" cy="${oy}" r="14" fill="url(#yardstick-dot)"/><circle cx="${ox - 4}" cy="${oy - 5}" r="3.6" fill="#fff" opacity=".9"/>
<circle cx="${ex}" cy="${ey}" r="26" fill="none" stroke="#fff3c8" stroke-width="1.4" opacity=".6"/>
<circle cx="${ex + 2}" cy="${ey + 4}" r="16" fill="#1a0a02" opacity=".5"/>
<circle cx="${ex}" cy="${ey}" r="15" fill="url(#yardstick-knob)" stroke="#fff" stroke-width="1.5"/><circle cx="${ex - 4}" cy="${ey - 5}" r="4" fill="#fff"/>
<g transform="translate(232 232)"><rect x="-34" y="-20" width="68" height="40" rx="12" fill="#0a0c18" stroke="#ffc85a" stroke-width="1.6"/><rect x="-29" y="-16" width="58" height="12" rx="6" fill="#fff" opacity=".07"/>
<text x="0" y="10" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-weight="900" font-size="27" fill="#ffe9a8">= ?</text></g>
</g>`;
};
