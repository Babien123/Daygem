/** Rover: a little rover driving its dotted route across a red-planet grid, turning left and right toward the flag. */
export default ({ rnd, repeat }) => {
  const a = 54, ox = 150, oy = 102, f = (v) => v.toFixed(1);
  const p = (x, y, z = 0) => [ox + (x - y) * a * 0.866, oy + (x + y) * a * 0.5 - z * a];
  const P = (x, y, z = 0) => p(x, y, z).map(f).join(",");
  const q = (...pts) => `M${pts.map((t) => P(...t)).join(" L")}Z`;
  const route = [[0.5, 2.6], [0.5, 1.5], [2.5, 1.5], [2.5, 0.5], [2.5, 0.5]];
  const flag = p(2.5, 0.5), R = [1.5, 1.5];
  const box = (x0, y0, x1, y1, z0, z1, t, l, r) => `<path d="${q([x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1])}" fill="${l}"/><path d="${q([x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1])}" fill="${r}"/><path d="${q([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1])}" fill="${t}"/>`;
  const wheel = (x, y) => box(x - 0.14, y - 0.07, x + 0.14, y + 0.07, 0, 0.2, "#4a3a52", "#2a1f33", "#17101f");
  return `<defs>
<radialGradient id="rover-sky" cx="50%" cy="40%" r="85%"><stop offset="0" stop-color="#e2632a"/><stop offset=".45" stop-color="#7a2414"/><stop offset="1" stop-color="#1a0608"/></radialGradient>
<radialGradient id="rover-halo" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#bffcff" stop-opacity=".7"/><stop offset=".5" stop-color="#5fe6f2" stop-opacity=".16"/><stop offset="1" stop-color="#5fe6f2" stop-opacity="0"/></radialGradient>
<radialGradient id="rover-halo2" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#fff0a8" stop-opacity=".8"/><stop offset="1" stop-color="#ffc04a" stop-opacity="0"/></radialGradient>
<linearGradient id="rover-f0" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#c9552a"/><stop offset="1" stop-color="#7a2a18"/></linearGradient>
<linearGradient id="rover-f1" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#b04522"/><stop offset="1" stop-color="#662012"/></linearGradient>
<linearGradient id="rover-top" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#d6dcf0"/></linearGradient>
<linearGradient id="rover-flag" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff6c4"/><stop offset="1" stop-color="#ffb02a"/></linearGradient>
<filter id="rover-blur" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="8"/></filter>
</defs>
<g id="rover-bg">
<rect width="300" height="400" fill="url(#rover-sky)"/>
<circle cx="236" cy="52" r="26" fill="#ffd9a0" opacity=".2"/><circle cx="236" cy="52" r="15" fill="#ffe9c4" opacity=".55"/>
<g stroke="#ffc49a" stroke-width=".8" opacity=".13">${repeat(14, (i) => `<path d="M${P(i - 5, -5)} L${P(i - 5, 9)} M${P(-5, i - 5)} L${P(9, i - 5)}"/>`)}</g>
${repeat(30, () => `<circle cx="${(rnd() * 300).toFixed(0)}" cy="${(rnd() * 400).toFixed(0)}" r="${(rnd() * 1.2 + 0.3).toFixed(1)}" fill="#ffe6d0" opacity="${(rnd() * 0.45 + 0.1).toFixed(2)}"/>`)}
</g>
<g id="rover-mid">
<path d="${q([-0.1, -0.1], [3.1, -0.1], [3.1, 3.1], [-0.1, 3.1])}" fill="#0d0204" opacity=".7" filter="url(#rover-blur)" transform="translate(4 18)"/>
<path d="${q([-0.1, 3.1, 0], [3.1, 3.1, 0], [3.1, 3.1, -0.22], [-0.1, 3.1, -0.22])}" fill="#5a1c10"/><path d="${q([3.1, -0.1, 0], [3.1, 3.1, 0], [3.1, 3.1, -0.22], [3.1, -0.1, -0.22])}" fill="#3a100a"/>
<path d="${q([-0.1, -0.1], [3.1, -0.1], [3.1, 3.1], [-0.1, 3.1])}" fill="#4a160c" stroke="#ffc49a" stroke-width="1.2" stroke-linejoin="round"/>
${repeat(9, (i) => { const x = i % 3, y = Math.floor(i / 3), e = 0.04; return `<path d="${q([x + e, y + e], [x + 1 - e, y + e], [x + 1 - e, y + 1 - e], [x + e, y + 1 - e])}" fill="url(#rover-f${(x + y) % 2})"/>`; })}
<g fill="#3a100a" opacity=".5">${repeat(7, () => { const c = p(rnd() * 2.6 + 0.2, rnd() * 2.6 + 0.2), r = rnd() * 5 + 3; return `<ellipse cx="${f(c[0])}" cy="${f(c[1])}" rx="${f(r)}" ry="${f(r * 0.5)}"/>`; })}</g>
<path d="${q([2.08, 0.08], [2.92, 0.08], [2.92, 0.92], [2.08, 0.92])}" fill="#ffd24a" opacity=".4" stroke="#fff0b8" stroke-width="1.4"/>
<circle cx="${f(flag[0])}" cy="${f(flag[1] - 22)}" r="62" fill="url(#rover-halo2)"/>
<path d="M${route.slice(0, 2).map((t) => P(...t)).join(" L")} L${P(...R)}" fill="none" stroke="#8ffbff" stroke-width="11" stroke-linecap="round" stroke-linejoin="round" opacity=".2"/>
<path d="M${route.slice(0, 2).map((t) => P(...t)).join(" L")} L${P(...R)}" fill="none" stroke="#eaffff" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>
<path d="M${P(...R)} L${route.slice(2).map((t) => P(...t)).join(" L")}" fill="none" stroke="#8ffbff" stroke-width="3" stroke-dasharray="1 8" stroke-linecap="round" stroke-linejoin="round"/>
<circle cx="${P(0.5, 2.6).split(",")[0]}" cy="${P(0.5, 2.6).split(",")[1]}" r="5" fill="#eaffff"/>
</g>
<g id="rover-hero">
<path d="M${f(flag[0])},${f(flag[1])} v-58" stroke="#fff" stroke-width="3" stroke-linecap="round"/>
<path d="M${f(flag[0] + 1.5)},${f(flag[1] - 57)} q14,-6 26,3 q-12,8 -26,17Z" fill="url(#rover-flag)" stroke="#fff6d0" stroke-width="1"/>
<ellipse cx="${f(flag[0])}" cy="${f(flag[1])}" rx="7" ry="3.5" fill="#3a100a" opacity=".6"/>
<circle cx="${P(1.5, 1.5, 0.5).split(",")[0]}" cy="${P(1.5, 1.5, 0.5).split(",")[1]}" r="74" fill="url(#rover-halo)"/>
<g transform="translate(${P(1.5, 1.5).replace(",", " ")}) scale(1.28) translate(${p(1.5, 1.5).map((t) => f(-t)).join(" ")})">
<path d="${q([0.95, 1.12], [2.05, 1.12], [2.05, 1.88], [0.95, 1.88])}" fill="#1a0608" opacity=".55" transform="translate(5 7)"/>
<g stroke="#1a1026" stroke-width=".9" stroke-linejoin="round">
${wheel(1.2, 1.1)}${wheel(1.8, 1.1)}
${box(1.0, 1.17, 2.0, 1.83, 0.14, 0.46, "url(#rover-top)", "#aab4d6", "#6f7aa8")}
${wheel(1.2, 1.9)}${wheel(1.8, 1.9)}
${box(1.25, 1.3, 1.7, 1.7, 0.46, 0.62, "#bffcff", "#3fc4dc", "#1f8aa8")}
<path d="${q([2.0, 1.25, 0.2], [2.0, 1.75, 0.2], [2.42, 1.5, 0.2])}" fill="#ffc24a"/><path d="${q([2.0, 1.25, 0.4], [2.0, 1.75, 0.4], [2.42, 1.5, 0.3])}" fill="#fff0a8"/>
</g>
<path d="M${P(1.15, 1.6, 0.62)} L${P(1.15, 1.6, 1.15)}" stroke="#fff" stroke-width="1.6" stroke-linecap="round"/><circle cx="${P(1.15, 1.6, 1.2).split(",")[0]}" cy="${P(1.15, 1.6, 1.2).split(",")[1]}" r="3.6" fill="#ff5a5a" stroke="#fff" stroke-width="1"/>
<path d="M${P(1.05, 1.22, 0.45)} L${P(1.95, 1.22, 0.45)}" stroke="#fff" stroke-width="1.6" stroke-linecap="round" opacity=".9"/>
</g>
<g fill="#ffd9c0">${repeat(10, () => { const c = p(0.3 + rnd() * 0.5, 1.2 + rnd() * 0.7, rnd() * 0.3); return `<circle cx="${f(c[0])}" cy="${f(c[1])}" r="${f(rnd() * 3 + 1)}" opacity="${f(rnd() * 0.4 + 0.2)}"/>`; })}</g>
<g transform="translate(${P(2.5, 1.5).replace(",", " ")})"><path d="M-12,2 q-2,-17 12,-22" fill="none" stroke="#fff6c4" stroke-width="3" stroke-linecap="round"/><path d="M7,-24 l-9,-3 l3,10Z" fill="#fff6c4"/></g>
${repeat(9, () => `<circle cx="${(30 + rnd() * 240).toFixed(0)}" cy="${(40 + rnd() * 240).toFixed(0)}" r="${(rnd() * 1.7 + 0.6).toFixed(1)}" fill="#fff" opacity="${(rnd() * 0.5 + 0.3).toFixed(2)}"/>`)}
</g>`;
};
