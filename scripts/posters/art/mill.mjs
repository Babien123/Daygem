/** Mill: a walnut morris board with brass inlay; the third pale piece slides home and the row blazes. */
export default ({ rnd, repeat }) => {
  const cx = 150, cy = 182, a = 58, b = 34;
  const f = (n) => n.toFixed(0);
  const Q = (x, y, z = 0) => [cx + (x - y) * a, cy + (x + y) * b - z];
  const P = (x, y, z = 0) => { const q = Q(x, y, z); return `${f(q[0])},${f(q[1])}`; };
  const ring = (r) => `M${P(-r, -r)} L${P(r, -r)} L${P(r, r)} L${P(-r, r)}Z`;
  const I = 0.46, lines = `${ring(1)} ${ring(I)} M${P(0, -1)} L${P(0, -I)} M${P(0, 1)} L${P(0, I)} M${P(-1, 0)} L${P(-I, 0)} M${P(1, 0)} L${P(I, 0)}`;
  const pts = [1, I].flatMap((r) => [[-r, -r], [0, -r], [r, -r], [r, 0], [r, r], [0, r], [-r, r], [-r, 0]]);
  const puck = (x, y, k, z = 0) => { const [X, Y] = Q(x, y, z); return `<ellipse cx="${f(X + 5)}" cy="${f(Y + 5 + z)}" rx="${z ? 16 : 21}" ry="${z ? 8 : 12}" fill="#1a0a04" opacity="${z ? 0.35 : 0.6}"/><path d="M${f(X - 19)},${f(Y - 9)} v9 a19,11 0 0 0 38,0 v-9Z" fill="url(#mill-${k}s)"/><ellipse cx="${f(X)}" cy="${f(Y - 9)}" rx="19" ry="11" fill="url(#mill-${k})"/><ellipse cx="${f(X)}" cy="${f(Y - 9)}" rx="12.5" ry="7" fill="none" stroke="${k === "y" ? "#b09a70" : "#93a2d0"}" stroke-width="1.3" opacity=".75"/><ellipse cx="${f(X - 6)}" cy="${f(Y - 12.5)}" rx="5.5" ry="2.4" fill="#fff" opacity="${k === "y" ? 0.95 : 0.4}"/>`; };
  const [mx1, my1] = Q(-1, 1), [mx2, my2] = Q(1, 1), [tx, ty] = Q(0.46, -0.46, 44);
  const bar = `M${f(mx1)},${f(my1 - 9)} L${f(mx2)},${f(my2 - 9)}`;
  return `<defs>
<radialGradient id="mill-sky" cx="42%" cy="40%" r="88%"><stop offset="0" stop-color="#1f6a5c"/><stop offset=".45" stop-color="#0d3436"/><stop offset="1" stop-color="#030d10"/></radialGradient>
<linearGradient id="mill-wood" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e0a060"/><stop offset=".5" stop-color="#9c5a2a"/><stop offset="1" stop-color="#5c2e14"/></linearGradient>
<linearGradient id="mill-wl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6c3818"/><stop offset="1" stop-color="#2c1408"/></linearGradient>
<linearGradient id="mill-wr" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#40200e"/><stop offset="1" stop-color="#160a04"/></linearGradient>
<linearGradient id="mill-brass" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff0b0"/><stop offset=".5" stop-color="#f0b848"/><stop offset="1" stop-color="#b87820"/></linearGradient>
<radialGradient id="mill-y" cx="34%" cy="30%" r="80%"><stop offset="0" stop-color="#fff"/><stop offset=".6" stop-color="#f6ecd2"/><stop offset="1" stop-color="#c4b086"/></radialGradient>
<linearGradient id="mill-ys" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#e6d6ae"/><stop offset="1" stop-color="#7c6a48"/></linearGradient>
<radialGradient id="mill-a" cx="34%" cy="30%" r="80%"><stop offset="0" stop-color="#7684b0"/><stop offset=".6" stop-color="#2a3050"/><stop offset="1" stop-color="#12152a"/></radialGradient>
<linearGradient id="mill-as" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#2a3150"/><stop offset="1" stop-color="#07080f"/></linearGradient>
<radialGradient id="mill-halo" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#fff6d0" stop-opacity=".9"/><stop offset=".45" stop-color="#ffd070" stop-opacity=".3"/><stop offset="1" stop-color="#ffd070" stop-opacity="0"/></radialGradient>
<filter id="mill-blur" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="9"/></filter>
</defs>
<g id="mill-bg">
<rect width="300" height="400" fill="url(#mill-sky)"/>
<g fill="none" stroke="#b8ffe6" stroke-width="1">${repeat(6, (i) => `<ellipse cx="150" cy="200" rx="${70 + i * 40}" ry="${f((70 + i * 40) * 0.58)}" opacity="${(0.16 - i * 0.022).toFixed(2)}"/>`)}</g>
${repeat(30, () => `<circle cx="${f(rnd() * 300)}" cy="${f(rnd() * 400)}" r="${(rnd() * 1.3 + 0.3).toFixed(1)}" fill="#ffe9c0" opacity="${(rnd() * 0.5 + 0.1).toFixed(2)}"/>`)}
</g>
<g id="mill-mid">
<ellipse cx="150" cy="300" rx="150" ry="36" fill="#010606" opacity=".75" filter="url(#mill-blur)"/>
<polygon points="${P(-1.25, 1.25)} ${P(1.25, 1.25)} ${P(1.25, 1.25, -24)} ${P(-1.25, 1.25, -24)}" fill="url(#mill-wl)"/>
<polygon points="${P(1.25, 1.25)} ${P(1.25, -1.25)} ${P(1.25, -1.25, -24)} ${P(1.25, 1.25, -24)}" fill="url(#mill-wr)"/>
<polygon points="${P(-1.25, -1.25)} ${P(1.25, -1.25)} ${P(1.25, 1.25)} ${P(-1.25, 1.25)}" fill="url(#mill-wood)"/>
<g stroke="#4a220c" stroke-linecap="round" opacity=".3">${repeat(16, (i) => { const t = -1.18 + i * 0.157, s = rnd() * 0.5; return `<path d="M${P(-1.2 + s, t)} L${P(1.2 - rnd() * 0.5, t + (rnd() - 0.5) * 0.06)}" stroke-width="${(0.8 + rnd() * 1.4).toFixed(1)}"/>`; })}</g>
<path d="M${P(-1.25, 1.25)} L${P(-1.25, -1.25)} L${P(1.25, -1.25)}" fill="none" stroke="#ffe0b0" stroke-width="1.6" opacity=".8"/>
<path d="${lines}" fill="none" stroke="#2c1206" stroke-width="6" opacity=".6" transform="translate(1 1.6)"/>
<path d="${lines}" fill="none" stroke="url(#mill-brass)" stroke-width="4.4" stroke-linejoin="round"/>
<path d="${lines}" fill="none" stroke="#fff8d8" stroke-width=".8" opacity=".8" transform="translate(-.6 -.9)"/>
<g fill="url(#mill-brass)" stroke="#5c2e10">${pts.map(([x, y]) => { const [X, Y] = Q(x, y); return `<ellipse cx="${f(X)}" cy="${f(Y)}" rx="7" ry="4.1"/>`; }).join("")}</g>
<path d="${bar}" stroke="#ffd070" stroke-width="64" stroke-linecap="round" opacity=".16"/>
<path d="${bar}" stroke="#ffe9a8" stroke-width="40" stroke-linecap="round" opacity=".22"/>
</g>
<g id="mill-hero">
${puck(-1, -1, "a")}${puck(1, -1, "a")}${puck(1, 0, "a")}${puck(-0.46, 0, "y")}
<circle cx="${f(tx)}" cy="${f(ty)}" r="46" fill="#ff6a5a" opacity=".3" filter="url(#mill-blur)"/>
<g stroke="#ffb0a0" stroke-linecap="round" stroke-width="1.5">${repeat(6, (i) => `<path d="M${f(tx - 15 + i * 6)},${f(ty + 12)} v${f(8 + rnd() * 20)}" opacity="${(0.3 + rnd() * 0.5).toFixed(1)}"/>`)}</g>
${puck(0.46, -0.46, "a", 44)}
<ellipse cx="${f(tx)}" cy="${f(ty - 9)}" rx="25" ry="15" fill="none" stroke="#ff7a6a" stroke-width="2"/>
${puck(-1, 1, "y")}
<g stroke="#fff6d0" stroke-linecap="round" stroke-width="1.6">${repeat(5, (i) => { const [x, y] = Q(0, 0.52, 3 + i * 3.6); return `<path d="M${f(x - 6)},${f(y)} L${P(0, 0.86, 3 + i * 3.6)}" opacity="${(0.35 + rnd() * 0.5).toFixed(1)}"/>`; })}</g>
${puck(0, 1, "y")}${puck(1, 1, "y")}
<path d="${bar}" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".9"/>
<path d="${bar}" stroke="#ffe9a8" stroke-width="9" stroke-linecap="round" opacity=".35"/>
<g fill="#fff6d0">${repeat(16, () => { const t = rnd(); return `<circle cx="${f(mx1 + (mx2 - mx1) * t + rnd() * 30 - 15)}" cy="${f(my1 + (my2 - my1) * t - rnd() * 46)}" r="${(rnd() * 1.7 + 0.5).toFixed(1)}" opacity="${(0.4 + rnd() * 0.5).toFixed(1)}"/>`; })}</g>
</g>`;
};
