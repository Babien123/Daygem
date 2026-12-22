/** Split: two tall lane pads, the right one struck by a falling light and blazing, the left dark and waiting. */
export default ({ rnd, repeat }) => {
  const slab = (x, w, fill, edge, depth) => `<rect x="${x + 7}" y="${74 + 10}" width="${w}" height="212" rx="22" fill="${depth}"/><rect x="${x}" y="74" width="${w}" height="212" rx="22" fill="${fill}"/><rect x="${x + 1.2}" y="75.2" width="${w - 2.4}" height="209.6" rx="21" fill="none" stroke="${edge}" stroke-width="1.8"/>`;
  return `<defs>
<linearGradient id="split-sky" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#1b1247"/><stop offset=".46" stop-color="#150a2a"/><stop offset=".56" stop-color="#3a0d1f"/><stop offset="1" stop-color="#a02a1c"/></linearGradient>
<radialGradient id="split-halo" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#ffb36b" stop-opacity=".85"/><stop offset=".45" stop-color="#ff5a3c" stop-opacity=".3"/><stop offset="1" stop-color="#ff5a3c" stop-opacity="0"/></radialGradient>
<linearGradient id="split-off" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#4a3f86"/><stop offset=".5" stop-color="#281f55"/><stop offset="1" stop-color="#140d30"/></linearGradient>
<linearGradient id="split-on" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffd9a0"/><stop offset=".35" stop-color="#ff8656"/><stop offset="1" stop-color="#c22a2c"/></linearGradient>
<linearGradient id="split-beam" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#fff3d0" stop-opacity=".85"/></linearGradient>
<radialGradient id="split-orb" cx="36%" cy="30%" r="75%"><stop offset="0" stop-color="#ffffff"/><stop offset=".45" stop-color="#fff0b8"/><stop offset="1" stop-color="#ffb04a"/></radialGradient>
<filter id="split-blur" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="10"/></filter>
</defs>
<g id="split-bg">
<rect width="300" height="400" fill="url(#split-sky)"/>
<g stroke="#ffc9a8" stroke-linecap="round" opacity=".2">${repeat(20, (i) => `<path d="M${(8 + rnd() * 284).toFixed(0)},${(rnd() * 330 - 20).toFixed(0)} v${(24 + rnd() * 70).toFixed(0)}" stroke-width="${(rnd() * 1.6 + 0.5).toFixed(1)}"/>`)}</g>
<g fill="none" stroke="#ffb9ae" stroke-width="1">${repeat(5, (i) => `<circle cx="212" cy="172" r="${70 + i * 42}" opacity="${(0.13 - i * 0.022).toFixed(3)}"/>`)}</g>
${repeat(24, () => `<circle cx="${(rnd() * 300).toFixed(0)}" cy="${(rnd() * 400).toFixed(0)}" r="${(rnd() * 1.2 + 0.3).toFixed(1)}" fill="#ffe3da" opacity="${(rnd() * 0.45 + 0.1).toFixed(2)}"/>`)}
</g>
<g id="split-mid">
<ellipse cx="152" cy="318" rx="128" ry="17" fill="#04020a" opacity=".65"/>
<circle cx="212" cy="172" r="138" fill="url(#split-halo)"/>
<g transform="rotate(-6 88 180)">
<rect x="34" y="80" width="108" height="212" rx="22" fill="#05020e" opacity=".5" filter="url(#split-blur)"/>
${slab(34, 104, "url(#split-off)", "#8f84d6", "#0c0722")}
<path d="M56,78 h46" stroke="#fff" stroke-width="1.6" stroke-linecap="round" opacity=".45"/>
<circle cx="86" cy="180" r="27" fill="#120b2c" stroke="#5a4fa0" stroke-width="2"/>
<circle cx="86" cy="180" r="15" fill="none" stroke="#5a4fa0" stroke-width="1.4" opacity=".7"/>
<path d="M48,100 L122,100 L60,268 L48,268Z" fill="#fff" opacity=".045"/>
</g>
</g>
<g id="split-hero">
<g transform="rotate(5 212 176)">
<rect x="160" y="70" width="108" height="212" rx="22" fill="#ff6a3c" opacity=".55" filter="url(#split-blur)"/>
${slab(160, 104, "url(#split-on)", "#fff1d6", "#5e0f1c")}
<path d="M174,96 L246,96 L186,262 L174,262Z" fill="#fff" opacity=".13"/>
<path d="M194,-40 L230,-40 L222,170 L202,170Z" fill="url(#split-beam)" opacity=".75"/>
<path d="M208,-40 h8 l-2,206 h-4Z" fill="#fff" opacity=".7"/>
<g fill="none" stroke="#fff6dc">${repeat(3, (i) => `<circle cx="212" cy="176" r="${36 + i * 13}" stroke-width="${(3 - i * 0.9).toFixed(1)}" opacity="${(0.8 - i * 0.25).toFixed(2)}"/>`)}</g>
<circle cx="212" cy="176" r="44" fill="#fff0b8" opacity=".6" filter="url(#split-blur)"/>
<circle cx="212" cy="176" r="27" fill="url(#split-orb)"/>
<circle cx="204" cy="167" r="6" fill="#fff"/>
<path d="M182,72 h52" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".9"/>
</g>
<g stroke="#fff3cf" stroke-linecap="round" stroke-width="2.6">${repeat(12, (i) => { const a = (i * 30 + 12) * Math.PI / 180, r0 = 62 + (i % 2) * 6, r1 = r0 + 10 + (i % 3) * 7; return `<path d="M${(212 + Math.cos(a) * r0).toFixed(1)},${(176 + Math.sin(a) * r0).toFixed(1)} L${(212 + Math.cos(a) * r1).toFixed(1)},${(176 + Math.sin(a) * r1).toFixed(1)}" opacity="${i % 2 ? 0.9 : 0.5}"/>`; })}</g>
${repeat(12, () => `<circle cx="${(150 + rnd() * 130).toFixed(0)}" cy="${(50 + rnd() * 230).toFixed(0)}" r="${(rnd() * 2 + 0.7).toFixed(1)}" fill="#fff3cf" opacity="${(rnd() * 0.6 + 0.3).toFixed(2)}"/>`)}
</g>`;
};
