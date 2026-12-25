/** Formula: legs on a spider times strings on a violin, and the answer lighting up underneath. */
export default ({ rnd, repeat }) => {
  const legs = [-1, 1].map((s) => repeat(4, (k) => `<path d="M${s * 7},${-3 + k * 3} L${s * (19 + (k % 3) * 2)},${-22 + k * 9} L${s * 30},${-14 + k * 11}"/>`)).join("");
  const spider = `<g fill="none" stroke="#2a1a4a" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round">${legs}</g><ellipse cy="8" rx="11" ry="13" fill="#2a1a4a"/><circle cy="-8" r="7.500" fill="#2a1a4a"/><ellipse cx="-4" cy="4" rx="3" ry="5" fill="#fff" opacity=".3"/>`;
  const violin = `<g transform="rotate(24)"><rect x="-2.500" y="-40" width="5" height="34" rx="2" fill="#2a1a4a"/><rect x="-5" y="-44" width="10" height="8" rx="3" fill="#2a1a4a"/>
<path d="M0,-10 C-15,-10 -15,4 -9,8 C-18,12 -18,32 0,32 C18,32 18,12 9,8 C15,4 15,-10 0,-10Z" fill="#c8641c" stroke="#2a1a4a" stroke-width="2.600"/><path d="M-9,-2 C-8,-7 -3,-8 0,-8" fill="none" stroke="#ffd9a0" stroke-width="2" stroke-linecap="round"/>
<path d="M-3,-38 V24 M-1,-38 V24 M1,-38 V24 M3,-38 V24" stroke="#fff6e0" stroke-width=".9"/><rect x="-6" y="16" width="12" height="2.600" fill="#2a1a4a"/></g>`;
  const card = (x, y, rot, art, n) => `<g transform="translate(${x} ${y}) rotate(${rot})"><rect x="-49" y="-58" width="98" height="116" rx="14" fill="#04030f" opacity=".5" transform="translate(5 9)"/><rect x="-49" y="-52" width="98" height="116" rx="14" fill="#8a80c0"/><rect x="-49" y="-58" width="98" height="116" rx="14" fill="url(#formula-card)" stroke="#fff" stroke-width="1.800"/><path d="M-36,-55.500 h56" stroke="#fff" stroke-width="1.600" stroke-linecap="round"/>
<g transform="translate(0 -10) scale(1.15)">${art}</g><circle cx="30" cy="38" r="15" fill="url(#formula-gold)" stroke="#fff6cf" stroke-width="1.400"/><text x="30" y="45" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-weight="900" font-size="20" fill="#5a2c06">${n}</text><rect x="-36" y="34" width="40" height="6" rx="3" fill="#2a1a4a" opacity=".3"/></g>`;
  return `<defs>
<radialGradient id="formula-sky" cx="50%" cy="40%" r="90%"><stop offset="0" stop-color="#f08a2a"/><stop offset=".45" stop-color="#9a3c12"/><stop offset="1" stop-color="#1c0804"/></radialGradient>
<radialGradient id="formula-halo" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#b0fff0" stop-opacity=".8"/><stop offset=".5" stop-color="#38e8cc" stop-opacity=".22"/><stop offset="1" stop-color="#38e8cc" stop-opacity="0"/></radialGradient>
<linearGradient id="formula-card" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".6" stop-color="#f2eaff"/><stop offset="1" stop-color="#c4b8ec"/></linearGradient>
<linearGradient id="formula-gold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff8cc"/><stop offset=".45" stop-color="#ffd04a"/><stop offset="1" stop-color="#e88a1a"/></linearGradient>
<linearGradient id="formula-ans" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#d8fff6"/><stop offset=".45" stop-color="#4fe8cc"/><stop offset="1" stop-color="#0c8a8a"/></linearGradient>
<filter id="formula-blur" x="-40%" y="-80%" width="180%" height="260%"><feGaussianBlur stdDeviation="10"/></filter>
</defs>
<g id="formula-bg">
<rect width="300" height="400" fill="url(#formula-sky)"/>
<g stroke="#ffc79a" stroke-width=".7" opacity=".13">${repeat(10, (i) => `<path d="M${i * 32 + 6},0 V400"/>`)}${repeat(13, (i) => `<path d="M0,${i * 32 + 8} H300"/>`)}</g>
<g fill="none" stroke="#ffd9b8" stroke-width="2.200" stroke-linecap="round" opacity=".2"><path d="M22,30 h16 M30,22 v16 M258,44 h18 M24,300 l14,14 M38,300 l-14,14 M262,292 h16 M262,300 h16 M270,150 h14 M20,196 h12"/><circle cx="277" cy="143" r="1.600"/><circle cx="277" cy="157" r="1.600"/></g>
${repeat(26, () => `<circle cx="${(rnd() * 300).toFixed(0)}" cy="${(rnd() * 400).toFixed(0)}" r="${(rnd() * 1.2 + 0.3).toFixed(1)}" fill="#ffe6d0" opacity="${(rnd() * 0.5 + 0.1).toFixed(2)}"/>`)}
</g>
<g id="formula-mid">
<ellipse cx="150" cy="316" rx="112" ry="13" fill="#0a0208" opacity=".6"/>
<circle cx="150" cy="236" r="130" fill="url(#formula-halo)"/>
${card(82, 122, -9, spider, 8)}${card(218, 122, 9, violin, 4)}
</g>
<g id="formula-hero">
<circle cx="150" cy="118" r="27" fill="#16040f" opacity=".5" transform="translate(3 5)"/><circle cx="150" cy="118" r="27" fill="url(#formula-gold)" stroke="#fffbe0" stroke-width="2"/>
<path d="M139,107 L161,129 M161,107 L139,129" stroke="#5a2c06" stroke-width="8" stroke-linecap="round"/><path d="M132,104 a24,24 0 0 1 16,-11" fill="none" stroke="#fff" stroke-width="2.600" stroke-linecap="round" opacity=".8"/>
<g transform="translate(150 238) rotate(-3)">
<rect x="-86" y="-38" width="172" height="76" rx="20" fill="#38e8cc" opacity=".75" filter="url(#formula-blur)"/>
<rect x="-86" y="-38" width="172" height="76" rx="20" fill="#0a0208" opacity=".5" transform="translate(5 10)"/>
<rect x="-86" y="-31" width="172" height="76" rx="20" fill="#075a60"/>
<rect x="-86" y="-38" width="172" height="76" rx="20" fill="url(#formula-ans)" stroke="#f0fffb" stroke-width="2.200"/>
<path d="M-66,-35.200 h100" stroke="#fff" stroke-width="2" stroke-linecap="round"/>
<path d="M-60,-8 h30 M-60,8 h30" stroke="#063a44" stroke-width="8" stroke-linecap="round"/>
<text x="22" y="21" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-weight="900" font-size="60" fill="#063a44">32</text>
</g>
<g stroke="#eafffb" stroke-linecap="round" stroke-width="2.600"><path d="M244,196 l10,-9 M250,214 l14,-3 M56,200 l-11,-8 M50,218 l-14,-1 M232,184 l4,-12"/></g>
${repeat(12, () => `<circle cx="${(40 + rnd() * 220).toFixed(0)}" cy="${(170 + rnd() * 120).toFixed(0)}" r="${(rnd() * 1.6 + 0.6).toFixed(1)}" fill="#d8fff6" opacity="${(rnd() * 0.6 + 0.3).toFixed(2)}"/>`)}
</g>`;
};
