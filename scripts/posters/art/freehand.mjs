/** Freehand: a pencil is closing a glowing hand-drawn circle over the dashed ideal one, scored 97%. */
export default ({ rnd, repeat }) => {
  const cx = 150, cy = 192, R = 94, rad = Math.PI / 180, f = (v) => v.toFixed(1);
  const wob = (a) => R + 2.1 * Math.sin((a * 2 + 40) * rad) + 1.1 * Math.sin((a * 5 + 10) * rad);
  const P = (a, r = wob(a)) => [cx + Math.cos(a * rad) * r, cy + Math.sin(a * rad) * r];
  const arc = (a0, a1) => { let d = ""; for (let a = a0; a <= a1 + 0.01; a += 8) { const [x, y] = P(a); d += `${a === a0 ? "M" : "L"}${f(x)},${f(y)}`; } return d; };
  const A0 = -76, A1 = 260, [tx, ty] = P(A1);
  const full = arc(A0, A1);
  return `<defs>
<radialGradient id="freehand-sky" cx="42%" cy="40%" r="95%"><stop offset="0" stop-color="#5a3f9c"/><stop offset=".42" stop-color="#2a1f5e"/><stop offset="1" stop-color="#090717"/></radialGradient>
<radialGradient id="freehand-disc" cx="40%" cy="34%" r="75%"><stop offset="0" stop-color="#3b2c78"/><stop offset=".7" stop-color="#181238"/><stop offset="1" stop-color="#0d0a22"/></radialGradient>
<radialGradient id="freehand-halo" cx="50%" cy="50%" r="50%"><stop offset=".55" stop-color="#ffb347" stop-opacity="0"/><stop offset=".72" stop-color="#ffb347" stop-opacity=".42"/><stop offset=".8" stop-color="#ffc867" stop-opacity=".3"/><stop offset="1" stop-color="#ff8a3c" stop-opacity="0"/></radialGradient>
<radialGradient id="freehand-tip" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#fff" stop-opacity="1"/><stop offset=".3" stop-color="#ffe9a8" stop-opacity=".6"/><stop offset="1" stop-color="#ffb347" stop-opacity="0"/></radialGradient>
<linearGradient id="freehand-ink" gradientUnits="userSpaceOnUse" x1="60" y1="290" x2="240" y2="96"><stop offset="0" stop-color="#ff6a3d"/><stop offset=".5" stop-color="#ffb43c"/><stop offset="1" stop-color="#fff3b8"/></linearGradient>
<linearGradient id="freehand-body" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffd0a6"/><stop offset=".3" stop-color="#ff8a5c"/><stop offset=".34" stop-color="#f4623a"/><stop offset=".68" stop-color="#e44d2c"/><stop offset=".72" stop-color="#a82d1c"/><stop offset="1" stop-color="#6e1712"/></linearGradient>
<linearGradient id="freehand-metal" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff"/><stop offset=".35" stop-color="#c9cee0"/><stop offset=".7" stop-color="#6d7391"/><stop offset="1" stop-color="#383c58"/></linearGradient>
<linearGradient id="freehand-rub" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffd3de"/><stop offset=".5" stop-color="#ff8fa8"/><stop offset="1" stop-color="#b8456a"/></linearGradient>
<linearGradient id="freehand-wood" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff0cf"/><stop offset=".55" stop-color="#e9c189"/><stop offset="1" stop-color="#a8773f"/></linearGradient>
<filter id="freehand-blur" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="7"/></filter>
</defs>
<g id="freehand-bg">
<rect width="300" height="400" fill="url(#freehand-sky)"/>
<g stroke="#b9a8ff" stroke-width=".7" opacity=".09">${repeat(14, (i) => `<path d="M${i * 22 + 7},0 V400 M0,${i * 22 + 5} H300"/>`)}${repeat(5, (i) => `<path d="M0,${313 + i * 22} H300"/>`)}</g>
<g fill="none" stroke="#c9bcff" stroke-width="1.3" stroke-dasharray="4 6" opacity=".2"><path d="M-14,96 L52,-18 L118,96Z" transform="rotate(-9 52 50)"/><rect x="214" y="290" width="96" height="96" rx="3" transform="rotate(11 262 338)"/></g>
<g fill="none" stroke="#d8ceff"><circle cx="${cx}" cy="${cy}" r="${R + 25}" stroke-width="5" stroke-dasharray=".8 9.58" opacity=".2"/><circle cx="${cx}" cy="${cy}" r="${R + 27}" stroke-width="10" stroke-dasharray="1.5 40.74" opacity=".36"/></g>
${repeat(30, () => `<circle cx="${(rnd() * 300).toFixed(0)}" cy="${(rnd() * 400).toFixed(0)}" r="${(rnd() * 1.2 + 0.3).toFixed(1)}" fill="#efe9ff" opacity="${(rnd() * 0.45 + 0.1).toFixed(2)}"/>`)}
</g>
<g id="freehand-mid">
<circle cx="${cx}" cy="${cy}" r="${R + 46}" fill="url(#freehand-halo)"/>
<circle cx="${cx}" cy="${cy}" r="${R - 4}" fill="url(#freehand-disc)" opacity=".92"/>
<circle cx="${cx}" cy="${cy}" r="${R}" fill="none" stroke="#fff" stroke-width="1.3" stroke-dasharray="2.5 6" opacity=".5"/>
<g stroke="#fff" stroke-width="1" opacity=".3"><path d="M${cx - 9},${cy + 44} h18 M${cx},${cy + 35} v18"/></g>
<circle cx="${cx}" cy="${cy + 44}" r="2.2" fill="#fff" opacity=".55"/>
<path id="freehand-c" d="${full}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
<use href="#freehand-c" stroke="#ff9a3c" stroke-width="20" opacity=".55" filter="url(#freehand-blur)"/>
</g>
<g id="freehand-hero">
<use href="#freehand-c" stroke="#3a1206" stroke-width="13" opacity=".45" transform="translate(2 4)"/>
<use href="#freehand-c" stroke="url(#freehand-ink)" stroke-width="11"/>
<path d="${arc(A0 + 110, A1)}" fill="none" stroke="#fff8d8" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" opacity=".75" transform="translate(-1.2 -1.6)"/>
<path d="${arc(A0 + 4, A0 + 60)}" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".55" transform="translate(-1 -1.6)"/>
<text x="${cx + 2}" y="${cy + 19}" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-weight="900" font-size="50" letter-spacing="-2" fill="#1a0f3c" opacity=".7">97%</text>
<text x="${cx}" y="${cy + 16}" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-weight="900" font-size="50" letter-spacing="-2" fill="#fff">97%</text>
<circle cx="${f(tx)}" cy="${f(ty)}" r="30" fill="url(#freehand-tip)"/>
<g stroke="#fff3c4" stroke-linecap="round">${repeat(9, (i) => { const a = (150 + i * 24 + rnd() * 10) * rad, l0 = 10 + rnd() * 4, l1 = l0 + 6 + rnd() * 12; return `<path d="M${f(tx + Math.cos(a) * l0)},${f(ty + Math.sin(a) * l0)} L${f(tx + Math.cos(a) * l1)},${f(ty + Math.sin(a) * l1)}" stroke-width="${f(0.9 + rnd())}" opacity="${f(0.5 + rnd() * 0.5)}"/>`; })}</g>
<g transform="translate(${f(tx + 9)} ${f(ty + 13)}) rotate(-41)" fill="#06030f" opacity=".26"><path d="M0,0 L20,-8 H140 V8 H20Z"/></g>
<g transform="translate(${f(tx)} ${f(ty)}) rotate(-41)">
<path d="M0,0 L22,-10 V10Z" fill="url(#freehand-wood)"/><path d="M0,0 L8,-3.6 V3.6Z" fill="#241a3a"/>
<path d="M22,-10 q4,3.3 0,6.7 q4,3.3 0,6.6 q4,3.4 0,6.7 H112 V-10Z" fill="url(#freehand-body)"/>
<path d="M26,-8.2 H112" stroke="#fff" stroke-width="1.3" stroke-linecap="round" opacity=".7"/>
<rect x="112" y="-10.6" width="15" height="21.2" rx="1.5" fill="url(#freehand-metal)"/><path d="M116,-10.6 v21.2 M120,-10.6 v21.2 M124,-10.6 v21.2" stroke="#2a2d48" stroke-width="1" opacity=".55"/>
<path d="M127,-10 h11 a7,7 0 0 1 7,7 v6 a7,7 0 0 1 -7,7 h-11Z" fill="url(#freehand-rub)"/><path d="M129,-7.6 h8" stroke="#fff" stroke-width="1.6" stroke-linecap="round" opacity=".6"/>
</g>
<circle cx="${f(tx)}" cy="${f(ty)}" r="3.2" fill="#fff"/>
${repeat(10, () => `<circle cx="${(40 + rnd() * 220).toFixed(0)}" cy="${(40 + rnd() * 250).toFixed(0)}" r="${(rnd() * 1.6 + 0.6).toFixed(1)}" fill="#ffe9b0" opacity="${(rnd() * 0.5 + 0.3).toFixed(2)}"/>`)}
</g>`;
};
