/** Net: a lettered cube caught unfolding into its flat net, light spilling out of the opening box. */
export default ({ rnd, repeat }) => {
  const a = 62, ox = 156, oy = 196, rad = (d) => (d * Math.PI) / 180;
  const p = ([x, y, z]) => [ox + (x - y) * a * 0.866, oy + (x + y) * a * 0.5 - z * a];
  const add = (u, v, k = 1) => u.map((t, i) => t + v[i] * k);
  const L = { F: "M3.2 8.2V1.8H7.2M3.2 5H6.4", L: "M3.4 1.8V8.2H7.2", P: "M3.2 8.2V1.8H5.6Q7.4 1.8 7.4 3.7Q7.4 5.6 5.6 5.6H3.2", T: "M2.8 1.8H7.2M5 1.8V8.2", H: "M3 1.8V8.2M7 1.8V8.2M3 5H7", R: "M3.2 8.2V1.8H5.6Q7.4 1.8 7.4 3.7Q7.4 5.6 5.6 5.6H3.2M5.4 5.6L7.4 8.2" };
  const face = (O, U, V, l, k, col) => {
    let o = p(O), u = p(add(O, U)), v = p(add(O, V));
    if ((u[0] - o[0]) * (v[1] - o[1]) - (u[1] - o[1]) * (v[0] - o[0]) < 0) { o = u; u = p(O); v = p(add(add(O, U), V)); }
    return `<g transform="matrix(${[u[0] - o[0], u[1] - o[1], v[0] - o[0], v[1] - o[1], o[0], o[1]].map((t) => t.toFixed(1)).join(" ")})"><rect width="1" height="1" fill="url(#net-${k})" stroke="#5a1420" stroke-width="1.6" stroke-linejoin="round" vector-effect="non-scaling-stroke"/><rect x=".06" y=".06" width=".88" height=".88" fill="none" stroke="#fff" stroke-width="1" opacity=".6" vector-effect="non-scaling-stroke"/><path d="${L[l]}" transform="scale(.1)" fill="none" stroke="${col}" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></g>`;
  };
  const sb = Math.sin(rad(24)), cb = Math.cos(rad(24)), d = [Math.sin(rad(16)), 0, Math.cos(rad(16))];
  const arc = (f) => repeat(8, (i) => { const t = rad(28 + i * 8.6), q = p(f(Math.sin(t), Math.cos(t))); return `${i ? "L" : "M"}${q[0].toFixed(1)},${q[1].toFixed(1)}`; });
  const g = (k, c) => `<linearGradient id="net-${k}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${c[0]}"/><stop offset="1" stop-color="${c[1]}"/></linearGradient>`;
  const c0 = p([0.5, 0.5, 0]);
  return `<defs>
<radialGradient id="net-sky" cx="50%" cy="44%" r="85%"><stop offset="0" stop-color="#c22a3a"/><stop offset=".45" stop-color="#5e0f24"/><stop offset="1" stop-color="#17040c"/></radialGradient>
<radialGradient id="net-halo" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#fff0a8" stop-opacity=".85"/><stop offset=".4" stop-color="#ffc04a" stop-opacity=".3"/><stop offset="1" stop-color="#ffc04a" stop-opacity="0"/></radialGradient>
<linearGradient id="net-ray" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#fff3b8" stop-opacity=".7"/><stop offset="1" stop-color="#fff3b8" stop-opacity="0"/></linearGradient>
${g("a", ["#ffffff", "#ffe2c4"])}${g("b", ["#fff1d6", "#f2b48e"])}${g("c", ["#fffbe6", "#ffd98a"])}${g("d", ["#ffe9d0", "#e89a80"])}
<filter id="net-blur" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="9"/></filter>
</defs>
<g id="net-bg">
<rect width="300" height="400" fill="url(#net-sky)"/>
<g stroke="#ffb0a8" stroke-width=".8" opacity=".13">${repeat(13, (i) => { const s = p([i - 4, -5, 0]), e = p([i - 4, 8, 0]), s2 = p([-5, i - 4, 0]), e2 = p([8, i - 4, 0]); return `<path d="M${s.map((t) => t.toFixed(0))} L${e.map((t) => t.toFixed(0))} M${s2.map((t) => t.toFixed(0))} L${e2.map((t) => t.toFixed(0))}"/>`; })}</g>
${repeat(28, () => `<circle cx="${(rnd() * 300).toFixed(0)}" cy="${(rnd() * 400).toFixed(0)}" r="${(rnd() * 1.2 + 0.3).toFixed(1)}" fill="#ffe3d6" opacity="${(rnd() * 0.45 + 0.1).toFixed(2)}"/>`)}
</g>
<g id="net-mid">
<path d="M${[[-0.1, -0.1, 0], [2.1, -0.1, 0], [2.1, 1.1, 0], [1.1, 1.1, 0], [1.1, 2.1, 0], [-0.1, 2.1, 0]].map((t) => p(t).map((v) => v.toFixed(1))).join(" L")}Z" fill="#0d0206" opacity=".7" filter="url(#net-blur)" transform="translate(4 14)"/>
<circle cx="${c0[0]}" cy="${(c0[1] - 50).toFixed(1)}" r="140" fill="url(#net-halo)"/>
<g fill="none" stroke="#ffe6b0" stroke-width="1.8" stroke-dasharray="1 6" stroke-linecap="round" opacity=".8"><path d="${arc((s, c) => [1 + s, 0, c])}"/><path d="${arc((s, c) => [0, 1 + s, c])}"/><path d="${arc((s, c) => [1 + s, 1, c])}"/><path d="${arc((s, c) => [1, 1 + s, c])}"/></g>
</g>
<g id="net-hero">
${face([0, -sb, cb], [1, 0, 0], [0, sb, -cb], "L", "b", "#7a1830")}
${face([-sb, 0, cb], [0, 1, 0], [sb, 0, -cb], "P", "a", "#c2283c")}
${face(add([-sb, 0, cb], d), [0, 1, 0], d.map((t) => -t), "T", "c", "#d9641a")}
${face([0, 0, 0], [1, 0, 0], [0, 1, 0], "R", "c", "#c2283c")}
<path d="M${p([0.1, 0.5, 0]).map((t) => t.toFixed(1))} L${(c0[0] - 70).toFixed(1)},${(c0[1] - 190).toFixed(1)} L${(c0[0] + 80).toFixed(1)},${(c0[1] - 190).toFixed(1)} L${p([0.9, 0.5, 0]).map((t) => t.toFixed(1))}Z" fill="url(#net-ray)" opacity=".4"/>
${face([0, 1, 0], [1, 0, 0], [0, 1, 0.04], "F", "a", "#7a1830")}
${face([1, 0, 0], [0, 1, 0], [1, 0, 0.04], "H", "d", "#7a1830")}
<g stroke="#fff6d0" stroke-linecap="round" stroke-width="1.8">${repeat(7, (i) => `<path d="M${(c0[0] - 48 + i * 16).toFixed(0)},${(c0[1] - 70 - (i % 3) * 16).toFixed(0)} v-${12 + (i % 2) * 12}" opacity="${0.45 + (i % 2) * 0.35}"/>`)}</g>
${repeat(14, () => `<circle cx="${(c0[0] - 80 + rnd() * 160).toFixed(0)}" cy="${(40 + rnd() * 200).toFixed(0)}" r="${(rnd() * 1.9 + 0.7).toFixed(1)}" fill="#fff6d0" opacity="${(rnd() * 0.5 + 0.35).toFixed(2)}"/>`)}
</g>`;
};
