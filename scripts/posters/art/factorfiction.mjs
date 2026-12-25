/** Fact or Fiction: a statement card flung to the right, a green FACT seal stamped on it; the red cross waits on the left. */
export default ({ rnd, repeat }) => {
  const card = `<rect x="-72" y="-92" width="144" height="184" rx="16"`;
  return `<defs>
<linearGradient id="factorfiction-sky" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#8a1438"/><stop offset=".42" stop-color="#2a1040"/><stop offset=".6" stop-color="#0c2a40"/><stop offset="1" stop-color="#0a8a5a"/></linearGradient>
<radialGradient id="factorfiction-dark" cx="50%" cy="42%" r="75%"><stop offset="0" stop-color="#06041a" stop-opacity="0"/><stop offset="1" stop-color="#04030f" stop-opacity=".85"/></radialGradient>
<radialGradient id="factorfiction-halo" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#7affb8" stop-opacity=".8"/><stop offset=".5" stop-color="#2fd98a" stop-opacity=".22"/><stop offset="1" stop-color="#2fd98a" stop-opacity="0"/></radialGradient>
<radialGradient id="factorfiction-red" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#ff5a7a" stop-opacity=".6"/><stop offset="1" stop-color="#ff5a7a" stop-opacity="0"/></radialGradient>
<linearGradient id="factorfiction-card" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".55" stop-color="#eef0ff"/><stop offset="1" stop-color="#b8bce8"/></linearGradient>
<linearGradient id="factorfiction-seal" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#8affc0"/><stop offset=".5" stop-color="#22c97a"/><stop offset="1" stop-color="#0a7a4a"/></linearGradient>
<linearGradient id="factorfiction-x" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ff9aa8"/><stop offset="1" stop-color="#c81848"/></linearGradient>
<filter id="factorfiction-blur" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="10"/></filter>
</defs>
<g id="factorfiction-bg">
<rect width="300" height="400" fill="url(#factorfiction-sky)"/>
<rect width="300" height="400" fill="url(#factorfiction-dark)"/>
<g stroke="#ffffff" stroke-linecap="round" opacity=".14">${repeat(16, (i) => `<path d="M${(rnd() * 200 - 30).toFixed(0)},${20 + i * 23} h${(40 + rnd() * 130).toFixed(0)}" stroke-width="${(rnd() * 1.8 + 0.5).toFixed(1)}"/>`)}</g>
${repeat(26, () => `<circle cx="${(rnd() * 300).toFixed(0)}" cy="${(rnd() * 400).toFixed(0)}" r="${(rnd() * 1.2 + 0.3).toFixed(1)}" fill="#fff" opacity="${(rnd() * 0.45 + 0.1).toFixed(2)}"/>`)}
</g>
<g id="factorfiction-mid">
<ellipse cx="160" cy="316" rx="108" ry="13" fill="#02020a" opacity=".6"/>
<circle cx="44" cy="176" r="86" fill="url(#factorfiction-red)"/>
<circle cx="214" cy="150" r="140" fill="url(#factorfiction-halo)"/>
<g transform="translate(46 178) rotate(-8)"><circle r="31" fill="#1a0410" opacity=".6" transform="translate(3 5)"/><circle r="31" fill="url(#factorfiction-x)" stroke="#ffd0d8" stroke-width="1.6" opacity=".9"/><path d="M-12,-12 L12,12 M12,-12 L-12,12" stroke="#fff" stroke-width="8" stroke-linecap="round"/></g>
<g transform="translate(120 190) rotate(-4)">${card} fill="#8088c8" opacity=".5"/></g>
${repeat(5, (i) => `<g transform="translate(${150 - i * 13} ${182 + i * 3}) rotate(${10 - i * 3})">${card} fill="#d8fff0" opacity="${(0.16 - i * 0.028).toFixed(3)}"/></g>`)}
</g>
<g id="factorfiction-hero">
<g transform="translate(166 176) rotate(11)">
${card} fill="#02020a" opacity=".5" transform="translate(7 12)"/>
${card} fill="#6a70b0" transform="translate(0 6)"/>
${card} fill="url(#factorfiction-card)" stroke="#ffffff" stroke-width="2"/>
<g fill="#2a2c5a"><rect x="-52" y="-70" width="104" height="11" rx="5.500" opacity=".8"/><rect x="-52" y="-50" width="84" height="11" rx="5.500" opacity=".8"/><rect x="-52" y="-30" width="96" height="11" rx="5.500" opacity=".5"/><rect x="-52" y="60" width="50" height="8" rx="4" opacity=".3"/></g>
<g transform="translate(18 34) rotate(-16)">
<circle r="50" fill="#2fd98a" opacity=".6" filter="url(#factorfiction-blur)"/>
<circle r="43" fill="#064a2c" opacity=".4" transform="translate(3 5)"/>
<circle r="43" fill="url(#factorfiction-seal)" stroke="#eafff3" stroke-width="2.4"/>
<circle r="35" fill="none" stroke="#eafff3" stroke-width="1.4" stroke-dasharray="3 4" opacity=".8"/>
<path d="M-19,2 L-6,16 L21,-14" fill="none" stroke="#064a2c" stroke-width="12" stroke-linecap="round" stroke-linejoin="round" opacity=".4" transform="translate(2 3)"/>
<path d="M-19,2 L-6,16 L21,-14" fill="none" stroke="#fff" stroke-width="12" stroke-linecap="round" stroke-linejoin="round"/>
<path d="M-32,-20 a38,38 0 0 1 26,-17" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".7"/>
</g>
<path d="M-56,-89.500 h92" stroke="#fff" stroke-width="2" stroke-linecap="round"/>
</g>
<g stroke="#eafff3" stroke-linecap="round" stroke-width="2.6">${repeat(8, (i) => { const a = ((-84 + i * 19) * Math.PI) / 180, x = 190 + Math.cos(a) * 66, y = 214 + Math.sin(a) * 66, l = 8 + (i % 2) * 8; return `<path d="M${x.toFixed(1)},${y.toFixed(1)} l${(Math.cos(a) * l).toFixed(1)},${(Math.sin(a) * l).toFixed(1)}" opacity="${i % 2 ? 0.9 : 0.55}"/>`; })}</g>
${repeat(12, () => `<circle cx="${(180 + rnd() * 110).toFixed(0)}" cy="${(60 + rnd() * 220).toFixed(0)}" r="${(rnd() * 1.6 + 0.6).toFixed(1)}" fill="#d8fff0" opacity="${(rnd() * 0.6 + 0.3).toFixed(2)}"/>`)}
</g>`;
};
