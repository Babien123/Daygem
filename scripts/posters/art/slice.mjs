/** Slice: a glass sheet cuts a crystal pyramid in two, the top lifting away from the glowing cross-section. */
export default ({ rnd, repeat }) => {
  const a = 96, ox = 150, oy = 176, f = (v) => v.toFixed(1), H = 1.35, lift = 0.26;
  const p = ([x, y, z]) => [ox + (x - y) * a * 0.866, oy + (x + y) * a * 0.5 - z * a];
  const P = (v) => p(v).map(f).join(",");
  const q = (...pts) => `M${pts.map(P).join(" L")}Z`;
  const B = [[0, 0, 0], [1, 0, 0], [1, 1, 0], [0, 1, 0]], A = [0.5, 0.5, H];
  const plane = (x, y) => 0.5 + 0.34 * (x - 0.5) - 0.1 * (y - 0.5);
  const C = B.map((b) => { let t = 0.4; for (let i = 0; i < 30; i++) { const x = b[0] + t * (0.5 - b[0]), y = b[1] + t * (0.5 - b[1]); t = plane(x, y) / H; } return [b[0] + t * (0.5 - b[0]), b[1] + t * (0.5 - b[1]), H * t]; });
  const up = (v) => [v[0] - 0.05, v[1] - 0.05, v[2] + lift], U = C.map(up), A2 = up(A);
  const S = [[-0.32, -0.32], [1.32, -0.32], [1.32, 1.32], [-0.32, 1.32]].map(([x, y]) => [x, y, plane(x, y)]);
  const mid = p([0.5, 0.5, 0.5]);
  return `<defs>
<radialGradient id="slice-sky" cx="50%" cy="42%" r="85%"><stop offset="0" stop-color="#d99a1e"/><stop offset=".45" stop-color="#7a4208"/><stop offset="1" stop-color="#1a0c03"/></radialGradient>
<radialGradient id="slice-halo" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#eaffff" stop-opacity=".75"/><stop offset=".45" stop-color="#7df0ff" stop-opacity=".22"/><stop offset="1" stop-color="#7df0ff" stop-opacity="0"/></radialGradient>
<linearGradient id="slice-l" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f4ffff"/><stop offset=".5" stop-color="#7fdcf0"/><stop offset="1" stop-color="#2a7fb8"/></linearGradient>
<linearGradient id="slice-r" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#5fb4e0"/><stop offset="1" stop-color="#1a3f8a"/></linearGradient>
<linearGradient id="slice-cut" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".5" stop-color="#fff3a8"/><stop offset="1" stop-color="#ffb84a"/></linearGradient>
<linearGradient id="slice-glass" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#eaffff" stop-opacity=".5"/><stop offset=".5" stop-color="#7df0ff" stop-opacity=".14"/><stop offset="1" stop-color="#bff6ff" stop-opacity=".38"/></linearGradient>
<filter id="slice-blur" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="9"/></filter>
</defs>
<g id="slice-bg">
<rect width="300" height="400" fill="url(#slice-sky)"/>
<g stroke="#ffe0a0" stroke-width=".8" opacity=".13">${repeat(11, (i) => `<path d="M${P([i * 0.6 - 2.5, -2.5, 0])} L${P([i * 0.6 - 2.5, 3.5, 0])} M${P([-2.5, i * 0.6 - 2.5, 0])} L${P([3.5, i * 0.6 - 2.5, 0])}"/>`)}</g>
<g stroke="#fff0c4" stroke-linecap="round" opacity=".14">${repeat(12, () => `<path d="M${(rnd() * 300).toFixed(0)},${(rnd() * 130).toFixed(0)} l${(24 + rnd() * 60).toFixed(0)},${(-8 - rnd() * 10).toFixed(0)}" stroke-width="${(rnd() * 1.6 + 0.5).toFixed(1)}"/>`)}</g>
${repeat(26, () => `<circle cx="${(rnd() * 300).toFixed(0)}" cy="${(rnd() * 400).toFixed(0)}" r="${(rnd() * 1.2 + 0.3).toFixed(1)}" fill="#fff0d0" opacity="${(rnd() * 0.45 + 0.1).toFixed(2)}"/>`)}
</g>
<g id="slice-mid">
<circle cx="${f(mid[0])}" cy="${f(mid[1])}" r="150" fill="url(#slice-halo)"/>
<path d="${q(...B)}" fill="#120801" opacity=".75" filter="url(#slice-blur)" transform="translate(6 12)"/>
<path d="${q(...B)}" fill="#3a1f05" opacity=".5" stroke="#ffe6b0" stroke-width="1" stroke-dasharray="3 5"/>
<path d="${q(S[0], S[1], C[1], C[0])} ${q(S[0], S[3], C[3], C[0])}" fill="url(#slice-glass)"/>
<path d="M${P(S[3])} L${P(S[0])} L${P(S[1])}" fill="none" stroke="#eaffff" stroke-width="1.6" stroke-linejoin="round" opacity=".9"/>
</g>
<g id="slice-hero">
<path d="M${P(B[0])} L${P(C[0])} M${P(B[0])} L${P(B[1])} M${P(B[0])} L${P(B[3])}" stroke="#bfefff" stroke-width="1" stroke-dasharray="3 4" opacity=".5"/>
<g stroke="#eaffff" stroke-width="1.2" stroke-linejoin="round">
<path d="${q(B[3], B[2], C[2], C[3])}" fill="url(#slice-l)" opacity=".92"/><path d="${q(B[1], B[2], C[2], C[1])}" fill="url(#slice-r)" opacity=".92"/>
<path d="${q(...C)}" fill="#fff3a8" stroke="#fff" stroke-width="9" opacity=".3"/>
<path d="${q(...C)}" fill="url(#slice-cut)" stroke="#fff" stroke-width="2.2"/></g>
<path d="M${P(B[3])} L${P(C[3])}" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".8"/>
<path d="${q(C[1], S[1], S[2], S[3], C[3], C[2])}" fill="url(#slice-glass)"/>
<path d="M${P(S[1])} L${P(S[2])} L${P(S[3])}" fill="none" stroke="#eaffff" stroke-width="2.2" stroke-linejoin="round"/>
<path d="M${P([0.5, 1.32, plane(0.5, 1.32)])} L${P([1.32, 0.9, plane(1.32, 0.9)])}" stroke="#fff" stroke-width="1" opacity=".5"/>
<path d="${q(U[0], U[1], U[2], U[3])}" fill="#ffd98a" opacity=".5"/>
<g stroke="#eaffff" stroke-width="1.2" stroke-linejoin="round"><path d="${q(U[3], U[2], A2)}" fill="url(#slice-l)" opacity=".95"/><path d="${q(U[1], U[2], A2)}" fill="url(#slice-r)" opacity=".95"/></g>
<path d="M${P(U[3])} L${P(A2)}" stroke="#fff" stroke-width="2.2" stroke-linecap="round" opacity=".9"/>
<g stroke="#fff6d0" stroke-linecap="round" stroke-width="1.8">${C.map((c, i) => `<path d="M${P([c[0], c[1], c[2] + 0.05])} L${P([c[0] - 0.04, c[1] - 0.04, c[2] + lift - 0.06])}" opacity="${i === 0 ? 0.3 : 0.85}" stroke-dasharray="1 5"/>`).join("")}</g>
<g transform="translate(${P(C[2]).replace(",", " ")})"><circle r="15" fill="#fff" opacity=".3"/><path d="M0,-15 L3,-3 L15,0 L3,3 L0,15 L-3,3 L-15,0 L-3,-3Z" fill="#fff"/></g>
${repeat(12, () => `<circle cx="${(30 + rnd() * 240).toFixed(0)}" cy="${(40 + rnd() * 240).toFixed(0)}" r="${(rnd() * 1.8 + 0.6).toFixed(1)}" fill="#fff" opacity="${(rnd() * 0.5 + 0.3).toFixed(2)}"/>`)}
</g>`;
};
