/** Roll: a white die caught tipping over its edge across a felt board, toward the gem pad that wants a three on top. */
export default ({ rnd, repeat }) => {
  const a = 58, ox = 132, oy = 126, f = (v) => v.toFixed(1);
  const p = ([x, y, z]) => [ox + (x - y) * a * 0.866, oy + (x + y) * a * 0.5 - z * a];
  const P = (x, y, z = 0) => p([x, y, z]).map(f).join(",");
  const add = (u, v) => u.map((t, i) => t + v[i]);
  const PIP = { 1: [[0.5, 0.5]], 2: [[0.27, 0.27], [0.73, 0.73]], 3: [[0.25, 0.25], [0.5, 0.5], [0.75, 0.75]], 4: [[0.27, 0.27], [0.73, 0.27], [0.27, 0.73], [0.73, 0.73]], 5: [[0.25, 0.25], [0.75, 0.25], [0.5, 0.5], [0.25, 0.75], [0.75, 0.75]], 6: [[0.27, 0.22], [0.27, 0.5], [0.27, 0.78], [0.73, 0.22], [0.73, 0.5], [0.73, 0.78]] };
  const mat = (o, u, v) => `matrix(${[u[0] - o[0], u[1] - o[1], v[0] - o[0], v[1] - o[1], o[0], o[1]].map(f).join(" ")})`;
  const FACES = [[[-1, 0, 1], [1, 0, 0], [0, 1, 0], 2, [0, 0, 1]], [[0, 0, 1], [0, 1, 0], [0, 0, -1], 4, [1, 0, 0]], [[-1, 1, 1], [1, 0, 0], [0, 0, -1], 1, [0, 1, 0]], [[-1, 0, 1], [0, 1, 0], [0, 0, -1], 3, [-1, 0, 0]], [[-1, 0, 0], [1, 0, 0], [0, 1, 0], 5, [0, 0, -1]]];
  const die = (deg, ghost) => {
    const t = (deg * Math.PI) / 180, c = Math.cos(t), s = Math.sin(t);
    const R = ([x, y, z]) => [c * x + s * z, y, -s * x + c * z], W = (v) => add([1, 1, 0], R(v));
    return FACES.map(([O, U, V, n, N0]) => {
      const N = R(N0);
      const o = p(W(O)), u = p(W(add(O, U))), v = p(W(add(O, V)));
      if (N[0] + N[1] + N[2] <= 0) return "";
      if (ghost) return `<rect width="1" height="1" transform="${mat(o, u, v)}"/>`;
      const sh = Math.min(0.62, Math.max(0, 0.62 - 0.75 * Math.max(0, 0.1 * N[0] + 0.5 * N[1] + 0.86 * N[2])));
      return `<g transform="${mat(o, u, v)}"><rect width="1" height="1" rx=".06" fill="#c9cfe0"/><rect x=".035" y=".035" width=".93" height=".93" rx=".15" fill="url(#roll-die)"/><rect width="1" height="1" rx=".06" fill="#25305a" opacity="${sh.toFixed(2)}"/>${PIP[n].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="${n === 1 ? 0.15 : 0.095}" fill="${n === 1 ? "#e8334a" : "#1b2040"}"/>`).join("")}</g>`;
    }).join("");
  };
  const gem = p([2.5, 1.5, 0.75]);
  return `<defs>
<radialGradient id="roll-sky" cx="50%" cy="42%" r="85%"><stop offset="0" stop-color="#5c9a1e"/><stop offset=".45" stop-color="#1f4d12"/><stop offset="1" stop-color="#061405"/></radialGradient>
<radialGradient id="roll-halo" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#ff9ad0" stop-opacity=".8"/><stop offset=".45" stop-color="#ff4f9a" stop-opacity=".22"/><stop offset="1" stop-color="#ff4f9a" stop-opacity="0"/></radialGradient>
<radialGradient id="roll-halo2" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#f4ffd0" stop-opacity=".55"/><stop offset="1" stop-color="#d6ff8a" stop-opacity="0"/></radialGradient>
<linearGradient id="roll-die" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#e9ecf7"/></linearGradient>
<linearGradient id="roll-f0" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#3f7a1c"/><stop offset="1" stop-color="#1c4410"/></linearGradient>
<linearGradient id="roll-f1" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#2f6216"/><stop offset="1" stop-color="#14340c"/></linearGradient>
<filter id="roll-blur" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="8"/></filter>
</defs>
<g id="roll-bg">
<rect width="300" height="400" fill="url(#roll-sky)"/>
<g stroke="#d6ff9a" stroke-width=".8" opacity=".12">${repeat(13, (i) => `<path d="M${P(i - 5, -5)} L${P(i - 5, 8)} M${P(-5, i - 5)} L${P(8, i - 5)}"/>`)}</g>
${repeat(28, () => `<circle cx="${(rnd() * 300).toFixed(0)}" cy="${(rnd() * 400).toFixed(0)}" r="${(rnd() * 1.2 + 0.3).toFixed(1)}" fill="#f0ffd6" opacity="${(rnd() * 0.45 + 0.1).toFixed(2)}"/>`)}
</g>
<g id="roll-mid">
<path d="M${P(-0.1, -0.1)} L${P(3.1, -0.1)} L${P(3.1, 2.1)} L${P(-0.1, 2.1)}Z" fill="#020802" opacity=".7" filter="url(#roll-blur)" transform="translate(4 18)"/>
<path d="M${P(-0.1, 2.1)} L${P(3.1, 2.1)} L${P(3.1, 2.1, -0.2)} L${P(-0.1, 2.1, -0.2)}Z" fill="#17380e"/><path d="M${P(3.1, -0.1)} L${P(3.1, 2.1)} L${P(3.1, 2.1, -0.2)} L${P(3.1, -0.1, -0.2)}Z" fill="#0c2208"/>
<path d="M${P(-0.1, -0.1)} L${P(3.1, -0.1)} L${P(3.1, 2.1)} L${P(-0.1, 2.1)}Z" fill="#10300a" stroke="#c9f58a" stroke-width="1.2" stroke-linejoin="round"/>
${repeat(6, (i) => { const x = i % 3, y = Math.floor(i / 3), e = 0.04; return `<path d="M${P(x + e, y + e)} L${P(x + 1 - e, y + e)} L${P(x + 1 - e, y + 1 - e)} L${P(x + e, y + 1 - e)}Z" fill="url(#roll-f${(x + y) % 2})"/>`; })}
<g transform="${mat(p([2, 1, 0]), p([3, 1, 0]), p([2, 2, 0]))}"><rect x=".07" y=".07" width=".86" height=".86" rx=".14" fill="#ff4f9a" opacity=".3"/><rect x=".07" y=".07" width=".86" height=".86" rx=".14" fill="none" stroke="#ffc0e0" stroke-width="1.6" stroke-dasharray="5 4" vector-effect="non-scaling-stroke"/>${PIP[3].map(([x, y]) => `<circle cx="${x}" cy="${y}" r=".085" fill="#ffe0f0"/>`).join("")}</g>
<circle cx="${f(gem[0])}" cy="${f(gem[1] + 8)}" r="78" fill="url(#roll-halo)"/>
<circle cx="${P(0.9, 1.5, 0.7).split(",")[0]}" cy="${P(0.9, 1.5, 0.7).split(",")[1]}" r="96" fill="url(#roll-halo2)"/>
<path d="M${P(0, 1)} L${P(1.75, 1)} L${P(1.75, 2)} L${P(0, 2)}Z" fill="#031003" opacity=".5"/>
<g fill="#fff" opacity=".1">${die(0, 1)}</g><g fill="#fff" opacity=".13">${die(12, 1)}</g>
</g>
<g id="roll-hero">
<g stroke="#1b2040" stroke-width=".02" stroke-linejoin="round">${die(24)}</g>
<path d="M${repeat(8, (i) => { const t = ((45 + i * 3.4) * Math.PI) / 180; return `${i ? "L" : ""}${P(1 - Math.cos(t) * 1.5, 1, Math.sin(t) * 1.5)} `; })}" fill="none" stroke="#fff" stroke-width="2.2" stroke-dasharray="2 6" stroke-linecap="round" opacity=".8"/>
<path d="M${repeat(7, (i) => { const t = ((30 + i * 7) * Math.PI) / 180; return `${i ? "L" : ""}${P(1 + Math.sin(t) * 1.3, 1.5, Math.cos(t) * 1.3)} `; })}" fill="none" stroke="#f4ffd0" stroke-width="3" stroke-linecap="round"/>
<path d="M${P(2.3, 1.5, 0.1)} L${P(2.42, 1.5, 0.42)} L${P(2.08, 1.5, 0.36)}Z" fill="#f4ffd0"/>
<g transform="translate(${f(gem[0])} ${f(gem[1])})"><ellipse cy="36" rx="17" ry="6" fill="#200010" opacity=".5"/>
<path d="M0,-25 L20,-9 L0,25 L-20,-9Z" fill="#ff4f9a" stroke="#fff" stroke-width="1.2" stroke-linejoin="round"/><path d="M0,-25 L20,-9 L0,-4 L-20,-9Z" fill="#ffd0e6"/><path d="M0,-4 L20,-9 L0,25Z" fill="#b01860"/><path d="M0,-25 L-9,-8 L0,-4 L9,-8Z" fill="#fff" opacity=".7"/>
<g stroke="#fff" stroke-width="2" stroke-linecap="round"><path d="M-27,-22 l-7,-6 M27,-22 l7,-6 M0,-33 v-10" opacity=".9"/></g><circle cx="-8" cy="-13" r="2.4" fill="#fff"/></g>
${repeat(10, () => `<circle cx="${(30 + rnd() * 240).toFixed(0)}" cy="${(40 + rnd() * 240).toFixed(0)}" r="${(rnd() * 1.7 + 0.6).toFixed(1)}" fill="#fff" opacity="${(rnd() * 0.5 + 0.3).toFixed(2)}"/>`)}
</g>`;
};
