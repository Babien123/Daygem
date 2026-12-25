/** Eclipse: a glowing ball slipping behind a dark wall, the unseen finish line waiting inside. */
export default ({ rnd, repeat }) => {
  const by = 182, br = 50, bx = 110, wx = 116, lx = 222;
  return `<defs>
<radialGradient id="eclipse-sky" cx="30%" cy="46%" r="95%"><stop offset="0" stop-color="#6a2a9c"/><stop offset=".4" stop-color="#2c1058"/><stop offset="1" stop-color="#080316"/></radialGradient>
<radialGradient id="eclipse-halo"><stop offset="0" stop-color="#ffe08a" stop-opacity=".85"/><stop offset=".35" stop-color="#ffb43a" stop-opacity=".4"/><stop offset="1" stop-color="#ff8a3a" stop-opacity="0"/></radialGradient>
<radialGradient id="eclipse-ball" cx="34%" cy="28%" r="80%"><stop offset="0" stop-color="#fffdf0"/><stop offset=".35" stop-color="#ffdf6a"/><stop offset=".8" stop-color="#ff9a1e"/><stop offset="1" stop-color="#b8500a"/></radialGradient>
<linearGradient id="eclipse-wall" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#4a3478"/><stop offset=".4" stop-color="#22143e"/><stop offset="1" stop-color="#0e0820"/></linearGradient>
<linearGradient id="eclipse-spill" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#ffc85a" stop-opacity=".45"/><stop offset=".3" stop-color="#ffc85a" stop-opacity="0"/></linearGradient>
<linearGradient id="eclipse-trail" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#ffc85a" stop-opacity="0"/><stop offset="1" stop-color="#ffe08a" stop-opacity=".75"/></linearGradient>
<linearGradient id="eclipse-floor" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a1a6a"/><stop offset="1" stop-color="#07030f"/></linearGradient>
<filter id="eclipse-blur" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="8"/></filter>
</defs>
<g id="eclipse-bg">
<rect width="300" height="400" fill="url(#eclipse-sky)"/>
${repeat(40, () => `<circle cx="${(rnd() * 300).toFixed(0)}" cy="${(rnd() * 250).toFixed(0)}" r="${(rnd() * 1.1 + 0.3).toFixed(1)}" fill="#e9dcff" opacity="${(rnd() * 0.55 + 0.1).toFixed(2)}"/>`)}
<rect y="282" width="300" height="138" fill="url(#eclipse-floor)"/>
<path d="M0,282 H300" stroke="#b48cff" stroke-width="1" opacity=".5"/>
<g stroke="#b48cff" stroke-width=".8" opacity=".2">${repeat(13, (i) => `<path d="M${150 + (i - 6) * 22},282 L${150 + (i - 6) * 70},400"/>`)}${repeat(5, (i) => `<path d="M0,${290 + i * i * 7 + i * 6} H300"/>`)}</g>
</g>
<g id="eclipse-mid">
<circle cx="${bx - 6}" cy="${by}" r="130" fill="url(#eclipse-halo)"/>
<path d="M-10,${by - br + 4} H${bx} V${by + br - 4} H-10Z" fill="url(#eclipse-trail)" opacity=".55"/>
<g stroke="#fff0c0" stroke-linecap="round" opacity=".75">${repeat(9, (i) => `<path d="M${(rnd() * 50).toFixed(0)},${(by - br + 6 + i * 8.5).toFixed(0)} h${(20 + rnd() * 40).toFixed(0)}" stroke-width="${(rnd() * 1.6 + 0.8).toFixed(1)}" opacity="${(rnd() * 0.5 + 0.3).toFixed(2)}"/>`)}</g>
<ellipse cx="${bx + 20}" cy="296" rx="70" ry="9" fill="#ffb43a" opacity=".28"/>
<ellipse cx="196" cy="300" rx="100" ry="11" fill="#030108" opacity=".7"/>
<g stroke-linecap="round"><path d="M${lx},26 V62 M${lx},292 V306" stroke="#ffb43a" stroke-width="12" opacity=".4" filter="url(#eclipse-blur)"/><path d="M${lx},26 V62 M${lx},292 V306" stroke="#ffd86a" stroke-width="5"/><path d="M${lx},28 V60" stroke="#fff" stroke-width="1.5"/></g>
</g>
<g id="eclipse-hero">
<circle cx="${bx}" cy="${by}" r="${br + 7}" fill="#ffd25a" opacity=".5" filter="url(#eclipse-blur)"/>
<circle cx="${bx}" cy="${by}" r="${br}" fill="url(#eclipse-ball)"/>
<ellipse cx="${bx - 15}" cy="${by - 17}" rx="12" ry="7" fill="#fff" opacity=".9" transform="rotate(-35 ${bx - 15} ${by - 17})"/>
<path d="M${bx - 37},${by + 8} A38,38 0 0 0 ${bx - 8},${by + 37}" fill="none" stroke="#fff3c0" stroke-width="1.5" opacity=".6" stroke-linecap="round"/>
<path d="M${wx + 8},78 H284 V296 H${wx + 8}Z" fill="#030108" opacity=".5"/>
<path d="M${wx},70 H272 a6,6 0 0 1 6,6 V284 a6,6 0 0 1 -6,6 H${wx}Z" fill="url(#eclipse-wall)"/>
<path d="M${wx},70 H272 a6,6 0 0 1 6,6 V284 a6,6 0 0 1 -6,6 H${wx}Z" fill="url(#eclipse-spill)"/>
<g stroke="#0a0518" stroke-width="1.2" opacity=".45">${repeat(4, (i) => `<path d="M${wx},${114 + i * 44} H278"/>`)}</g><g stroke="#8a6ac0" stroke-width=".8" opacity=".3">${repeat(4, (i) => `<path d="M${wx},${115.5 + i * 44} H278"/>`)}</g>
<path d="M${wx},70 V290" stroke="#fff0b8" stroke-width="2.5"/><path d="M${wx},70 V290" stroke="#ffc85a" stroke-width="9" opacity=".35"/>
<path d="M${wx + 2},71.2 H272" stroke="#c9b0ff" stroke-width="1.6" opacity=".8" stroke-linecap="round"/>
<path d="M${lx},76 V284" stroke="#ffd86a" stroke-width="2" stroke-dasharray="3 7" opacity=".7" stroke-linecap="round"/>
${repeat(3, (i) => `<circle cx="${bx + 28 + i * 28}" cy="${by}" r="${br}" fill="none" stroke="#ffe08a" stroke-width="1.6" stroke-dasharray="3 6" opacity="${(0.2 + i * 0.22).toFixed(2)}"/>`)}
<circle cx="${lx}" cy="${by}" r="${br}" fill="#ffd25a" opacity=".1"/>
<g stroke="#fff6d2" stroke-linecap="round" stroke-width="2">${repeat(6, (i) => `<path d="M${wx - 4 - rnd() * 4},${by - 40 + i * 16} l${(-10 - rnd() * 12).toFixed(0)},${((i - 2.5) * 3).toFixed(0)}" opacity="${(rnd() * 0.5 + 0.4).toFixed(2)}"/>`)}</g>
</g>`;
};
