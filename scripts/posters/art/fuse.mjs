/** Fuse: a glossy bomb ringed by its fuse; the spark has burnt almost all the way round and sits in the green zone. */
export default ({ rnd, repeat }) => {
  const cx = 150, cy = 186, R = 106, sp = -50;
  const P = (deg, r) => [cx + Math.cos((deg * Math.PI) / 180) * r, cy + Math.sin((deg * Math.PI) / 180) * r];
  const pt = (deg, r) => P(deg, r).map((v) => v.toFixed(1)).join(",");
  const arc = (a0, a1, r) => `M${pt(a0, r)} A${r},${r} 0 ${a1 - a0 > 180 ? 1 : 0} 1 ${pt(a1, r)}`;
  const [sx, sy] = P(sp, R);
  return `<defs>
<radialGradient id="fuse-sky" cx="56%" cy="34%" r="90%"><stop offset="0" stop-color="#4f3fa8"/><stop offset=".45" stop-color="#1d1e56"/><stop offset="1" stop-color="#05050f"/></radialGradient>
<radialGradient id="fuse-halo" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#ffd36b" stop-opacity=".9"/><stop offset=".4" stop-color="#ff7a2c" stop-opacity=".35"/><stop offset="1" stop-color="#ff7a2c" stop-opacity="0"/></radialGradient>
<radialGradient id="fuse-body" cx="34%" cy="26%" r="85%"><stop offset="0" stop-color="#7f86b0"/><stop offset=".3" stop-color="#3a3f66"/><stop offset=".75" stop-color="#14162c"/><stop offset="1" stop-color="#07070f"/></radialGradient>
<linearGradient id="fuse-cap" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#d9dcf2"/><stop offset=".5" stop-color="#7d82a8"/><stop offset="1" stop-color="#2a2c48"/></linearGradient>
<linearGradient id="fuse-zone" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#b9ffd9"/><stop offset="1" stop-color="#1fbf78"/></linearGradient>
<radialGradient id="fuse-spark" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#fff"/><stop offset=".4" stop-color="#fff3b0"/><stop offset="1" stop-color="#ffb43c" stop-opacity="0"/></radialGradient>
<filter id="fuse-blur" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="9"/></filter>
</defs>
<g id="fuse-bg">
<rect width="300" height="400" fill="url(#fuse-sky)"/>
<g fill="none" stroke="#b3b8ff" stroke-width="1">${repeat(5, (i) => `<circle cx="${cx}" cy="${cy}" r="${140 + i * 36}" opacity="${(0.13 - i * 0.022).toFixed(3)}"/>`)}</g>
<g stroke="#ffc48a" stroke-linecap="round" opacity=".22">${repeat(16, () => { const a = -50 + (rnd() - 0.5) * 150, r0 = 130 + rnd() * 60; return `<path d="M${pt(a, r0)} L${pt(a, r0 + 14 + rnd() * 40)}" stroke-width="${(rnd() * 1.6 + 0.5).toFixed(1)}"/>`; })}</g>
${repeat(28, () => `<circle cx="${(rnd() * 300).toFixed(0)}" cy="${(rnd() * 400).toFixed(0)}" r="${(rnd() * 1.2 + 0.3).toFixed(1)}" fill="#e3e4ff" opacity="${(rnd() * 0.45 + 0.1).toFixed(2)}"/>`)}
</g>
<g id="fuse-mid">
<ellipse cx="150" cy="328" rx="110" ry="15" fill="#020207" opacity=".7"/>
<circle cx="${sx.toFixed(1)}" cy="${sy.toFixed(1)}" r="120" fill="url(#fuse-halo)"/>
<circle cx="${cx}" cy="${cy}" r="${R}" fill="none" stroke="#04040c" stroke-width="22" opacity=".55"/>
<circle cx="${cx}" cy="${cy}" r="${R}" fill="none" stroke="#353a80" stroke-width="15"/>
<path d="${arc(-88, -22, R)}" fill="none" stroke="#3dffa0" stroke-width="30" opacity=".45" filter="url(#fuse-blur)"/>
<path d="${arc(-88, -22, R)}" fill="none" stroke="url(#fuse-zone)" stroke-width="20" opacity=".95"/>
<path d="${arc(-87, -23, R + 9)}" fill="none" stroke="#fff" stroke-width="1.4" opacity=".7"/>
<path d="${arc(sp, 262, R)}" fill="none" stroke="#0c0c18" stroke-width="6" stroke-linecap="round" stroke-dasharray="2 7" opacity=".9"/>
${repeat(14, (i) => `<circle cx="${pt(sp + 8 + i * 11, R + (rnd() - 0.5) * 8).replace(",", '" cy="')}" r="${(3.4 - i * 0.2).toFixed(1)}" fill="#ff9a3c" opacity="${(0.8 - i * 0.055).toFixed(2)}"/>`)}
<path d="${arc(-90, sp, R)}" fill="none" stroke="#6a4a22" stroke-width="9" stroke-linecap="round"/>
<path d="${arc(-90, sp, R)}" fill="none" stroke="#f0d49a" stroke-width="6" stroke-linecap="round" stroke-dasharray="5 3"/>
<path d="M${pt(-90, R - 13)} L${pt(-90, R + 14)}" stroke="#ff5a5f" stroke-width="5" stroke-linecap="round"/>
</g>
<g id="fuse-hero">
<circle cx="${cx + 6}" cy="${cy + 12}" r="74" fill="#020207" opacity=".6" filter="url(#fuse-blur)"/>
<rect x="${cx - 17}" y="${cy - 88}" width="34" height="26" rx="6" fill="url(#fuse-cap)" stroke="#0b0b18" stroke-width="2"/>
<path d="M${cx},${cy - 88} Q${cx + 6},${cy - 104} ${pt(-90, R)}" fill="none" stroke="#f0d49a" stroke-width="5" stroke-linecap="round"/>
<circle cx="${cx}" cy="${cy + 2}" r="72" fill="url(#fuse-body)"/>
<circle cx="${cx}" cy="${cy + 2}" r="71" fill="none" stroke="#5bffb0" stroke-width="2.6" opacity=".85"/>
<path d="M${pt(-12, 66)} A66,66 0 0 0 ${pt(-78, 66)}" transform="translate(0 2)" fill="none" stroke="#ffb86b" stroke-width="5" stroke-linecap="round" opacity=".6"/>
<ellipse cx="${cx - 28}" cy="${cy - 26}" rx="22" ry="12" fill="#fff" opacity=".5" transform="rotate(-36 ${cx - 28} ${cy - 26})"/>
<ellipse cx="${cx - 34}" cy="${cy - 32}" rx="8" ry="4" fill="#fff" opacity=".9" transform="rotate(-36 ${cx - 34} ${cy - 32})"/>
<path d="M${pt(150, 62)} A62,62 0 0 0 ${pt(100, 62)}" transform="translate(0 2)" fill="none" stroke="#8f96d0" stroke-width="2" stroke-linecap="round" opacity=".5"/>
<circle cx="${sx.toFixed(1)}" cy="${sy.toFixed(1)}" r="34" fill="url(#fuse-spark)"/>
<path d="M${repeat(16, (i) => { const a = (i * 22.5 + 6) * Math.PI / 180, r = i % 2 ? 7 : 22 + (i % 4) * 5; return `${i ? "L" : ""}${(sx + Math.cos(a) * r).toFixed(1)},${(sy + Math.sin(a) * r).toFixed(1)} `; }).trim()}Z" fill="#fff"/>
<g stroke="#fff0b8" stroke-linecap="round" stroke-width="2.4">${repeat(11, (i) => { const a = (i * 33 + 15) * Math.PI / 180, r0 = 32 + (i % 2) * 5, r1 = r0 + 9 + (i % 3) * 8; return `<path d="M${(sx + Math.cos(a) * r0).toFixed(1)},${(sy + Math.sin(a) * r0).toFixed(1)} L${(sx + Math.cos(a) * r1).toFixed(1)},${(sy + Math.sin(a) * r1).toFixed(1)}" opacity="${i % 2 ? 0.95 : 0.6}"/>`; })}</g>
${repeat(14, () => `<circle cx="${(sx - 70 + rnd() * 120).toFixed(0)}" cy="${(sy - 60 + rnd() * 120).toFixed(0)}" r="${(rnd() * 2 + 0.6).toFixed(1)}" fill="#ffd98a" opacity="${(rnd() * 0.6 + 0.3).toFixed(2)}"/>`)}
</g>`;
};
