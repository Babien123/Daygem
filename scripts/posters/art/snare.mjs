/** Snare: close on a honey-wood board; a dark stone ringed in red, three pale stones round it and the fourth dropping in. */
export default ({ rnd, repeat }) => {
  const cx = 158, cy = 204, a = 47, b = 27.5;
  const f = (n) => n.toFixed(0);
  const Q = (x, y) => [cx + (x - y) * a, cy + (x + y) * b];
  const P = (x, y) => { const q = Q(x, y); return `${f(q[0])},${f(q[1])}`; };
  const stone = (x, y, k, r = 27, dz = 0, o = 1) => { const [X, Y] = Q(x, y); return `<g transform="translate(${f(X)} ${f(Y - 5 - dz)}) scale(${(r / 40).toFixed(2)})" opacity="${o}"><ellipse cy="8" rx="40" ry="24" fill="url(#snare-${k}s)"/><ellipse rx="40" ry="24" fill="url(#snare-${k})"/><ellipse cx="-13" cy="-10" rx="14" ry="5.5" fill="#fff" opacity="${k === "y" ? 0.9 : 0.4}" transform="rotate(-18 -13 -10)"/><path d="M-36,9 A40,24 0 0 0 30,17" fill="none" stroke="${k === "y" ? "#fff" : "#9fb0e6"}" stroke-width="1.4" opacity=".5"/></g>`; };
  const sh = (x, y, s = 1) => { const [X, Y] = Q(x, y); return `<ellipse cx="${f(X + 8 * s)}" cy="${f(Y + 6 * s)}" rx="${f(30 * s)}" ry="${f(17 * s)}"/>`; };
  const others = [[1, -2, "y"], [2, -1, "a"], [-2, 2, "y"], [2, 1, "a"], [1, 2, "y"], [-1, 2, "a"], [-3, 0, "a"]];
  const [dx, dy] = Q(-1, 0), [kx, ky] = Q(0, 0);
  return `<defs>
<radialGradient id="snare-wood" cx="44%" cy="42%" r="85%"><stop offset="0" stop-color="#ffd488"/><stop offset=".3" stop-color="#d8943e"/><stop offset=".65" stop-color="#7a3e14"/><stop offset="1" stop-color="#2a1206"/></radialGradient>
<radialGradient id="snare-y" cx="34%" cy="26%" r="80%"><stop offset="0" stop-color="#fff"/><stop offset=".55" stop-color="#fbf3e2"/><stop offset="1" stop-color="#c9b690"/></radialGradient>
<linearGradient id="snare-ys" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#dccba4"/><stop offset="1" stop-color="#6c5a3c"/></linearGradient>
<radialGradient id="snare-a" cx="34%" cy="26%" r="80%"><stop offset="0" stop-color="#7684ac"/><stop offset=".5" stop-color="#252a44"/><stop offset="1" stop-color="#0a0c18"/></radialGradient>
<linearGradient id="snare-as" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#1a1e36"/><stop offset="1" stop-color="#04040a"/></linearGradient>
<radialGradient id="snare-halo" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#fff" stop-opacity=".95"/><stop offset=".4" stop-color="#fff0c0" stop-opacity=".4"/><stop offset="1" stop-color="#fff0c0" stop-opacity="0"/></radialGradient>
<radialGradient id="snare-red" cx="50%" cy="50%" r="50%"><stop offset=".3" stop-color="#ff3a2a" stop-opacity="0"/><stop offset=".62" stop-color="#ff3a2a" stop-opacity=".55"/><stop offset="1" stop-color="#ff3a2a" stop-opacity="0"/></radialGradient>
<linearGradient id="snare-trail" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#fff" stop-opacity=".75"/></linearGradient>
<filter id="snare-blur" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="6"/></filter>
</defs>
<g id="snare-bg">
<rect width="300" height="400" fill="url(#snare-wood)"/>
<g stroke="#5a2c0c" stroke-linecap="round" opacity=".22">${repeat(26, (i) => { const t = -6 + i * 0.5 + rnd() * 0.3, s = -6 + rnd() * 3; return `<path d="M${P(s, t)} L${P(s + 4 + rnd() * 8, t + (rnd() - 0.5) * 0.2)}" stroke-width="${(0.8 + rnd() * 2).toFixed(1)}"/>`; })}</g>
<g stroke="#3a1a06" stroke-width="2" opacity=".85">${repeat(11, (i) => `<path d="M${P(i - 5, -6)} L${P(i - 5, 6)} M${P(-6, i - 5)} L${P(6, i - 5)}"/>`)}</g>
<g stroke="#ffe6b0" stroke-width=".8" opacity=".45" transform="translate(-1 -1.4)">${repeat(11, (i) => `<path d="M${P(i - 5, -6)} L${P(i - 5, 6)} M${P(-6, i - 5)} L${P(6, i - 5)}"/>`)}</g>
</g>
<g id="snare-mid">
<g fill="#1c0a02" opacity=".45">${others.map(([x, y]) => sh(x, y)).join("")}${sh(0, 1)}${sh(0, -1)}${sh(1, 0)}${sh(0, 0)}</g>
${others.map(([x, y, k]) => stone(x, y, k)).join("")}
<ellipse cx="${f(kx)}" cy="${f(ky)}" rx="96" ry="58" fill="url(#snare-red)"/>
<ellipse cx="${f(dx + 5)}" cy="${f(dy + 4)}" rx="24" ry="13" fill="#1c0a02" opacity=".5" filter="url(#snare-blur)"/>
<ellipse cx="${f(dx)}" cy="${f(dy)}" rx="29" ry="17" fill="none" stroke="#fff" stroke-width="2" stroke-dasharray="6 5" opacity=".9"/>
</g>
<g id="snare-hero">
${stone(0, -1, "y")}${stone(0, 0, "a", 29)}${stone(1, 0, "y")}${stone(0, 1, "y")}
<ellipse cx="${f(kx)}" cy="${f(ky - 2)}" rx="38" ry="24" fill="none" stroke="#ff4a3a" stroke-width="8" opacity=".25"/>
<ellipse cx="${f(kx)}" cy="${f(ky - 2)}" rx="38" ry="24" fill="none" stroke="#ff5a48" stroke-width="2.6"/>
<rect x="${f(dx - 30)}" y="-10" width="60" height="${f(dy - 68)}" fill="url(#snare-trail)" opacity=".55"/>
<g stroke="#fff" stroke-linecap="round" stroke-width="1.8">${repeat(7, (i) => `<path d="M${f(dx - 27 + i * 9)},${f(dy - 88 - rnd() * 12)} v-${f(26 + rnd() * 50)}" opacity="${(0.35 + rnd() * 0.5).toFixed(1)}"/>`)}</g>
<ellipse cx="${f(dx)}" cy="${f(dy - 68)}" rx="56" ry="38" fill="url(#snare-halo)"/>
${stone(-1, 0, "y", 36, 62)}
<g fill="#fff">${repeat(14, () => `<circle cx="${f(dx - 60 + rnd() * 130)}" cy="${f(dy - 120 + rnd() * 130)}" r="${(rnd() * 1.6 + 0.5).toFixed(1)}" opacity="${(0.4 + rnd() * 0.5).toFixed(1)}"/>`)}</g>
</g>`;
};
