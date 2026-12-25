/** Blend: a flash of glossy violet and gold dots, the violet share ringed around them. */
export default ({ rnd, repeat }) => {
  const cx = 150, cy = 186, R = 96, rad = Math.PI / 180;
  const dots = [];
  for (let k = 0; k < 4000 && dots.length < 46; k++) {
    const a = rnd() * 6.283, q = Math.sqrt(rnd()) * R, s = 7 + rnd() * 9;
    const x = cx + Math.cos(a) * q, y = cy + Math.sin(a) * q;
    if (q + s > R + 5) continue;
    if (dots.every((d) => Math.hypot(d.x - x, d.y - y) > d.s + s + 1.5)) dots.push({ x, y, s, v: rnd() < 0.62 });
  }
  dots.sort((a, b) => a.y - b.y);
  const share = dots.filter((d) => d.v).length / dots.length, end = -90 + share * 360;
  const pt = (deg, q) => `${(cx + Math.cos(deg * rad) * q).toFixed(1)},${(cy + Math.sin(deg * rad) * q).toFixed(1)}`;
  const arc = (a0, a1, q) => `M${pt(a0, q)} A${q},${q} 0 ${a1 - a0 > 180 ? 1 : 0} 1 ${pt(a1, q)}`;
  const Q = R + 20;
  return `<defs>
<radialGradient id="blend-sky" cx="50%" cy="44%" r="90%"><stop offset="0" stop-color="#7a2452"/><stop offset=".45" stop-color="#3a0f30"/><stop offset="1" stop-color="#0d030f"/></radialGradient>
<radialGradient id="blend-halo"><stop offset="0" stop-color="#ffe6b0" stop-opacity=".55"/><stop offset=".6" stop-color="#c88cff" stop-opacity=".2"/><stop offset="1" stop-color="#c88cff" stop-opacity="0"/></radialGradient>
<radialGradient id="blend-pan" cx="36%" cy="28%" r="90%"><stop offset="0" stop-color="#4a1c48"/><stop offset=".6" stop-color="#220a26"/><stop offset="1" stop-color="#0c030f"/></radialGradient>
<radialGradient id="blend-v" cx="34%" cy="28%" r="80%"><stop offset="0" stop-color="#f1e8ff"/><stop offset=".3" stop-color="#b08cff"/><stop offset=".75" stop-color="#6a3ce0"/><stop offset="1" stop-color="#34128a"/></radialGradient>
<radialGradient id="blend-g" cx="34%" cy="28%" r="80%"><stop offset="0" stop-color="#fffbe0"/><stop offset=".3" stop-color="#ffd25a"/><stop offset=".75" stop-color="#f09a1e"/><stop offset="1" stop-color="#9a4a08"/></radialGradient>
<linearGradient id="blend-va" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#d9c8ff"/><stop offset="1" stop-color="#7a4cf0"/></linearGradient>
<linearGradient id="blend-ga" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff0b0"/><stop offset="1" stop-color="#f0a020"/></linearGradient>
<filter id="blend-blur" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="8"/></filter>
<g id="blend-dv"><circle cx=".12" cy=".2" r="1.06" fill="#12040f" opacity=".5"/><circle r="1" fill="url(#blend-v)"/><ellipse cx="-.36" cy="-.42" rx=".3" ry=".2" fill="#fff" opacity=".8" transform="rotate(-35 -.36 -.42)"/></g>
<g id="blend-dg"><circle cx=".12" cy=".2" r="1.06" fill="#12040f" opacity=".5"/><circle r="1" fill="url(#blend-g)"/><ellipse cx="-.36" cy="-.42" rx=".3" ry=".2" fill="#fff" opacity=".85" transform="rotate(-35 -.36 -.42)"/></g>
</defs>
<g id="blend-bg">
<rect width="300" height="400" fill="url(#blend-sky)"/>
<g stroke="#ffc4e6" stroke-linecap="round" opacity=".14">${repeat(40, (i) => { const a = i * 9 + rnd() * 5, q0 = 150 + rnd() * 30, q1 = q0 + 30 + rnd() * 90; return `<path d="M${pt(a, q0)} L${pt(a, q1)}" stroke-width="${(rnd() * 1.6 + 0.5).toFixed(1)}"/>`; })}</g>
${repeat(26, (i) => `<circle cx="${(rnd() * 300).toFixed(0)}" cy="${(rnd() * 400).toFixed(0)}" r="${(rnd() * 2.2 + 0.5).toFixed(1)}" fill="${i % 3 ? "#b89cff" : "#ffd772"}" opacity="${(rnd() * 0.4 + 0.1).toFixed(2)}"/>`)}
</g>
<g id="blend-mid">
<ellipse cx="150" cy="334" rx="104" ry="13" fill="#070108" opacity=".6"/>
<circle cx="${cx}" cy="${cy}" r="170" fill="url(#blend-halo)"/>
<circle cx="${cx + 4}" cy="${cy + 8}" r="${Q + 6}" fill="#070108" opacity=".55" filter="url(#blend-blur)"/>
<circle cx="${cx}" cy="${cy}" r="${Q + 9}" fill="#1a0718"/>
<circle cx="${cx}" cy="${cy}" r="${R + 10}" fill="url(#blend-pan)"/>
<path d="${arc(-88, end - 2, Q)}" fill="none" stroke="#8a5cff" stroke-width="16" opacity=".5" filter="url(#blend-blur)"/>
<path d="${arc(-88, end - 2, Q)}" fill="none" stroke="url(#blend-va)" stroke-width="10" stroke-linecap="round"/>
<path d="${arc(end + 4, 266, Q)}" fill="none" stroke="url(#blend-ga)" stroke-width="10" stroke-linecap="round"/>
<path d="${arc(200, 262, Q + 3)}" fill="none" stroke="#fff" stroke-width="1.5" stroke-linecap="round" opacity=".8"/>
<path d="${arc(-80, -30, Q + 3)}" fill="none" stroke="#fff" stroke-width="1.5" stroke-linecap="round" opacity=".5"/>
</g>
<g id="blend-hero">
${dots.map((d) => `<use href="#blend-d${d.v ? "v" : "g"}" transform="translate(${d.x.toFixed(1)} ${d.y.toFixed(1)}) scale(${d.s.toFixed(1)})"/>`).join("")}
<use href="#blend-dv" transform="translate(40 96) scale(13)"/><use href="#blend-dg" transform="translate(262 262) scale(11)"/><use href="#blend-dv" transform="translate(268 78) scale(6)" opacity=".8"/><use href="#blend-dg" transform="translate(30 284) scale(7)" opacity=".8"/>
<g stroke="#fff3d8" stroke-linecap="round" stroke-width="2.2">${repeat(12, (i) => { const a = i * 30 + 12; return `<path d="M${pt(a, Q + 16)} L${pt(a, Q + 23 + (i % 2) * 8)}" opacity="${i % 2 ? 0.8 : 0.45}"/>`; })}</g>
</g>`;
};
