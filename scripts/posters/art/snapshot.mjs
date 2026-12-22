/** Snapshot: a camera shutter snapping open on a scene of shapes: a star, a circle, a heart. Remember them. */
export default ({ rnd, repeat }) => {
  const cx = 150, cy = 170, r0 = 60, R = 108;
  const p = (deg, rad) => `${(cx + Math.cos((deg * Math.PI) / 180) * rad).toFixed(1)},${(cy + Math.sin((deg * Math.PI) / 180) * rad).toFixed(1)}`;
  const star = (x, y, Rr) => { let d = ""; for (let i = 0; i < 10; i++) { const a = (-90 + i * 36) * Math.PI / 180, r = i % 2 ? Rr * 0.46 : Rr; d += `${i ? "L" : "M"}${(x + Math.cos(a) * r).toFixed(1)},${(y + Math.sin(a) * r).toFixed(1)}`; } return d + "Z"; };
  return `<defs>
<radialGradient id="snapshot-sky" cx="50%" cy="40%" r="95%"><stop offset="0" stop-color="#8c6a14"/><stop offset=".4" stop-color="#3a2a12"/><stop offset="1" stop-color="#0b0806"/></radialGradient>
<radialGradient id="snapshot-halo" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#fff6c9" stop-opacity=".9"/><stop offset=".45" stop-color="#ffd257" stop-opacity=".3"/><stop offset="1" stop-color="#ffb833" stop-opacity="0"/></radialGradient>
<radialGradient id="snapshot-scene" cx="42%" cy="34%" r="80%"><stop offset="0" stop-color="#ffffff"/><stop offset=".6" stop-color="#fff0c4"/><stop offset="1" stop-color="#ffc861"/></radialGradient>
<linearGradient id="snapshot-blade" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#5d6478"/><stop offset=".5" stop-color="#2b3040"/><stop offset="1" stop-color="#0e1018"/></linearGradient>
<linearGradient id="snapshot-ring" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".3" stop-color="#b8c0d4"/><stop offset=".65" stop-color="#4a5066"/><stop offset="1" stop-color="#12141c"/></linearGradient>
<linearGradient id="snapshot-ring2" x1="1" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#9aa2b8"/><stop offset=".5" stop-color="#2c3040"/><stop offset="1" stop-color="#0a0b10"/></linearGradient>
<filter id="snapshot-blur" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="9"/></filter>
</defs>
<g id="snapshot-bg">
<rect width="300" height="400" fill="url(#snapshot-sky)"/>
<g fill="#ffe9a8">${repeat(24, (i) => `<path d="M${cx},${cy} L${p(i * 15 + 3, 330)} L${p(i * 15 + 3 + 4 + (i % 3) * 2, 330)}Z" opacity="${(0.05 + (i % 4) * 0.025).toFixed(3)}"/>`)}</g>
${repeat(26, () => `<circle cx="${(rnd() * 300).toFixed(0)}" cy="${(rnd() * 400).toFixed(0)}" r="${(rnd() * 1.5 + 0.3).toFixed(1)}" fill="#fff3c9" opacity="${(rnd() * 0.5 + 0.1).toFixed(2)}"/>`)}
</g>
<g id="snapshot-mid">
<circle cx="${cx}" cy="${cy}" r="165" fill="url(#snapshot-halo)" opacity=".8"/>
<ellipse cx="150" cy="338" rx="118" ry="14" fill="#050302" opacity=".65"/>
<circle cx="${cx + 5}" cy="${cy + 9}" r="124" fill="#050302" opacity=".7" filter="url(#snapshot-blur)"/>
<circle cx="${cx}" cy="${cy}" r="124" fill="url(#snapshot-ring)"/>
<circle cx="${cx}" cy="${cy}" r="116" fill="url(#snapshot-ring2)"/>
<g stroke="#e6ebf7" stroke-linecap="round" opacity=".6">${repeat(36, (i) => `<path d="M${p(i * 10, 112.5)} L${p(i * 10, i % 3 ? 115 : 118)}" stroke-width="1.2"/>`)}</g>
<circle cx="${cx}" cy="${cy}" r="${R}" fill="#07080c"/>
</g>
<g id="snapshot-hero">
<path d="M${repeat(6, (i) => `${i ? "L" : ""}${p(i * 60 + 12, r0 + 3)}`)}Z" fill="url(#snapshot-scene)"/>
<circle cx="${cx}" cy="${cy}" r="${r0 + 20}" fill="#ffd257" opacity=".5" filter="url(#snapshot-blur)"/>
<path d="M${repeat(6, (i) => `${i ? "L" : ""}${p(i * 60 + 12, r0 + 3)}`)}Z" fill="url(#snapshot-scene)"/>
<path d="${star(133, 153, 23)}" fill="#b86a00" opacity=".35" transform="translate(2 3)"/>
<path d="${star(133, 153, 23)}" fill="#ffc21f" stroke="#d98200" stroke-width="1.2" stroke-linejoin="round"/>
<circle cx="179" cy="161" r="15" fill="#1b4c9e" opacity=".35"/><circle cx="177" cy="158" r="15" fill="#4a9cff"/><circle cx="172" cy="153" r="4" fill="#fff" opacity=".8"/>
<g transform="translate(131 181) scale(.44)"><path d="M50 86 C22 66 10 50 13 33 C16 17 39 12 50 29 C61 12 84 17 87 33 C90 50 78 66 50 86 Z" fill="#ff4f5e" stroke="#c4202f" stroke-width="3"/><path d="M26,34 q4,-10 14,-8" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".8"/></g>
${repeat(6, (i) => { const a = i * 60 + 12; return `<path d="M${p(a, r0)} L${p(a + 60, r0)} L${p(a + 92, R)} L${p(a + 30, R)}Z" fill="url(#snapshot-blade)" stroke="#07080c" stroke-width="1.5" stroke-linejoin="round"/><path d="M${p(a, r0)} L${p(a + 60, r0)}" stroke="#fff3c9" stroke-width="2" stroke-linecap="round" opacity=".9"/><path d="M${p(a + 2, r0 + 6)} L${p(a + 31, R - 4)}" stroke="#aab2c8" stroke-width="1" opacity=".5"/>`; })}
<circle cx="${cx}" cy="${cy}" r="${R}" fill="none" stroke="#07080c" stroke-width="5"/>
<circle cx="${cx}" cy="${cy}" r="${R + 3}" fill="none" stroke="#c9d0e0" stroke-width="1.2" opacity=".7"/>
<path d="M${p(200, 120)} A120,120 0 0 1 ${p(285, 120)}" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" opacity=".9"/>
<g stroke="#fff7d6" stroke-linecap="round"><path d="M226,62 v-30 M226,62 v30 M196,62 h60" stroke-width="2.6"/><path d="M208,44 l36,36 M244,44 l-36,36" stroke-width="1.4" opacity=".8"/></g>
<circle cx="226" cy="62" r="20" fill="url(#snapshot-halo)"/><circle cx="226" cy="62" r="5" fill="#fff"/>
</g>`;
};
