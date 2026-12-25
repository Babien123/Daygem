/** More or Less: a lime "more" arrow shooting up past a magenta "fewer" arrow diving down, over a counted crowd. */
export default ({ rnd, repeat }) => {
  const A = "M0,-96 L58,-30 L26,-30 L26,84 Q26,96 14,96 L-14,96 Q-26,96 -26,84 L-26,-30 L-58,-30Z";
  const arrow = (g, side, edge, hi, d = 1) => `<path d="${A}" fill="#02081a" opacity=".5" transform="translate(${8 * d} ${12 * d})"/>${repeat(5, (i) => `<path d="${A}" fill="${side}" transform="translate(${(5 - i) * 1.6 * d} ${(5 - i) * 2.2 * d})"/>`)}<path d="${A}" fill="url(#moreorless-${g})" stroke="${edge}" stroke-width="2" stroke-linejoin="round"/><path d="M0,-88 L-46,-36" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity="${hi}"/><path d="M-19,-24 V78" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity="${hi * 0.6}"/>`;
  const person = (x, y, s, c, o) => `<g transform="translate(${x} ${y}) scale(${s})" fill="${c}" opacity="${o}"><circle r="7"/><path d="M-12,25 a12,14 0 0 1 24,0Z"/></g>`;
  return `<defs>
<radialGradient id="moreorless-sky" cx="42%" cy="36%" r="92%"><stop offset="0" stop-color="#1596c0"/><stop offset=".45" stop-color="#0c4a80"/><stop offset="1" stop-color="#040c2a"/></radialGradient>
<radialGradient id="moreorless-halo" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#f0ff8a" stop-opacity=".8"/><stop offset=".5" stop-color="#b8f040" stop-opacity=".22"/><stop offset="1" stop-color="#b8f040" stop-opacity="0"/></radialGradient>
<radialGradient id="moreorless-pink" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#ff5aa8" stop-opacity=".6"/><stop offset="1" stop-color="#ff5aa8" stop-opacity="0"/></radialGradient>
<linearGradient id="moreorless-up" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fbffc0"/><stop offset=".4" stop-color="#c8f23c"/><stop offset="1" stop-color="#4fae1c"/></linearGradient>
<linearGradient id="moreorless-down" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#b8145a"/><stop offset=".6" stop-color="#ff4f9a"/><stop offset="1" stop-color="#ffc0d8"/></linearGradient>
<linearGradient id="moreorless-trail" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d8ff6a" stop-opacity=".55"/><stop offset="1" stop-color="#d8ff6a" stop-opacity="0"/></linearGradient>
<linearGradient id="moreorless-trail2" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#ff7ab8" stop-opacity=".5"/><stop offset="1" stop-color="#ff7ab8" stop-opacity="0"/></linearGradient>
<filter id="moreorless-blur" x="-60%" y="-40%" width="220%" height="180%"><feGaussianBlur stdDeviation="10"/></filter>
</defs>
<g id="moreorless-bg">
<rect width="300" height="400" fill="url(#moreorless-sky)"/>
<g stroke="#a8e4ff" stroke-width=".7" opacity=".14">${repeat(10, (i) => `<path d="M${i * 32 + 6},0 V400"/>`)}${repeat(13, (i) => `<path d="M0,${i * 32 + 8} H300"/>`)}</g>
<g stroke="#d8f4ff" stroke-linecap="round" opacity=".2">${repeat(12, () => `<path d="M${(rnd() * 300).toFixed(0)},${(rnd() * 330).toFixed(0)} v${(20 + rnd() * 60).toFixed(0)}" stroke-width="${(rnd() * 1.6 + 0.5).toFixed(1)}"/>`)}</g>
${repeat(24, () => `<circle cx="${(rnd() * 300).toFixed(0)}" cy="${(rnd() * 400).toFixed(0)}" r="${(rnd() * 1.2 + 0.3).toFixed(1)}" fill="#e0f8ff" opacity="${(rnd() * 0.5 + 0.1).toFixed(2)}"/>`)}
</g>
<g id="moreorless-mid">
<circle cx="112" cy="140" r="140" fill="url(#moreorless-halo)"/>
<circle cx="214" cy="232" r="100" fill="url(#moreorless-pink)"/>
${repeat(3, (r) => repeat(r % 2 ? 7 : 8, (c) => person((r % 2 ? 36 : 16) + c * 38, 262 + r * 30, 0.8 + r * 0.14, ["#7ad8f0", "#4fb4e0", "#a8ecff"][(r + c) % 3], 0.55 + r * 0.12)))}
<rect x="74" y="190" width="64" height="150" fill="url(#moreorless-trail)" transform="rotate(-7 106 160)"/>
<rect x="170" y="20" width="56" height="130" fill="url(#moreorless-trail2)" transform="rotate(-7 198 206)"/>
<g transform="translate(206 204) rotate(173) scale(.82)">${arrow("down", "#7a0c3c", "#ffd8e6", 0, -1)}</g>
<path d="M178,128 V250" stroke="#fff" stroke-width="2.400" stroke-linecap="round" opacity=".5" transform="rotate(-7 198 206)"/>
</g>
<g id="moreorless-hero">
<path d="${A}" fill="#c8f23c" opacity=".55" filter="url(#moreorless-blur)" transform="translate(110 158) rotate(-7)"/>
<g transform="translate(110 158) rotate(-7)">${arrow("up", "#2c7a10", "#fdffe0", 0.85)}</g>
<g stroke="#fbffd0" stroke-linecap="round" stroke-width="2.600"><path d="M150,52 l9,-10 M162,70 l14,-5 M70,48 l-8,-11 M54,68 l-13,-5 M104,36 l0,-13"/></g>
${repeat(12, () => `<circle cx="${(40 + rnd() * 150).toFixed(0)}" cy="${(30 + rnd() * 230).toFixed(0)}" r="${(rnd() * 1.6 + 0.6).toFixed(1)}" fill="#f6ffc0" opacity="${(rnd() * 0.6 + 0.3).toFixed(2)}"/>`)}
</g>`;
};
