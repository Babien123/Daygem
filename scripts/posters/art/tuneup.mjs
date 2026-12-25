/** Tune Up: a heavy tuning knob turned almost onto the mark, with two rippling tone rings about to fall into step. */
export default ({ rnd, repeat }) => {
  const cx = 150, cy = 184;
  const P = (deg, r) => `${(cx + Math.cos((deg * Math.PI) / 180) * r).toFixed(1)},${(cy + Math.sin((deg * Math.PI) / 180) * r).toFixed(1)}`;
  const wavy = (R, A, ph) => { const o = ph / 12; let d = `M${P(o, R)}`; for (let k = 0; k < 24; k++) d += `Q${P(o + k * 15 + 7.5, R + (k % 2 ? -2 : 2) * A)} ${P(o + k * 15 + 15, R)}`; return d + "Z"; };
  const ptr = -68;
  return `<defs>
<radialGradient id="tuneup-sky" cx="50%" cy="44%" r="88%"><stop offset="0" stop-color="#12b89c"/><stop offset=".42" stop-color="#0a5a70"/><stop offset=".8" stop-color="#0a1c48"/><stop offset="1" stop-color="#05061c"/></radialGradient>
<radialGradient id="tuneup-halo" cx="50%" cy="50%" r="50%"><stop offset=".45" stop-color="#ff8be6" stop-opacity=".6"/><stop offset=".75" stop-color="#ff6ad5" stop-opacity=".16"/><stop offset="1" stop-color="#ff6ad5" stop-opacity="0"/></radialGradient>
<linearGradient id="tuneup-skirt" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffe1fa"/><stop offset=".3" stop-color="#ff6ad5"/><stop offset="1" stop-color="#5a0c58"/></linearGradient>
<radialGradient id="tuneup-cap" cx="36%" cy="28%" r="90%"><stop offset="0" stop-color="#ff9be8"/><stop offset=".45" stop-color="#d42fb4"/><stop offset="1" stop-color="#4a0a50"/></radialGradient>
<radialGradient id="tuneup-dish" cx="60%" cy="68%" r="80%"><stop offset="0" stop-color="#ff8be6"/><stop offset="1" stop-color="#8a1478"/></radialGradient>
<radialGradient id="tuneup-led" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#fff"/><stop offset=".45" stop-color="#7df9ff"/><stop offset="1" stop-color="#7df9ff" stop-opacity="0"/></radialGradient>
<filter id="tuneup-blur" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="8"/></filter>
</defs>
<g id="tuneup-bg">
<rect width="300" height="400" fill="url(#tuneup-sky)"/>
<g fill="none" stroke="#a8ffe8">${repeat(6, (i) => `<circle cx="${cx}" cy="${cy}" r="${150 + i * 26}" stroke-width="1" opacity="${(0.16 - i * 0.022).toFixed(3)}"/>`)}</g>
${repeat(30, () => `<circle cx="${(rnd() * 300).toFixed(0)}" cy="${(rnd() * 400).toFixed(0)}" r="${(rnd() * 1.3 + 0.3).toFixed(1)}" fill="#e1fff8" opacity="${(rnd() * 0.45 + 0.08).toFixed(2)}"/>`)}
</g>
<g id="tuneup-mid">
<circle cx="${cx}" cy="${cy}" r="150" fill="url(#tuneup-halo)"/>
<ellipse cx="156" cy="326" rx="104" ry="13" fill="#02040f" opacity=".55"/>
<path d="${wavy(121, 7, 0)}" fill="none" stroke="#ffffff" stroke-width="7" opacity=".3" filter="url(#tuneup-blur)"/>
<path d="${wavy(121, 7, 62)}" fill="none" stroke="#ff8be6" stroke-width="3.4" stroke-linejoin="round" opacity=".9"/>
<path d="${wavy(121, 7, 0)}" fill="none" stroke="#ffffff" stroke-width="3" stroke-linejoin="round"/>
</g>
<g id="tuneup-hero">
<circle cx="${cx + 7}" cy="${cy + 12}" r="92" fill="#02040f" opacity=".5"/>
<circle cx="${cx}" cy="${cy}" r="100" fill="#06202e" stroke="#2fd0c0" stroke-opacity=".6" stroke-width="1.5"/>
${repeat(21, (i) => { const a = 150 + i * 12, on = a <= 292 + 0.1, tgt = i === 10; return `<circle cx="${P(a, 90).split(",")[0]}" cy="${P(a, 90).split(",")[1]}" r="${tgt ? 9 : on ? 7 : 3}" fill="${tgt ? "url(#tuneup-led)" : on ? "url(#tuneup-led)" : "#1c5a6a"}"/>`; })}
<path d="M${P(270, 104)} L${P(266, 120)} L${P(274, 120)} Z" fill="#fff"/>
<path d="${wavy(76, 2.6, 0)}" fill="#3a0844" transform="translate(0 7)"/>
<path d="${wavy(76, 2.6, 0)}" fill="url(#tuneup-skirt)"/>
<circle cx="${cx}" cy="${cy}" r="64" fill="url(#tuneup-cap)" stroke="#ffc4f2" stroke-width="1.5"/>
<circle cx="${cx}" cy="${cy}" r="47" fill="url(#tuneup-dish)"/>
<path d="M${P(205, 58)} A58,58 0 0 1 ${P(262, 58)}" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".9"/>
${repeat(4, (i) => `<path d="M${P(ptr - 10 - i * 9, 22)} L${P(ptr - 10 - i * 9, 68)}" stroke="#fff" stroke-width="8" stroke-linecap="round" opacity="${(0.24 - i * 0.055).toFixed(3)}"/>`)}
<path d="M${P(ptr, 20)} L${P(ptr, 70)}" stroke="#3a0844" stroke-width="10" stroke-linecap="round" opacity=".45" transform="translate(3 4)"/>
<path d="M${P(ptr, 20)} L${P(ptr, 70)}" stroke="#7df9ff" stroke-width="16" stroke-linecap="round" opacity=".35"/>
<path d="M${P(ptr, 20)} L${P(ptr, 70)}" stroke="#fff" stroke-width="8" stroke-linecap="round"/>
<g fill="none" stroke="#fff" stroke-linecap="round" stroke-linejoin="round"><path d="M${P(248, 136)} A136,136 0 0 1 ${P(262, 136)}" stroke-width="3"/><path d="M${P(259, 143)} L${P(263.500, 136)} L${P(258.500, 130)}" stroke-width="3"/></g>
${repeat(10, () => { const a = 200 + rnd() * 130, d = 104 + rnd() * 40; return `<circle cx="${P(a, d).split(",")[0]}" cy="${P(a, d).split(",")[1]}" r="${(rnd() * 1.9 + 0.7).toFixed(1)}" fill="#fff" opacity="${(rnd() * 0.6 + 0.3).toFixed(2)}"/>`; })}
</g>`;
};
