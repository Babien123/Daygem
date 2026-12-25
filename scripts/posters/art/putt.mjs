/** Putt: a mini-golf green seen at an angle, the ball banking off the wooden wall on a dotted line into the flagged cup. */
export default ({ rnd, repeat }) => {
  const a = (-24 * Math.PI) / 180, S = 1.16;
  const T = (x, y, z = 0) => [146 + (x * Math.cos(a) - y * Math.sin(a)) * S, 196 + (x * Math.sin(a) + y * Math.cos(a)) * 0.62 * S - z];
  const p = (x, y, z) => T(x, y, z).map((n) => +n.toFixed(1)).join(",");
  const poly = (pts, z) => "M" + pts.map(([x, y]) => p(x, y, z)).join(" L") + "Z";
  const W = 78, H = 108, rect = [[-W, -H], [W, -H], [W, H], [-W, H]];
  const [cx, cy] = T(-34, -70), [bx, by] = T(30, -8, 0), [hx, hy] = T(W - 6, 40);
  return `<defs>
<radialGradient id="putt-sky" cx="50%" cy="44%" r="85%"><stop offset="0" stop-color="#d9741c"/><stop offset=".5" stop-color="#7a2c10"/><stop offset="1" stop-color="#1c0708"/></radialGradient>
<linearGradient id="putt-green" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#7df08a"/><stop offset=".5" stop-color="#27b35f"/><stop offset="1" stop-color="#0c6a44"/></linearGradient>
<linearGradient id="putt-wood" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffe2a8"/><stop offset=".5" stop-color="#d99a4a"/><stop offset="1" stop-color="#7a4416"/></linearGradient>
<radialGradient id="putt-ball" cx="34%" cy="28%" r="80%"><stop offset="0" stop-color="#fff"/><stop offset=".6" stop-color="#f1f4ff"/><stop offset="1" stop-color="#9aa6d0"/></radialGradient>
<radialGradient id="putt-halo" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#fff6c9" stop-opacity=".7"/><stop offset=".5" stop-color="#ffd166" stop-opacity=".22"/><stop offset="1" stop-color="#ffd166" stop-opacity="0"/></radialGradient>
<linearGradient id="putt-flag" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffb3d2"/><stop offset=".5" stop-color="#ff4f93"/><stop offset="1" stop-color="#a3175f"/></linearGradient>
<filter id="putt-blur" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="9"/></filter>
</defs>
<g id="putt-bg">
<rect width="300" height="400" fill="url(#putt-sky)"/>
<g fill="none" stroke="#ffd9a0" opacity=".1">${repeat(7, (i) => `<ellipse cx="150" cy="200" rx="${70 + i * 34}" ry="${44 + i * 22}"/>`)}</g>
${repeat(34, () => `<circle cx="${(rnd() * 300).toFixed(0)}" cy="${(rnd() * 400).toFixed(0)}" r="${(rnd() * 1.3 + 0.3).toFixed(1)}" fill="#fff0d6" opacity="${(rnd() * 0.5 + 0.1).toFixed(2)}"/>`)}
</g>
<g id="putt-mid">
<circle cx="150" cy="180" r="150" fill="url(#putt-halo)"/>
<path d="${poly(rect, -34)}" fill="#0c0204" opacity=".7" filter="url(#putt-blur)"/>
<path d="${poly(rect, -16)}" fill="#4a240c" stroke="#4a240c" stroke-width="12" stroke-linejoin="round"/>
<path d="${poly(rect, -8)}" fill="#7a4416" stroke="#7a4416" stroke-width="12" stroke-linejoin="round"/>
<path d="${poly(rect, 0)}" fill="url(#putt-green)" stroke="url(#putt-wood)" stroke-width="12" stroke-linejoin="round"/>
<g fill="#fff" opacity=".09">${repeat(4, (i) => `<path d="${poly([[-W + 6, -H + 6 + i * 54], [W - 6, -H + 6 + i * 54], [W - 6, -H + 33 + i * 54], [-W + 6, -H + 33 + i * 54]], 0)}"/>`)}</g>
<path d="M${p(-W, -H, 0)} L${p(W, -H, 0)}" stroke="#fff" stroke-width="1.6" stroke-linecap="round" opacity=".7" transform="translate(-1 -4)"/>
<path d="${poly([[-W, 10], [4, 10], [4, 24], [-W, 24]], 0)}" fill="#7a4416" transform="translate(0 5)"/>
<path d="${poly([[-W, 10], [4, 10], [4, 24], [-W, 24]], 6)}" fill="url(#putt-wood)"/>
<ellipse cx="${T(-38, 70)[0].toFixed(1)}" cy="${T(-38, 70)[1].toFixed(1)}" rx="30" ry="15" fill="#f6dea0"/><ellipse cx="${T(-38, 70)[0].toFixed(1)}" cy="${(T(-38, 70)[1] + 2).toFixed(1)}" rx="26" ry="11" fill="#e3bf72" opacity=".6"/>
</g>
<g id="putt-hero">
<path d="M${p(34, 96)} L${hx.toFixed(1)},${hy.toFixed(1)} L${bx.toFixed(1)},${by.toFixed(1)}" fill="none" stroke="#fff" stroke-width="3" stroke-linejoin="round" stroke-linecap="round" opacity=".85"/>
<path d="M${p(34, 96)} L${hx.toFixed(1)},${hy.toFixed(1)} L${bx.toFixed(1)},${by.toFixed(1)}" fill="none" stroke="#fff6c9" stroke-width="10" stroke-linejoin="round" stroke-linecap="round" opacity=".25"/>
<path d="M${bx.toFixed(1)},${by.toFixed(1)} L${cx.toFixed(1)},${cy.toFixed(1)}" stroke="#fff" stroke-width="3" stroke-dasharray="1 9" stroke-linecap="round"/>
<g stroke="#fff6c9" stroke-linecap="round" stroke-width="2">${repeat(5, (i) => { const an = 2.2 + i * 0.45; return `<path d="M${(hx + Math.cos(an) * 8).toFixed(1)},${(hy + Math.sin(an) * 8).toFixed(1)} L${(hx + Math.cos(an) * (16 + (i % 2) * 6)).toFixed(1)},${(hy + Math.sin(an) * (16 + (i % 2) * 6)).toFixed(1)}"/>`; })}</g>
<ellipse cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" rx="17" ry="10" fill="#b6ffc4" opacity=".4"/>
<ellipse cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" rx="12.5" ry="7.4" fill="#04140e"/>
<path d="M${(cx - 12.5).toFixed(1)},${cy.toFixed(1)} a12.5,7.4 0 0 0 25,0" fill="none" stroke="#c9ffd4" stroke-width="1.4" opacity=".8"/>
<path d="M${cx.toFixed(1)},${cy.toFixed(1)} v-92" stroke="#3a1a06" stroke-width="5" stroke-linecap="round" opacity=".4" transform="translate(2 1)"/>
<path d="M${cx.toFixed(1)},${cy.toFixed(1)} v-92" stroke="#fff8ea" stroke-width="3.4" stroke-linecap="round"/>
<path d="M${(cx + 1.5).toFixed(1)},${(cy - 92).toFixed(1)} q20,-4 30,8 q12,12 28,6 q-10,16 -28,10 q-14,-6 -30,6Z" fill="url(#putt-flag)" stroke="#ffd0e4" stroke-width="1"/>
<ellipse cx="${(bx + 5).toFixed(1)}" cy="${(by + 5).toFixed(1)}" rx="16" ry="8" fill="#04140e" opacity=".5"/>
<circle cx="${bx.toFixed(1)}" cy="${(by - 9).toFixed(1)}" r="15" fill="url(#putt-ball)"/>
<circle cx="${(bx - 5).toFixed(1)}" cy="${(by - 15).toFixed(1)}" r="4" fill="#fff"/>
<g fill="#8a94c0" opacity=".5"><circle cx="${(bx + 4).toFixed(1)}" cy="${(by - 6).toFixed(1)}" r="1.4"/><circle cx="${(bx + 8).toFixed(1)}" cy="${(by - 11).toFixed(1)}" r="1.4"/><circle cx="${(bx + 2).toFixed(1)}" cy="${(by - 1).toFixed(1)}" r="1.4"/></g>
</g>`;
};
