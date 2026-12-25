/** Detour: a pale pawn's glowing route bends round brass walls while a new wall slams down in front of the rival. */
export default ({ rnd, repeat }) => {
  const cx = 150, cy = 112, a = 27, b = 15.5;
  const f = (n) => n.toFixed(0);
  const Q = (x, y, z = 0) => [cx + (x - y) * a, cy + (x + y) * b - z];
  const P = (x, y, z = 0) => { const q = Q(x, y, z); return `${f(q[0])},${f(q[1])}`; };
  const wall = (x1, x2, y, z = 0, h = 32) => `<polygon points="${P(x1, y, z)} ${P(x2, y, z)} ${P(x2, y, z + h)} ${P(x1, y, z + h)}" fill="url(#detour-brass)"/><polygon points="${P(x2, y, z)} ${P(x2, y - 0.16, z)} ${P(x2, y - 0.16, z + h)} ${P(x2, y, z + h)}" fill="#7a4a10"/><polygon points="${P(x1, y, z + h)} ${P(x2, y, z + h)} ${P(x2, y - 0.16, z + h)} ${P(x1, y - 0.16, z + h)}" fill="#fff3c4"/><path d="M${P(x1 + 0.08, y, z + h - 5)} L${P(x2 - 0.08, y, z + h - 5)}" stroke="#fff" stroke-width="1.2" opacity=".7"/>`;
  const pawn = (x, y, k) => { const [X, Y] = Q(x, y); const p = (dx, dy) => `${f(X + dx)},${f(Y - dy)}`;
    return `<g transform="translate(${f(X)} ${f(Y)}) scale(1.5) translate(${f(-X)} ${f(-Y)})"><ellipse cx="${f(X + 5)}" cy="${f(Y + 3)}" rx="15" ry="7" fill="#020a12" opacity=".55"/><path d="M${p(-13, 0)} Q${p(0, -7)} ${p(13, 0)} L${p(12, 4)} Q${p(4, 9)} ${p(4, 24)} L${p(-4, 24)} Q${p(-4, 9)} ${p(-12, 4)}Z" fill="url(#detour-${k})"/><ellipse cx="${f(X)}" cy="${f(Y - 24)}" rx="8" ry="2.6" fill="url(#detour-${k})"/><circle cx="${f(X)}" cy="${f(Y - 33)}" r="9" fill="url(#detour-${k}h)"/><circle cx="${f(X - 3)}" cy="${f(Y - 36)}" r="2.6" fill="#fff" opacity="${k === "y" ? 0.95 : 0.45}"/></g>`; };
  const route = [[2.5, 3.5], [4.5, 3.5], [4.5, 1.5], [2.5, 1.5], [2.5, 0.4]];
  const rd = "M" + route.map(([x, y]) => P(x, y, 1)).join(" L");
  const [gx, gy] = Q(2.5, 0.4);
  return `<defs>
<radialGradient id="detour-sky" cx="52%" cy="34%" r="88%"><stop offset="0" stop-color="#1f8fa8"/><stop offset=".45" stop-color="#0d4466"/><stop offset="1" stop-color="#030f1e"/></radialGradient>
<linearGradient id="detour-cell" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#6fb0d2"/><stop offset="1" stop-color="#1f4f78"/></linearGradient>
<linearGradient id="detour-goal" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#b6ffd8"/><stop offset="1" stop-color="#2fae84"/></linearGradient>
<linearGradient id="detour-brass" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffe9a0"/><stop offset=".45" stop-color="#f0b43c"/><stop offset="1" stop-color="#a8641a"/></linearGradient>
<linearGradient id="detour-y" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff"/><stop offset=".45" stop-color="#f4e8cc"/><stop offset="1" stop-color="#9a8462"/></linearGradient>
<radialGradient id="detour-yh" cx="34%" cy="28%" r="80%"><stop offset="0" stop-color="#fff"/><stop offset=".5" stop-color="#f4e8cc"/><stop offset="1" stop-color="#9a8462"/></radialGradient>
<linearGradient id="detour-a" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#8a98c4"/><stop offset=".45" stop-color="#3a4468"/><stop offset="1" stop-color="#11142a"/></linearGradient>
<radialGradient id="detour-ah" cx="34%" cy="28%" r="80%"><stop offset="0" stop-color="#a6b4dc"/><stop offset=".5" stop-color="#3a4468"/><stop offset="1" stop-color="#11142a"/></radialGradient>
<radialGradient id="detour-halo" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#d6ffe9" stop-opacity=".9"/><stop offset=".45" stop-color="#58f0b0" stop-opacity=".3"/><stop offset="1" stop-color="#58f0b0" stop-opacity="0"/></radialGradient>
<filter id="detour-blur" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="9"/></filter>
</defs>
<g id="detour-bg">
<rect width="300" height="400" fill="url(#detour-sky)"/>
<g stroke="#a8ecff" stroke-width="1" opacity=".1">${repeat(12, (i) => `<path d="M${-340 + i * 62},400 l480,-276 M${640 - i * 62},400 l-480,-276"/>`)}</g>
${repeat(28, () => `<circle cx="${f(rnd() * 300)}" cy="${f(rnd() * 400)}" r="${(rnd() * 1.2 + 0.3).toFixed(1)}" fill="#dff8ff" opacity="${(rnd() * 0.5 + 0.1).toFixed(2)}"/>`)}
</g>
<g id="detour-mid">
<ellipse cx="150" cy="292" rx="140" ry="30" fill="#01060c" opacity=".7" filter="url(#detour-blur)"/>
<circle cx="${f(gx)}" cy="${f(gy)}" r="80" fill="url(#detour-halo)"/>
<polygon points="${P(-0.15, 5.15)} ${P(5.15, 5.15)} ${P(5.15, 5.15, -16)} ${P(-0.15, 5.15, -16)}" fill="#12304c"/>
<polygon points="${P(5.15, 5.15)} ${P(5.15, -0.15)} ${P(5.15, -0.15, -16)} ${P(5.15, 5.15, -16)}" fill="#081a2e"/>
<polygon points="${P(-0.15, -0.15)} ${P(5.15, -0.15)} ${P(5.15, 5.15)} ${P(-0.15, 5.15)}" fill="#0c2740" stroke="#9fe6ff" stroke-width="1.3" stroke-opacity=".75"/>
${repeat(25, (i) => { const x = i % 5, y = (i / 5) | 0, g = 0.06; return `<polygon points="${P(x + g, y + g)} ${P(x + 1 - g, y + g)} ${P(x + 1 - g, y + 1 - g)} ${P(x + g, y + 1 - g)}" fill="url(#detour-${y ? "cell" : "goal"})" opacity="${y ? (0.7 + rnd() * 0.3).toFixed(2) : 0.9}"/>`; })}
<path d="${rd}" fill="none" stroke="#58f0b0" stroke-width="11" stroke-linejoin="round" stroke-linecap="round" opacity=".22"/>
<path d="${rd}" fill="none" stroke="#d6ffe9" stroke-width="3" stroke-linejoin="round" stroke-linecap="round" stroke-dasharray="1 7"/>
</g>
<g id="detour-hero">
${wall(3, 5, 1)}${pawn(0.5, 2.5, "a")}
<polygon points="${P(0, 3)} ${P(2, 3)} ${P(2, 2.84)} ${P(0, 2.84)}" fill="#020a12" opacity=".55"/>
${wall(2, 4, 3)}
${pawn(2.5, 3.5, "y")}
<polygon points="${P(0, 3, 30)} ${P(2, 3, 30)} ${P(2, 3, 170)} ${P(0, 3, 170)}" fill="url(#detour-halo)" opacity=".5"/>
<g stroke="#fff3c4" stroke-linecap="round" stroke-width="1.5">${repeat(8, (i) => { const [x, y] = Q(i * 0.28 + 0.02, 3, 118); return `<path d="M${f(x)},${f(y)} v-${f(14 + rnd() * 44)}" opacity="${(0.3 + rnd() * 0.5).toFixed(1)}"/>`; })}</g>
${wall(0, 2, 3, 82)}
<circle cx="${f(gx)}" cy="${f(gy)}" r="9" fill="none" stroke="#eafff4" stroke-width="2"/>
<g fill="#fff6d0">${repeat(12, () => `<circle cx="${f(30 + rnd() * 240)}" cy="${f(90 + rnd() * 160)}" r="${(rnd() * 1.5 + 0.5).toFixed(1)}" opacity="${(0.4 + rnd() * 0.5).toFixed(1)}"/>`)}</g>
</g>`;
};
