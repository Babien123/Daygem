/** Cast: two lamps throw the shadows of a cube stack onto the two walls of a warm, dark room. */
export default ({ rnd, repeat }) => {
  const a = 27, hh = 31, ox = 150, oy = 178, W = 3.75;
  const p = (x, y, z) => [ox + (x - y) * a, oy + (x + y) * a * 0.5 - z * hh];
  const P = (x, y, z) => p(x, y, z).map((v) => v.toFixed(1)).join(",");
  const q = (...pts) => `M${pts.map((t) => P(...t)).join(" L")}Z`;
  const H = [[3, 0, 1], [0, 2, 0], [1, 0, 0]], prof = [3, 2, 1];
  const list = [];
  for (let y = 0; y < 3; y++) for (let x = 0; x < 3; x++) for (let z = 0; z < H[y][x]; z++) list.push([x + 1, y + 1, z]);
  list.sort((s, t) => s[0] + s[1] - (t[0] + t[1]) || s[2] - t[2]);
  const cube = ([x, y, z]) => `<path d="${q([x, y + 1, z], [x + 1, y + 1, z], [x + 1, y + 1, z + 1], [x, y + 1, z + 1])}" fill="url(#cast-l)"/><path d="${q([x + 1, y, z], [x + 1, y + 1, z], [x + 1, y + 1, z + 1], [x + 1, y, z + 1])}" fill="url(#cast-r)"/><path d="${q([x, y, z + 1], [x + 1, y, z + 1], [x + 1, y + 1, z + 1], [x, y + 1, z + 1])}" fill="url(#cast-t)" stroke="#fff"/>`;
  const L1 = p(2.6, 5.1, 0.35), L2 = p(5.1, 2.6, 0.35);
  const lamp = (L) => `<g transform="translate(${L[0].toFixed(1)} ${L[1].toFixed(1)})"><ellipse cy="13" rx="15" ry="5" fill="#0a0303" opacity=".6"/><circle r="46" fill="url(#cast-glow)"/><path d="M-7,12 h14 l-2,-7 h-10Z" fill="#5a2a14" stroke="#ffcf8a" stroke-width=".8"/><circle r="9.5" fill="url(#cast-bulb)"/><circle cx="-3" cy="-3" r="2.6" fill="#fff"/><g stroke="#fff3c9" stroke-width="1.6" stroke-linecap="round">${repeat(8, (i) => { const t = (i * Math.PI) / 4 + 0.4; return `<path d="M${(Math.cos(t) * 14).toFixed(1)},${(Math.sin(t) * 14).toFixed(1)} L${(Math.cos(t) * (19 + (i % 2) * 4)).toFixed(1)},${(Math.sin(t) * (19 + (i % 2) * 4)).toFixed(1)}" opacity="${i % 2 ? 0.9 : 0.5}"/>`; })}</g></g>`;
  return `<defs>
<radialGradient id="cast-sky" cx="50%" cy="44%" r="85%"><stop offset="0" stop-color="#8a3a14"/><stop offset=".45" stop-color="#3d1410"/><stop offset="1" stop-color="#0d0406"/></radialGradient>
<linearGradient id="cast-wl" x1="1" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#ffd98a"/><stop offset=".55" stop-color="#f28a3a"/><stop offset="1" stop-color="#a8431f"/></linearGradient>
<linearGradient id="cast-wr" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#ffe6a0"/><stop offset=".55" stop-color="#ff9c48"/><stop offset="1" stop-color="#b54a22"/></linearGradient>
<radialGradient id="cast-floor" cx="50%" cy="60%" r="60%"><stop offset="0" stop-color="#b85a26"/><stop offset="1" stop-color="#4a1c12"/></radialGradient>
<linearGradient id="cast-t" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#d9d2ee"/></linearGradient>
<linearGradient id="cast-l" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c9bfe6"/><stop offset="1" stop-color="#ffd7a6"/></linearGradient>
<linearGradient id="cast-r" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8f84b8"/><stop offset="1" stop-color="#e8a878"/></linearGradient>
<radialGradient id="cast-glow" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#fff3b8" stop-opacity=".9"/><stop offset=".3" stop-color="#ffc24a" stop-opacity=".4"/><stop offset="1" stop-color="#ffc24a" stop-opacity="0"/></radialGradient>
<radialGradient id="cast-bulb" cx="38%" cy="32%" r="75%"><stop offset="0" stop-color="#fff"/><stop offset=".5" stop-color="#ffe27a"/><stop offset="1" stop-color="#ff9a2a"/></radialGradient>
<linearGradient id="cast-ray" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#ffe9a8" stop-opacity=".5"/><stop offset="1" stop-color="#ffe9a8" stop-opacity="0"/></linearGradient>
<filter id="cast-blur" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="8"/></filter>
</defs>
<g id="cast-bg">
<rect width="300" height="400" fill="url(#cast-sky)"/>
<g stroke="#ffb27a" stroke-width=".8" opacity=".12">${repeat(13, (i) => `<path d="M${P(i - 5, -5, 0)} L${P(i - 5, 9, 0)} M${P(-5, i - 5, 0)} L${P(9, i - 5, 0)}"/>`)}</g>
${repeat(26, () => `<circle cx="${(rnd() * 300).toFixed(0)}" cy="${(rnd() * 400).toFixed(0)}" r="${(rnd() * 1.2 + 0.3).toFixed(1)}" fill="#ffe3c0" opacity="${(rnd() * 0.45 + 0.1).toFixed(2)}"/>`)}
</g>
<g id="cast-mid">
<path d="${q([0, 0, 0], [4.3, 0, 0], [4.3, 4.3, 0], [0, 4.3, 0])}" fill="#050102" opacity=".7" filter="url(#cast-blur)" transform="translate(4 16)"/>
<path d="${q([0, 0, 0], [0, 4.15, 0], [0, 4.15, W], [0, 0, W])}" fill="url(#cast-wl)" stroke="#ffe9c0" stroke-width="1.2" stroke-linejoin="round"/>
<path d="${q([0, 0, 0], [4.15, 0, 0], [4.15, 0, W], [0, 0, W])}" fill="url(#cast-wr)" stroke="#fff3d0" stroke-width="1.2" stroke-linejoin="round"/>
<g stroke="#7a2a12" stroke-width=".7" opacity=".25">${repeat(3, (i) => `<path d="M${P(0, 0, i + 1)} L${P(0, 4.15, i + 1)} M${P(0, 0, i + 1)} L${P(4.15, 0, i + 1)}"/>`)}</g>
<g fill="#2a0d2e" opacity=".82" stroke="#2a0d2e" stroke-width="1.5" stroke-linejoin="round">${prof.map((h, i) => `<path d="${q([0, i + 1, 0], [0, i + 2, 0], [0, i + 2, h], [0, i + 1, h])}"/><path d="${q([i + 1, 0, 0], [i + 2, 0, 0], [i + 2, 0, h], [i + 1, 0, h])}"/>`).join("")}</g>
<path d="${q([0, 0, 0], [4.15, 0, 0], [4.15, 4.15, 0], [0, 4.15, 0])}" fill="url(#cast-floor)" stroke="#ffc98a" stroke-width="1.2" stroke-linejoin="round"/>
<g stroke="#ffd9a0" stroke-width=".8" opacity=".35">${repeat(3, (i) => `<path d="M${P(i + 1, 0, 0)} L${P(i + 1, 4, 0)} M${P(0, i + 1, 0)} L${P(4, i + 1, 0)}"/>`)}</g>
<path d="${q([0, 1, 0], [3, 1, 0], [3, 2, 0], [2, 2, 0], [2, 3, 0], [1, 3, 0], [1, 4, 0], [0, 4, 0])}" fill="#2a0d2e" opacity=".4"/><path d="${q([1, 0, 0], [4, 0, 0], [4, 1, 0], [3, 1, 0], [3, 3, 0], [2, 3, 0], [2, 2, 0], [1, 2, 0])}" fill="#2a0d2e" opacity=".32"/>
</g>
<g id="cast-hero">
<path d="M${L1[0].toFixed(1)},${L1[1].toFixed(1)} L${P(0, 0.6, W)} L${P(0, 4.1, W * 0.5)}Z" fill="url(#cast-ray)" opacity=".4"/>
<path d="M${L2[0].toFixed(1)},${L2[1].toFixed(1)} L${P(0.6, 0, W)} L${P(4.1, 0, W * 0.5)}Z" fill="url(#cast-ray)" opacity=".4"/>
<g stroke="#3a1a3a" stroke-width="1" stroke-linejoin="round">${list.map(cube).join("")}</g>
${lamp(L1)}${lamp(L2)}
${repeat(14, () => `<circle cx="${(40 + rnd() * 220).toFixed(0)}" cy="${(60 + rnd() * 230).toFixed(0)}" r="${(rnd() * 1.7 + 0.6).toFixed(1)}" fill="#fff3c9" opacity="${(rnd() * 0.5 + 0.3).toFixed(2)}"/>`)}
</g>`;
};
