/** Salvo: a slab of night sea ruled into squares; a shell strikes the hidden ship and it erupts in fire. */
export default ({ rnd, repeat }) => {
  const cx = 150, cy = 116, a = 27, b = 15.5;
  const f = (n) => n.toFixed(0);
  const Q = (x, y, z = 0) => [cx + (x - y) * a, cy + (x + y) * b - z];
  const P = (x, y, z = 0) => { const q = Q(x, y, z); return `${f(q[0])},${f(q[1])}`; };
  const box = (x1, x2, y1, y2, z1, z2, t, l, r) => `<polygon points="${P(x1, y2, z2)} ${P(x2, y2, z2)} ${P(x2, y2, z1)} ${P(x1, y2, z1)}" fill="${l}"/><polygon points="${P(x2, y2, z2)} ${P(x2, y1, z2)} ${P(x2, y1, z1)} ${P(x2, y2, z1)}" fill="${r}"/><polygon points="${P(x1, y1, z2)} ${P(x2, y1, z2)} ${P(x2, y2, z2)} ${P(x1, y2, z2)}" fill="${t}"/>`;
  const [ex, ey] = Q(1.6, 2.5, 16);
  const ripple = (x, y) => { const [X, Y] = Q(x, y); return `<ellipse cx="${f(X)}" cy="${f(Y)}" rx="13" ry="7.5"/><ellipse cx="${f(X)}" cy="${f(Y)}" rx="6" ry="3.4"/>`; };
  const star = (n, r1, r2) => repeat(n * 2, (i) => { const an = (i / (n * 2)) * 6.283 + 0.2, r = i % 2 ? r2 : r1 * (0.75 + rnd() * 0.5); return `${i ? "L" : "M"}${f(ex + Math.cos(an) * r)},${f(ey + Math.sin(an) * r)}`; }) + "Z";
  return `<defs>
<radialGradient id="salvo-sky" cx="46%" cy="40%" r="88%"><stop offset="0" stop-color="#24507c"/><stop offset=".45" stop-color="#0e2244"/><stop offset="1" stop-color="#03060f"/></radialGradient>
<linearGradient id="salvo-sea" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#3f8fc4"/><stop offset=".5" stop-color="#1a4f8a"/><stop offset="1" stop-color="#0c2a58"/></linearGradient>
<linearGradient id="salvo-l" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a6aa8" stop-opacity=".95"/><stop offset="1" stop-color="#0c2a58" stop-opacity=".2"/></linearGradient>
<linearGradient id="salvo-r" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#15407a" stop-opacity=".95"/><stop offset="1" stop-color="#081c40" stop-opacity=".2"/></linearGradient>
<linearGradient id="salvo-deck" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#eef3ff"/><stop offset="1" stop-color="#8a98b8"/></linearGradient>
<radialGradient id="salvo-fire" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#fff"/><stop offset=".3" stop-color="#ffe9a0"/><stop offset=".6" stop-color="#ff8a3c" stop-opacity=".85"/><stop offset="1" stop-color="#ff4a1c" stop-opacity="0"/></radialGradient>
<radialGradient id="salvo-halo" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#ffb060" stop-opacity=".8"/><stop offset=".5" stop-color="#ff6a2a" stop-opacity=".25"/><stop offset="1" stop-color="#ff6a2a" stop-opacity="0"/></radialGradient>
<linearGradient id="salvo-trace" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#fff3c9"/></linearGradient>
<filter id="salvo-blur" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="9"/></filter>
</defs>
<g id="salvo-bg">
<rect width="300" height="400" fill="url(#salvo-sky)"/>
<g fill="none" stroke="#9fd4ff" stroke-width="1">${repeat(6, (i) => `<circle cx="150" cy="190" r="${56 + i * 40}" opacity="${(0.16 - i * 0.022).toFixed(2)}"/>`)}<path d="M150,-10 V410 M-10,190 H310" opacity=".08"/></g>
${repeat(30, () => `<circle cx="${f(rnd() * 300)}" cy="${f(rnd() * 400)}" r="${(rnd() * 1.2 + 0.3).toFixed(1)}" fill="#dcecff" opacity="${(rnd() * 0.5 + 0.1).toFixed(2)}"/>`)}
</g>
<g id="salvo-mid">
<ellipse cx="150" cy="318" rx="130" ry="26" fill="#01030a" opacity=".7" filter="url(#salvo-blur)"/>
<polygon points="${P(0, 5)} ${P(5, 5)} ${P(5, 5, -50)} ${P(0, 5, -50)}" fill="url(#salvo-l)"/>
<polygon points="${P(5, 5)} ${P(5, 0)} ${P(5, 0, -50)} ${P(5, 5, -50)}" fill="url(#salvo-r)"/>
<polygon points="${P(0, 0)} ${P(5, 0)} ${P(5, 5)} ${P(0, 5)}" fill="url(#salvo-sea)"/>
<g fill="#bfe6ff">${repeat(9, () => { const x = (rnd() * 5) | 0, y = (rnd() * 5) | 0; return `<polygon points="${P(x, y)} ${P(x + 1, y)} ${P(x + 1, y + 1)} ${P(x, y + 1)}" opacity="${(0.05 + rnd() * 0.12).toFixed(2)}"/>`; })}</g>
<g stroke="#bfe6ff" stroke-width="1" opacity=".5">${repeat(6, (i) => `<path d="M${P(i, 0)} L${P(i, 5)} M${P(0, i)} L${P(5, i)}"/>`)}</g>
<path d="M${P(0, 5)} L${P(0, 0)} L${P(5, 0)}" fill="none" stroke="#e6f6ff" stroke-width="1.6" opacity=".8"/>
<path d="M${P(0, 5, -1)} L${P(5, 5, -1)} L${P(5, 0, -1)}" fill="none" stroke="#e6f6ff" stroke-width="1.2" opacity=".6"/>
<g stroke="#d6efff" stroke-linecap="round" opacity=".35">${repeat(16, () => { const [x, y] = Q(rnd() * 4.6, rnd() * 4.6); return `<path d="M${f(x)},${f(y)} l${f(8 + rnd() * 10)},${f(4 + rnd() * 3)}"/>`; })}</g>
<g fill="none" stroke="#fff" stroke-width="1.5" opacity=".75">${ripple(0.5, 0.5)}${ripple(4.5, 0.5)}${ripple(1.5, 4.5)}${ripple(4.5, 3.5)}</g>
<ellipse cx="${f(ex)}" cy="${f(ey + 18)}" rx="88" ry="52" fill="url(#salvo-halo)"/>
</g>
<g id="salvo-hero">
<polygon points="${P(4.5, 2.14)} ${P(4.5, 2.86)} ${P(1.7, 2.86)} ${P(1.05, 2.5)} ${P(1.7, 2.14)}" fill="#020a18" opacity=".5" transform="translate(5 5)"/>
<polygon points="${P(1.05, 2.5, 10)} ${P(1.7, 2.86, 10)} ${P(4.5, 2.86, 10)} ${P(4.5, 2.86)} ${P(1.75, 2.86)} ${P(1.2, 2.55)}" fill="#3f4c70"/>
<polygon points="${P(4.5, 2.86, 10)} ${P(4.5, 2.14, 10)} ${P(4.5, 2.14)} ${P(4.5, 2.86)}" fill="#232c48"/>
<polygon points="${P(4.5, 2.14, 10)} ${P(4.5, 2.86, 10)} ${P(1.7, 2.86, 10)} ${P(1.05, 2.5, 10)} ${P(1.7, 2.14, 10)}" fill="url(#salvo-deck)"/>
<path d="M${P(1.05, 2.5, 10)} L${P(1.7, 2.14, 10)} L${P(4.5, 2.14, 10)}" fill="none" stroke="#fff" stroke-width="1.2"/>
${box(2.9, 3.9, 2.27, 2.73, 10, 24, "#dfe6f8", "#6c7a9c", "#3a4668")}${box(3.2, 3.5, 2.38, 2.62, 24, 42, "#ffb38a", "#5a6688", "#2f3a58")}
<g fill="#1a1420">${repeat(6, (i) => `<circle cx="${f(ex + 6 + i * 7 + rnd() * 8)}" cy="${f(ey - 26 - i * 17)}" r="${f(12 + i * 3.4)}" opacity="${(0.6 - i * 0.08).toFixed(2)}"/>`)}</g>
<circle cx="${f(ex)}" cy="${f(ey)}" r="60" fill="url(#salvo-halo)"/>
<path d="${star(11, 50, 17)}" fill="#ff8a3c" opacity=".85"/>
<path d="${star(9, 36, 12)}" fill="#ffe08a"/>
<circle cx="${f(ex)}" cy="${f(ey)}" r="30" fill="url(#salvo-fire)"/>
<path d="M-8,26 Q84,34 ${f(ex - 8)},${f(ey - 10)}" fill="none" stroke="url(#salvo-trace)" stroke-width="4" stroke-linecap="round"/>
<path d="M-8,26 Q84,34 ${f(ex - 8)},${f(ey - 10)}" fill="none" stroke="#ffb060" stroke-width="11" stroke-linecap="round" opacity=".14"/>
<g stroke="#ffe9a0" stroke-linecap="round" stroke-width="1.8">${repeat(12, (i) => { const an = (i / 12) * 6.283 + rnd(), r = 44 + rnd() * 26; return `<path d="M${f(ex + Math.cos(an) * r)},${f(ey + Math.sin(an) * r * 0.8)} l${f(Math.cos(an) * 9)},${f(Math.sin(an) * 8)}" opacity="${(0.4 + rnd() * 0.6).toFixed(1)}"/>`; })}</g>
<g fill="#fff3c9">${repeat(14, () => `<circle cx="${f(ex - 70 + rnd() * 140)}" cy="${f(ey - 80 + rnd() * 120)}" r="${(rnd() * 1.6 + 0.5).toFixed(1)}" opacity="${(0.4 + rnd() * 0.5).toFixed(1)}"/>`)}</g>
</g>`;
};
