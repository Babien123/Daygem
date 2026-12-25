/** Last Orders: a guest at the café counter, the order hanging in a speech bubble: one steaming coffee. Who wanted what? */
export default ({ rnd, repeat }) => {
  const face = (x, y, s, smile) => `<g transform="translate(${x} ${y}) scale(${s})"><circle cx="-10" cy="0" r="5" fill="#1a1016"/><circle cx="10" cy="0" r="5" fill="#1a1016"/><circle cx="-8.5" cy="-1.6" r="1.7" fill="#fff"/><circle cx="11.5" cy="-1.6" r="1.7" fill="#fff"/><path d="${smile ? "M-10,12 Q0,22 10,12" : "M-6,15 H6"}" fill="none" stroke="#1a1016" stroke-width="3.2" stroke-linecap="round"/></g>`;
  return `<defs>
<radialGradient id="lastorders-sky" cx="50%" cy="20%" r="95%"><stop offset="0" stop-color="#c4661c"/><stop offset=".4" stop-color="#6b2a12"/><stop offset="1" stop-color="#170707"/></radialGradient>
<radialGradient id="lastorders-lamp" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#fff0b8" stop-opacity=".85"/><stop offset=".4" stop-color="#ffb84d" stop-opacity=".3"/><stop offset="1" stop-color="#ffb84d" stop-opacity="0"/></radialGradient>
<linearGradient id="lastorders-bub" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fffaf0"/><stop offset=".6" stop-color="#ffe6c2"/><stop offset="1" stop-color="#e3a777"/></linearGradient>
<linearGradient id="lastorders-cup" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".5" stop-color="#e8f1f7"/><stop offset="1" stop-color="#8fa6bd"/></linearGradient>
<radialGradient id="lastorders-cof" cx="40%" cy="35%" r="70%"><stop offset="0" stop-color="#a8683a"/><stop offset="1" stop-color="#4a2410"/></radialGradient>
<radialGradient id="lastorders-g1" cx="32%" cy="26%" r="85%"><stop offset="0" stop-color="#b5e2ff"/><stop offset=".45" stop-color="#4fa5f5"/><stop offset="1" stop-color="#1b4c9e"/></radialGradient>
<linearGradient id="lastorders-g2" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffc2a8"/><stop offset=".45" stop-color="#ff6f5c"/><stop offset="1" stop-color="#a3222f"/></linearGradient>
<linearGradient id="lastorders-wood" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e09a4e"/><stop offset=".12" stop-color="#8a4a20"/><stop offset="1" stop-color="#1c0a08"/></linearGradient>
<filter id="lastorders-blur" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="7"/></filter>
</defs>
<g id="lastorders-bg">
<rect width="300" height="400" fill="url(#lastorders-sky)"/>
<g opacity=".5">${repeat(4, (i) => `<rect x="-10" y="${60 + i * 52}" width="320" height="5" fill="#2a0e08"/><rect x="-10" y="${65 + i * 52}" width="320" height="1" fill="#ffb86a" opacity=".5"/>`)}
${repeat(22, (i) => { const x = 8 + (i % 8) * 38 + rnd() * 10, row = i % 3, h = 16 + rnd() * 18; return `<rect x="${x.toFixed(0)}" y="${(60 + row * 52 - h).toFixed(0)}" width="${(8 + rnd() * 8).toFixed(0)}" height="${h.toFixed(0)}" rx="3" fill="hsl(${(15 + rnd() * 35).toFixed(0)},70%,${(28 + rnd() * 22).toFixed(0)}%)"/>`; })}</g>
<rect width="300" height="400" fill="#2a0c06" opacity=".35"/>
${repeat(16, () => `<circle cx="${(rnd() * 300).toFixed(0)}" cy="${(rnd() * 260).toFixed(0)}" r="${(rnd() * 9 + 2).toFixed(1)}" fill="#ffd27a" opacity="${(rnd() * 0.13 + 0.04).toFixed(2)}"/>`)}
</g>
<g id="lastorders-mid">
<circle cx="150" cy="60" r="190" fill="url(#lastorders-lamp)" opacity=".7"/>
<path d="M150,0 V14" stroke="#1a0906" stroke-width="3"/><path d="M128,30 Q150,2 172,30 Z" fill="#2a100a"/><ellipse cx="150" cy="30" rx="22" ry="4" fill="#fff3c4"/>
<g transform="translate(206 196)">
<path d="M0,-50 L50,44 Q52,52 44,52 H-44 Q-52,52 -50,44 Z" fill="#12050a" opacity=".5" transform="translate(5 7)"/>
<path d="M0,-50 L50,44 Q52,52 44,52 H-44 Q-52,52 -50,44 Z" fill="url(#lastorders-g2)" stroke="#fff" stroke-opacity=".35" stroke-width="1.5" stroke-linejoin="round"/>
<path d="M-4,-36 L-36,24" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".45"/>
${face(0, 16, 0.85, false)}
<g transform="translate(34 -78)"><rect x="-24" y="-23" width="48" height="44" rx="14" fill="#2b1420" stroke="#ff9d8a" stroke-opacity=".6" stroke-width="1.5"/><path d="M-12,20 l-8,14 16,-14z" fill="#2b1420"/><text x="0" y="10" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-weight="900" font-size="30" fill="#ffb09e">?</text></g>
</g>
</g>
<g id="lastorders-hero">
<g transform="translate(96 222)">
<circle cx="0" cy="0" r="62" fill="#3aa0ff" opacity=".35" filter="url(#lastorders-blur)"/>
<circle cx="5" cy="7" r="56" fill="#12050a" opacity=".5"/>
<circle cx="0" cy="0" r="56" fill="url(#lastorders-g1)" stroke="#e6f5ff" stroke-opacity=".5" stroke-width="1.5"/>
<path d="M-42,-22 A48,48 0 0 1 -8,-47" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".7"/>
${face(2, -2, 1.3, true)}
</g>
<g transform="rotate(-4 130 100)">
<path d="M70,28 h112 a26,26 0 0 1 26,26 v76 a26,26 0 0 1 -26,26 h-64 l-30,30 4,-30 h-22 a26,26 0 0 1 -26,-26 v-76 a26,26 0 0 1 26,-26z" fill="#12050a" opacity=".45" transform="translate(6 9)"/>
<path d="M70,28 h112 a26,26 0 0 1 26,26 v76 a26,26 0 0 1 -26,26 h-64 l-30,30 4,-30 h-22 a26,26 0 0 1 -26,-26 v-76 a26,26 0 0 1 26,-26z" fill="url(#lastorders-bub)"/>
<path d="M52,58 a22,22 0 0 1 20,-24 h96" fill="none" stroke="#fff" stroke-width="2.5" stroke-linecap="round"/>
<g fill="none" stroke="#c98f66" stroke-width="5" stroke-linecap="round" opacity=".75"><path d="M108,72 q-9,-11 0,-22 q8,-9 2,-17"/><path d="M130,72 q-9,-12 0,-24 q8,-9 2,-17"/><path d="M151,72 q-8,-10 0,-20"/></g>
<ellipse cx="128" cy="143" rx="58" ry="8" fill="#b07a55" opacity=".55"/>
<ellipse cx="128" cy="139" rx="54" ry="8" fill="url(#lastorders-cup)"/>
<path d="M164,92 h10 a15,15 0 0 1 0,30 h-12" fill="none" stroke="#6f87a1" stroke-width="9"/>
<path d="M164,92 h10 a15,15 0 0 1 0,30 h-12" fill="none" stroke="#f4f9fc" stroke-width="6"/>
<path d="M88,82 h80 v22 a34,34 0 0 1 -34,34 h-12 a34,34 0 0 1 -34,-34z" fill="url(#lastorders-cup)"/>
<ellipse cx="128" cy="82" rx="40" ry="8" fill="#fff"/>
<ellipse cx="128" cy="83" rx="36" ry="6.2" fill="url(#lastorders-cof)"/>
<path d="M108,83 q10,-4 22,0 q-10,4 -22,0z" fill="#e7b98a" opacity=".8"/>
<path d="M96,92 v12 a26,26 0 0 0 10,20" fill="none" stroke="#fff" stroke-width="3.5" stroke-linecap="round" opacity=".9"/>
</g>
<path d="M-10,292 H310 V400 H-10z" fill="url(#lastorders-wood)"/>
<path d="M-10,293 H310" stroke="#ffd9a0" stroke-width="1.5" opacity=".7"/>
${repeat(9, () => `<circle cx="${(30 + rnd() * 240).toFixed(0)}" cy="${(20 + rnd() * 250).toFixed(0)}" r="${(rnd() * 1.6 + 0.5).toFixed(1)}" fill="#fff1c9" opacity="${(rnd() * 0.5 + 0.3).toFixed(2)}"/>`)}
</g>`;
};
