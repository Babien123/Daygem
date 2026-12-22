/** Solve: a framed slate with 3x + 4 = 19 chalked on it; the answer x = 5 is being ringed in gold chalk. */
export default ({ rnd, repeat }) => {
  const F = `font-family="Arial, Helvetica, sans-serif" font-weight="900" text-anchor="middle"`;
  return `<defs>
<radialGradient id="solve-sky" cx="50%" cy="40%" r="88%"><stop offset="0" stop-color="#8fae2c"/><stop offset=".4" stop-color="#2f5a1c"/><stop offset="1" stop-color="#050f07"/></radialGradient>
<radialGradient id="solve-halo" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#fff6b0" stop-opacity=".9"/><stop offset=".5" stop-color="#ffd24a" stop-opacity=".28"/><stop offset="1" stop-color="#ffd24a" stop-opacity="0"/></radialGradient>
<linearGradient id="solve-wood" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffd9a0"/><stop offset=".35" stop-color="#c9843c"/><stop offset="1" stop-color="#5e300e"/></linearGradient>
<linearGradient id="solve-slate" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#2f5347"/><stop offset=".5" stop-color="#163029"/><stop offset="1" stop-color="#0a1a16"/></linearGradient>
<linearGradient id="solve-gold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fffbd6"/><stop offset="1" stop-color="#ffb52e"/></linearGradient>
<linearGradient id="solve-chalk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".6" stop-color="#ffe9a8"/><stop offset="1" stop-color="#c9963c"/></linearGradient>
<filter id="solve-blur" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="9"/></filter>
</defs>
<g id="solve-bg">
<rect width="300" height="400" fill="url(#solve-sky)"/>
<g stroke="#e9ffb0" stroke-width="1" opacity=".08">${repeat(11, (i) => `<path d="M${i * 30},0 V400 M0,${i * 40} H300"/>`)}</g>
<g fill="none" stroke="#f0ffc4" stroke-width="1.4" stroke-linecap="round" opacity=".12"><path d="M20,60 q14,-18 28,0 t28,0"/><path d="M232,320 l20,-20 m-20,0 l20,20"/><path d="M236,52 h28 m-14,-14 v28"/><path d="M26,300 h26 m-26,10 h26"/><circle cx="270" cy="250" r="12"/><path d="M40,222 l10,16 l10,-28"/></g>
${repeat(30, () => `<circle cx="${(rnd() * 300).toFixed(0)}" cy="${(rnd() * 400).toFixed(0)}" r="${(rnd() * 1.3 + 0.3).toFixed(1)}" fill="#f6ffdc" opacity="${(rnd() * 0.5 + 0.1).toFixed(2)}"/>`)}
</g>
<g id="solve-mid">
<circle cx="150" cy="176" r="168" fill="url(#solve-halo)" opacity=".7"/>
<ellipse cx="150" cy="320" rx="122" ry="14" fill="#020603" opacity=".6"/>
<g transform="translate(150 172) rotate(-5)">
<rect x="-120" y="-84" width="252" height="192" rx="16" fill="#020604" opacity=".65" filter="url(#solve-blur)"/>
<rect x="-126" y="-88" width="252" height="186" rx="16" fill="#3d1e08"/>
<rect x="-126" y="-96" width="252" height="186" rx="16" fill="url(#solve-wood)"/>
<rect x="-124.6" y="-94.6" width="249.2" height="183.2" rx="15" fill="none" stroke="#fff" stroke-width="1.6" opacity=".7"/>
<g stroke="#5e300e" stroke-width="1" opacity=".35"><path d="M-120,-90 H120 M-120,84 H120 M-120,-85 V80 M120,-85 V80"/></g>
<rect x="-113" y="-83" width="226" height="160" rx="7" fill="url(#solve-slate)" stroke="#06100d" stroke-width="2.4"/>
<g stroke="#fff" stroke-linecap="round" opacity=".06">${repeat(9, () => `<path d="M${(-100 + rnd() * 120).toFixed(0)},${(-70 + rnd() * 136).toFixed(0)} q40,${(rnd() * 16 - 8).toFixed(0)} ${(60 + rnd() * 30).toFixed(0)},0" stroke-width="${(6 + rnd() * 10).toFixed(0)}"/>`)}</g>
<path d="M-111,-20 V-81 H20Z" fill="#fff" opacity=".06"/>
</g>
</g>
<g id="solve-hero">
<g transform="translate(150 172) rotate(-5)">
<text x="0" y="-26" font-size="40" fill="#f4f7ea" opacity=".94" ${F}>3x + 4 = 19</text>
<path d="M-98,-8 H98" stroke="#f4f7ea" stroke-width="2" stroke-linecap="round" stroke-dasharray="1 7" opacity=".5"/>
<text x="-36" y="56" font-size="54" fill="#f4f7ea" opacity=".94" ${F}>x =</text>
<circle cx="56" cy="36" r="62" fill="url(#solve-halo)"/>
<path d="M92,22 C84,-6 28,-8 20,30 C13,66 62,82 88,58" fill="none" stroke="#ffd24a" stroke-width="11" stroke-linecap="round" opacity=".28"/>
<path d="M92,22 C84,-6 28,-8 20,30 C13,66 62,82 88,58" fill="none" stroke="url(#solve-gold)" stroke-width="4.6" stroke-linecap="round"/>
<text x="56" y="58" font-size="62" fill="url(#solve-gold)" ${F}>5</text>
</g>
<g transform="translate(239 222) rotate(-48)">
<rect x="-2" y="-4" width="70" height="20" rx="6" fill="#020604" opacity=".5" transform="translate(-4 12)"/>
<rect x="0" y="-9" width="70" height="18" rx="6" fill="url(#solve-chalk)" stroke="#8a6420" stroke-width="1"/>
<path d="M5,-5.5 H64" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/>
<path d="M0,-4 q-6,4 0,8" fill="#ffe9a8"/>
</g>
${repeat(16, () => { const a = rnd() * 6.3, r = rnd() * 30 + 4; return `<circle cx="${(238 + Math.cos(a) * r).toFixed(1)}" cy="${(226 + Math.sin(a) * r).toFixed(1)}" r="${(rnd() * 2 + 0.6).toFixed(1)}" fill="#fff3c2" opacity="${(rnd() * 0.6 + 0.3).toFixed(2)}"/>`; })}
${repeat(10, () => `<circle cx="${(30 + rnd() * 240).toFixed(0)}" cy="${(40 + rnd() * 250).toFixed(0)}" r="${(rnd() * 1.6 + 0.6).toFixed(1)}" fill="#fff3c2" opacity="${(rnd() * 0.5 + 0.3).toFixed(2)}"/>`)}
</g>`;
};
