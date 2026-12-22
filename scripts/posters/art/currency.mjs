/** Currency: a banknote with a globe seal fluttering past another country's note, coins spinning off it. */
export default ({ rnd, repeat }) => {
  const note = (grad, stroke, ink, seal) => `<path d="M-108,-56 Q-54,-68 0,-56 T108,-56 V56 Q54,68 0,56 T-108,56Z" fill="#02100a" opacity=".5" transform="translate(6 10)"/>
<path d="M-108,-56 Q-54,-68 0,-56 T108,-56 V56 Q54,68 0,56 T-108,56Z" fill="url(#currency-${grad})" stroke="${stroke}" stroke-width="1.8"/>
<path d="M-99,-47 Q-50,-58 0,-47 T99,-47 V47 Q50,58 0,47 T-99,47Z" fill="none" stroke="${ink}" stroke-width="1.2" stroke-dasharray="3 3" opacity=".6"/>
<path d="M-108,-56 Q-54,-68 0,-56 T108,-56 V56 Q54,68 0,56 T-108,56Z" fill="url(#currency-fold)"/>${seal}`;
  const seal = `<g fill="none" stroke="#0c5a3a" opacity=".5">${repeat(6, (i) => `<ellipse cx="58" cy="2" rx="${34 - i * 5}" ry="${14 + i * 4}" stroke-width=".9"/>`)}</g>
<circle cx="-48" cy="-2" r="33" fill="#0c5a3a" opacity=".35" transform="translate(2 3)"/><circle cx="-48" cy="-2" r="33" fill="url(#currency-globe)" stroke="#f2fff0" stroke-width="2"/>
<g fill="none" stroke="#eafff0" stroke-width="1.3" opacity=".85"><ellipse cx="-48" cy="-2" rx="13" ry="33"/><ellipse cx="-48" cy="-2" rx="25" ry="33"/><path d="M-81,-2 h66 M-77,-18 h58 M-77,14 h58"/></g>
<path d="M-70,-20 a30,30 0 0 1 20,-13" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".7"/>
<g fill="#0c5a3a" opacity=".6"><rect x="6" y="-34" width="80" height="7" rx="3.5"/><rect x="26" y="28" width="60" height="5" rx="2.5"/><rect x="-92" y="38" width="30" height="5" rx="2.5"/></g>`;
  const coin = (x, y, r, sq, rot, ch) => `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${sq} 1)"><circle r="${r}" fill="#04140c" opacity=".45" transform="translate(3 5)"/><circle r="${r}" fill="#9a5a0c" transform="translate(${(2.5 / sq).toFixed(1)} 2)"/><circle r="${r}" fill="url(#currency-gold)" stroke="#fff8d0" stroke-width="1.4"/><circle r="${(r * 0.74).toFixed(1)}" fill="none" stroke="#a8640c" stroke-width="1.4" opacity=".7"/><path d="M${(-r * 0.6).toFixed(1)},${(-r * 0.5).toFixed(1)} a${r * 0.8},${r * 0.8} 0 0 1 ${(r * 0.7).toFixed(1)},${(-r * 0.3).toFixed(1)}" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" opacity=".85"/>${ch ? `<text y="${(r * 0.36).toFixed(1)}" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-weight="900" font-size="${r}" fill="#7a4406">${ch}</text>` : ""}</g>`;
  return `<defs>
<radialGradient id="currency-sky" cx="44%" cy="40%" r="90%"><stop offset="0" stop-color="#16a06a"/><stop offset=".45" stop-color="#0a5a44"/><stop offset="1" stop-color="#031a18"/></radialGradient>
<radialGradient id="currency-halo" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#f4ffb0" stop-opacity=".7"/><stop offset=".5" stop-color="#8affa0" stop-opacity=".2"/><stop offset="1" stop-color="#8affa0" stop-opacity="0"/></radialGradient>
<linearGradient id="currency-note" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f6ffd8"/><stop offset=".5" stop-color="#b8eca0"/><stop offset="1" stop-color="#5cba78"/></linearGradient>
<linearGradient id="currency-note2" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffd0e0"/><stop offset="1" stop-color="#9a4a9a"/></linearGradient>
<linearGradient id="currency-fold" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity=".3"/><stop offset=".25" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#063a24" stop-opacity=".22"/><stop offset=".75" stop-color="#fff" stop-opacity=".2"/><stop offset="1" stop-color="#063a24" stop-opacity=".3"/></linearGradient>
<radialGradient id="currency-globe" cx="35%" cy="30%" r="80%"><stop offset="0" stop-color="#7ae8b0"/><stop offset=".6" stop-color="#1c9a68"/><stop offset="1" stop-color="#0a5a40"/></radialGradient>
<linearGradient id="currency-gold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff6c0"/><stop offset=".45" stop-color="#ffcb45"/><stop offset="1" stop-color="#d98414"/></linearGradient>
<filter id="currency-blur" x="-40%" y="-60%" width="180%" height="220%"><feGaussianBlur stdDeviation="10"/></filter>
</defs>
<g id="currency-bg">
<rect width="300" height="400" fill="url(#currency-sky)"/>
<g fill="none" stroke="#b8ffd0" stroke-width=".7" opacity=".16">${repeat(9, (i) => `<circle cx="150" cy="176" r="${40 + i * 24}"/>`)}${repeat(12, (i) => { const a = (i * Math.PI) / 6; return `<path d="M${(150 + Math.cos(a) * 40).toFixed(0)},${(176 + Math.sin(a) * 40).toFixed(0)} L${(150 + Math.cos(a) * 260).toFixed(0)},${(176 + Math.sin(a) * 260).toFixed(0)}"/>`; })}</g>
${repeat(26, () => `<circle cx="${(rnd() * 300).toFixed(0)}" cy="${(rnd() * 400).toFixed(0)}" r="${(rnd() * 1.2 + 0.3).toFixed(1)}" fill="#e6ffe0" opacity="${(rnd() * 0.5 + 0.1).toFixed(2)}"/>`)}
</g>
<g id="currency-mid">
<ellipse cx="150" cy="314" rx="112" ry="13" fill="#01100c" opacity=".6"/>
<circle cx="150" cy="172" r="142" fill="url(#currency-halo)"/>
<g transform="translate(160 128) rotate(13) scale(.94)" opacity=".92">${note("note2", "#ffe6f0", "#5a1a5a", `<circle cx="-50" r="26" fill="#5a1a5a" opacity=".35"/><g fill="#5a1a5a" opacity=".45"><rect x="0" y="-30" width="84" height="7" rx="3.5"/><rect x="20" y="24" width="64" height="5" rx="2.5"/></g>`)}</g>
</g>
<g id="currency-hero">
<path d="M-108,-56 Q-54,-68 0,-56 T108,-56 V56 Q54,68 0,56 T-108,56Z" fill="#c8ff8a" opacity=".45" filter="url(#currency-blur)" transform="translate(146 196) rotate(-11)"/>
<g transform="translate(146 196) rotate(-11)">${note("note", "#ffffff", "#0c5a3a", seal)}</g>
${repeat(4, (i) => `<circle cx="${(236 - i * 9).toFixed(0)}" cy="${(92 + i * 12).toFixed(0)}" r="21" fill="#ffd76a" opacity="${(0.16 - i * 0.035).toFixed(3)}"/>`)}
${coin(240, 84, 23, 1, -12, "€")}${coin(62, 100, 17, 0.55, 24, "")}${coin(232, 268, 19, 0.8, 16, "¥")}${coin(48, 262, 14, 1, -10, "$")}
<g stroke="#fffbd0" stroke-linecap="round" stroke-width="2.4"><path d="M268,60 l9,-9 M274,78 l13,-3 M254,52 l3,-12"/></g>
${repeat(12, () => `<circle cx="${(30 + rnd() * 240).toFixed(0)}" cy="${(50 + rnd() * 240).toFixed(0)}" r="${(rnd() * 1.6 + 0.6).toFixed(1)}" fill="#fff8c0" opacity="${(rnd() * 0.6 + 0.3).toFixed(2)}"/>`)}
</g>`;
};
