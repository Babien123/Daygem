/** Fences: an isometric meadow of posts and rails; the fourth rail drops in and the plot lights up. */
export default ({ rnd, repeat }) => {
  const cx = 150, cy = 136, a = 50, b = 28;
  const f = (n) => String(Math.round(n));
  const P = (x, y, z = 0) => [cx + (x - y) * a, cy + (x + y) * b - z];
  const pl = (arr) => arr.map((p) => f(p[0]) + "," + f(p[1])).join(" ");
  const quad = (x, y, w, h, z = 0) => pl([P(x, y, z), P(x + w, y, z), P(x + w, y + h, z), P(x, y + h, z)]);
  // rails: [x, y, dir(0 = along x, 1 = along y), owner]
  const L = "#b9a8ff", G = "#8a96b4";
  const rails = [
    [0, 0, 0, G], [0, 0, 1, G], [1, 0, 1, G], [0, 1, 0, G],
    [1, 0, 0, L], [0, 2, 0, G],
    [1, 1, 0, L], [1, 1, 1, L], [2, 1, 1, L],
  ];
  const items = [];
  for (const [x, y, d, c] of rails) {
    const A = [x, y], B = d ? [x, y + 1] : [x + 1, y];
    const seg = (z) => `M${pl([P(A[0], A[1], z)])} L${pl([P(B[0], B[1], z)])}`;
    items.push({ k: A[0] + A[1] + B[0] + B[1], s: `<path d="${seg(13)} ${seg(29)}" stroke="${c === L ? "#6f58d8" : "#4a546e"}" stroke-width="8"/><path d="${seg(14.5)} ${seg(30.5)}" stroke="${c}" stroke-width="4.4"/><path d="${seg(16.5)} ${seg(32.5)}" stroke="#fff" stroke-width="1.2" opacity=".75"/>` });
  }
  for (let x = 0; x < 3; x++) for (let y = 0; y < 3; y++) {
    const [px, py] = P(x, y);
    items.push({ k: (x + y) * 2 + 0.5, s: `<ellipse cx="${f(px + 6)}" cy="${f(py + 3)}" rx="14" ry="6" fill="#04140c" opacity=".5"/><rect x="${f(px - 7)}" y="${f(py - 42)}" width="14" height="44" rx="5" fill="url(#fences-post)"/><ellipse cx="${f(px)}" cy="${f(py - 42)}" rx="7" ry="3.8" fill="#fffbe9"/><path d="M${f(px - 4)},${f(py - 37)} v32" stroke="#fff" stroke-width="1.4" opacity=".7"/>` });
  }
  items.sort((p, q) => p.k - q.k);
  const shadow = rails.map(([x, y, d]) => `M${pl([P(x, y)])} L${pl([P(d ? x : x + 1, d ? y + 1 : y)])}`).join(" ");
  const [dx, dy] = P(1.5, 1.5, 0);
  const drop = (z) => `M${pl([P(1, 2, z + 26)])} L${pl([P(2, 2, z - 8)])}`;
  return `<defs>
<radialGradient id="fences-sky" cx="50%" cy="40%" r="85%"><stop offset="0" stop-color="#2f8f6a"/><stop offset=".45" stop-color="#0f4a3f"/><stop offset="1" stop-color="#03141a"/></radialGradient>
<linearGradient id="fences-grass" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#7fe08f"/><stop offset=".5" stop-color="#2f9f63"/><stop offset="1" stop-color="#14603f"/></linearGradient>
<linearGradient id="fences-soilL" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6b4a2c"/><stop offset="1" stop-color="#24140c"/></linearGradient>
<linearGradient id="fences-soilR" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3f2a1a"/><stop offset="1" stop-color="#120a07"/></linearGradient>
<linearGradient id="fences-post" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff6dc"/><stop offset=".5" stop-color="#e2c896"/><stop offset="1" stop-color="#8a6a3e"/></linearGradient>
<radialGradient id="fences-claim" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#fff" stop-opacity=".95"/><stop offset=".45" stop-color="#c9b8ff" stop-opacity=".8"/><stop offset="1" stop-color="#8d74ff" stop-opacity=".45"/></radialGradient>
<radialGradient id="fences-halo" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#d8ccff" stop-opacity=".8"/><stop offset=".5" stop-color="#9b84ff" stop-opacity=".25"/><stop offset="1" stop-color="#9b84ff" stop-opacity="0"/></radialGradient>
<linearGradient id="fences-beam" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#cdbdff" stop-opacity="0"/><stop offset="1" stop-color="#efe9ff" stop-opacity=".75"/></linearGradient>
<filter id="fences-blur" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="10"/></filter>
</defs>
<g id="fences-bg">
<rect width="300" height="400" fill="url(#fences-sky)"/>
<g fill="none" stroke="#b6ffd6" stroke-width="1">${repeat(5, (i) => `<ellipse cx="150" cy="200" rx="${60 + i * 38}" ry="${f((60 + i * 38) * 0.54)}" opacity="${(0.15 - i * 0.018).toFixed(2)}"/>`)}</g>
${repeat(22, () => `<circle cx="${f(rnd() * 300)}" cy="${f(rnd() * 400)}" r="${(rnd() * 1.2 + 0.3).toFixed(1)}" fill="#e6ffe9" opacity="${(rnd() * 0.5 + 0.1).toFixed(2)}"/>`)}
<path d="M-10,330 Q70,300 150,326 T310,318 V400 H-10Z" fill="#031012" opacity=".55"/>
</g>
<g id="fences-mid">
<ellipse cx="150" cy="318" rx="150" ry="30" fill="#010a0a" opacity=".7" filter="url(#fences-blur)"/>
<polygon points="${pl([P(-0.3, 2.3), P(2.3, 2.3), P(2.3, 2.3, -34), P(-0.3, 2.3, -34)])}" fill="url(#fences-soilL)"/>
<polygon points="${pl([P(2.3, 2.3), P(2.3, -0.3), P(2.3, -0.3, -34), P(2.3, 2.3, -34)])}" fill="url(#fences-soilR)"/>
<polygon points="${quad(-0.3, -0.3, 2.6, 2.6)}" fill="url(#fences-grass)"/>
<polygon points="${quad(-0.3, -0.3, 2.6, 2.6)}" fill="none" stroke="#d6ffd0" stroke-width="1.4" opacity=".7"/>
<path d="M${pl([P(-0.3, 2.3, -5)])} L${pl([P(2.3, 2.3, -5)])} L${pl([P(2.3, -0.3, -5)])}" fill="none" stroke="#0c3a22" stroke-width="5" opacity=".7"/>
<g stroke="#0d5a36" stroke-width="1" opacity=".55">${repeat(3, (i) => `<path d="M${pl([P(i, -0.15)])} L${pl([P(i, 2.15)])} M${pl([P(-0.15, i)])} L${pl([P(3.2, i)])}"/>`)}</g>
<g stroke="#b8ffb0" stroke-width="1.1" stroke-linecap="round" opacity=".5">${repeat(22, () => { const [x, y] = P(-0.25 + rnd() * 2.5, -0.25 + rnd() * 2.5); return `<path d="M${f(x)},${f(y)} l${f(rnd() * 3 - 1.5)},-${f(2 + rnd() * 3)}"/>`; })}</g>
<polygon points="${quad(0.06, 0.06, 0.88, 0.88)}" fill="#25304a" opacity=".6"/>
<circle cx="${f(dx)}" cy="${f(dy)}" r="120" fill="url(#fences-halo)"/>
<polygon points="${quad(1.05, 1.05, 0.9, 0.9)}" fill="url(#fences-claim)"/>
<path d="${shadow}" stroke="#04180e" stroke-width="5" stroke-linecap="round" opacity=".4" transform="translate(4 3)"/>
</g>
<g id="fences-hero">
<g stroke-linecap="round">${items.map((i) => i.s).join("")}</g>
<polygon points="${f(dx - 50)},${f(dy)} ${f(dx)},${f(dy + 28)} ${f(dx + 50)},${f(dy)} ${f(dx + 40)},-10 ${f(dx - 40)},-10" fill="url(#fences-beam)" opacity=".4"/>
<g stroke-linecap="round"><path d="${drop(58)} ${drop(74)}" stroke="#b9a8ff" stroke-width="18" opacity=".35"/><path d="${drop(58)} ${drop(74)}" stroke="#7a62e6" stroke-width="8"/><path d="${drop(22.15)} ${drop(32.15)}" stroke="#f3eeff" stroke-width="3"/>
<g stroke="#efe9ff" stroke-width="1.6">${repeat(7, (i) => { const [x, y] = P(1 + i / 6, 2, 112 - i * 6); return `<path d="M${f(x)},${f(y)} v-${f(20 + rnd() * 50)}" opacity="${(0.3 + rnd() * 0.5).toFixed(1)}"/>`; })}</g></g>
<g fill="#fff">${repeat(14, () => { const an = rnd() * 6.28, r = 30 + rnd() * 70; return `<circle cx="${f(dx + Math.cos(an) * r)}" cy="${f(dy + 8 + Math.sin(an) * r * 0.6)}" r="${(rnd() * 1.7 + 0.8).toFixed(1)}" opacity="${(0.4 + rnd() * 0.6).toFixed(1)}"/>`; })}</g>
</g>`;
};
