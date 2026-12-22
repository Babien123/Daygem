/** Quickfire: a sum card flashing past, "7 × 8 = 54?", the red WRONG button slammed and glowing. */
export default ({ rnd, repeat }) => {
  const F = `font-family="Arial, Helvetica, sans-serif" font-weight="900" text-anchor="middle"`;
  const btn = (x, y, id, glow) => `<g transform="translate(${x} ${y})">
<ellipse cy="${glow ? 9 : 14}" rx="37" ry="33" fill="#1a0306" opacity=".55"/>
<ellipse cy="${glow ? 5 : 9}" rx="36" ry="33" fill="url(#quickfire-${id}d)"/>
<ellipse rx="36" ry="33" fill="url(#quickfire-${id})"/>
<ellipse rx="35" ry="32" fill="none" stroke="#fff" stroke-opacity=".45" stroke-width="1.5"/>
<path d="M-27,-13 Q-14,-29 8,-29" fill="none" stroke="#fff" stroke-width="3.4" stroke-linecap="round" opacity=".75"/></g>`;
  return `<defs>
<radialGradient id="quickfire-sky" cx="46%" cy="40%" r="88%"><stop offset="0" stop-color="#ff8a2b"/><stop offset=".38" stop-color="#c5341a"/><stop offset=".75" stop-color="#4a0b16"/><stop offset="1" stop-color="#16030b"/></radialGradient>
<radialGradient id="quickfire-halo" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#fff3b0" stop-opacity=".85"/><stop offset=".45" stop-color="#ffb347" stop-opacity=".3"/><stop offset="1" stop-color="#ff7a2a" stop-opacity="0"/></radialGradient>
<radialGradient id="quickfire-rglow" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#ff5a6a" stop-opacity=".95"/><stop offset=".5" stop-color="#ff2f4b" stop-opacity=".3"/><stop offset="1" stop-color="#ff2f4b" stop-opacity="0"/></radialGradient>
<linearGradient id="quickfire-card" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".55" stop-color="#fff1d6"/><stop offset="1" stop-color="#f2c58e"/></linearGradient>
<linearGradient id="quickfire-edge" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d98a45"/><stop offset="1" stop-color="#7a2c12"/></linearGradient>
<radialGradient id="quickfire-no" cx="36%" cy="26%" r="85%"><stop offset="0" stop-color="#ffb0a8"/><stop offset=".4" stop-color="#ff4458"/><stop offset="1" stop-color="#b0102c"/></radialGradient>
<linearGradient id="quickfire-nod" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a00f28"/><stop offset="1" stop-color="#4d0412"/></linearGradient>
<radialGradient id="quickfire-yes" cx="36%" cy="26%" r="85%"><stop offset="0" stop-color="#c9ffd9"/><stop offset=".4" stop-color="#35d684"/><stop offset="1" stop-color="#0b7a4b"/></radialGradient>
<linearGradient id="quickfire-yesd" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0a6e44"/><stop offset="1" stop-color="#033320"/></linearGradient>
<linearGradient id="quickfire-flame" x1="1" y1="0" x2="0" y2="0"><stop offset="0" stop-color="#fff6c2"/><stop offset=".35" stop-color="#ffc64a"/><stop offset="1" stop-color="#ff5a1f" stop-opacity="0"/></linearGradient>
<filter id="quickfire-blur" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="10"/></filter>
</defs>
<g id="quickfire-bg">
<rect width="300" height="400" fill="url(#quickfire-sky)"/>
<g stroke="#ffe0a3" stroke-linecap="round" opacity=".2">${repeat(22, (i) => `<path d="M${(-40 + rnd() * 260).toFixed(0)},${10 + i * 18} h${(30 + rnd() * 130).toFixed(0)}" stroke-width="${(rnd() * 2 + 0.5).toFixed(1)}"/>`)}</g>
<g fill="none" stroke="#ffd27a" opacity=".1">${repeat(5, (i) => `<circle cx="150" cy="150" r="${70 + i * 46}"/>`)}</g>
${repeat(30, () => `<circle cx="${(rnd() * 300).toFixed(0)}" cy="${(rnd() * 400).toFixed(0)}" r="${(rnd() * 1.4 + 0.3).toFixed(1)}" fill="#fff0c4" opacity="${(rnd() * 0.5 + 0.1).toFixed(2)}"/>`)}
</g>
<g id="quickfire-mid">
<circle cx="150" cy="140" r="150" fill="url(#quickfire-halo)"/>
<ellipse cx="150" cy="318" rx="120" ry="15" fill="#0d0105" opacity=".55"/>
<g transform="rotate(-7 150 140)">
${repeat(7, (i) => { const y = 84 + i * 17 + rnd() * 6; const w = 70 + rnd() * 80; return `<path d="M62,${(y - 8).toFixed(0)} Q${(40 - w / 2).toFixed(0)},${(y - 5).toFixed(0)} ${(40 - w).toFixed(0)},${y.toFixed(0)} Q${(40 - w / 2).toFixed(0)},${(y + 4).toFixed(0)} 62,${(y + 8).toFixed(0)}Z" fill="url(#quickfire-flame)" opacity="${(0.55 + rnd() * 0.4).toFixed(2)}"/>`; })}
${repeat(4, (i) => `<rect x="${52 - (i + 1) * 13}" y="72" width="196" height="136" rx="20" fill="#ffd27a" opacity="${(0.16 - i * 0.035).toFixed(3)}"/>`)}
</g>
<circle cx="205" cy="250" r="64" fill="url(#quickfire-rglow)"/>
</g>
<g id="quickfire-hero">
<g transform="rotate(-7 150 140)">
<rect x="58" y="84" width="196" height="136" rx="20" fill="#1c0408" opacity=".5" filter="url(#quickfire-blur)"/>
<rect x="52" y="79" width="196" height="136" rx="20" fill="url(#quickfire-edge)"/>
<rect x="52" y="72" width="196" height="136" rx="20" fill="url(#quickfire-card)"/>
<rect x="53.2" y="73.2" width="193.6" height="133.6" rx="19" fill="none" stroke="#fff" stroke-width="1.8" opacity=".9"/>
<path d="M52,150 L52,92 Q52,72 72,72 L200,72 Z" fill="#fff" opacity=".45"/>
<text x="150" y="131" font-size="56" fill="#2a0d14" ${F}>7 × 8</text>
<text x="132" y="190" font-size="52" fill="#d8203c" ${F}>= 54</text>
<text x="222" y="192" font-size="58" fill="#ff8a1f" stroke="#7a2c12" stroke-width="1.5" ${F}>?</text>
</g>
${btn(96, 252, "yes", 0)}
<path d="M80,252 l12,13 l22,-27" fill="none" stroke="#063d26" stroke-width="10" stroke-linecap="round" stroke-linejoin="round" opacity=".45" transform="translate(1.5 2.5)"/>
<path d="M80,252 l12,13 l22,-27" fill="none" stroke="#fff" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>
${btn(205, 256, "no", 1)}
<path d="M191,242 l28,28 M219,242 l-28,28" fill="none" stroke="#5a0414" stroke-width="10" stroke-linecap="round" opacity=".45" transform="translate(1.5 2.5)"/>
<path d="M191,242 l28,28 M219,242 l-28,28" fill="none" stroke="#fff" stroke-width="9" stroke-linecap="round"/>
<g stroke="#fff2c9" stroke-linecap="round" stroke-width="3">${repeat(9, (i) => { const a = (-150 + i * 37.5) * Math.PI / 180; const r0 = 46, r1 = 56 + (i % 2) * 9; return `<path d="M${(205 + Math.cos(a) * r0).toFixed(1)},${(256 + Math.sin(a) * r0 * 0.92).toFixed(1)} L${(205 + Math.cos(a) * r1).toFixed(1)},${(256 + Math.sin(a) * r1 * 0.92).toFixed(1)}" opacity="${i % 2 ? 0.9 : 0.6}"/>`; })}</g>
${repeat(14, () => `<circle cx="${(30 + rnd() * 240).toFixed(0)}" cy="${(40 + rnd() * 250).toFixed(0)}" r="${(rnd() * 2 + 0.8).toFixed(1)}" fill="#fff3b8" opacity="${(rnd() * 0.6 + 0.3).toFixed(2)}"/>`)}
</g>`;
};
