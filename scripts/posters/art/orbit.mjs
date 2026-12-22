/** Orbit: a comet of light hops from the inner lane to the outer one around a burning core, slipping past a red block. */
export default ({ rnd, repeat }) => {
  const cx = 150, cy = 186, RO = 108, RI = 68;
  const xy = (deg, r) => [cx + Math.cos((deg * Math.PI) / 180) * r, cy + Math.sin((deg * Math.PI) / 180) * r];
  const pt = (deg, r) => xy(deg, r).map((n) => +n.toFixed(1)).join(",");
  const arc = (a0, a1, r) => `M${pt(a0, r)} A${r},${r} 0 ${a1 - a0 > 180 ? 1 : 0} 1 ${pt(a1, r)}`;
  const block = (deg, r) => { const [x, y] = xy(deg, r); return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="26" fill="url(#orbit-redglow)"/><g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${deg})"><rect x="-9" y="-12" width="22" height="26" rx="5" fill="#3a0512" opacity=".6"/><rect x="-11" y="-13" width="22" height="26" rx="5" fill="url(#orbit-red)"/><rect x="-11" y="-13" width="22" height="26" rx="5" fill="none" stroke="#ffd0c4" stroke-width="1.2" opacity=".7"/></g>`; };
  const spark = (deg, r, s = 1) => { const [x, y] = xy(deg, r); return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${11 * s}" fill="url(#orbit-gold)"/><path d="M${x.toFixed(1)},${(y - 6 * s).toFixed(1)} l${4 * s},${6 * s} l${-4 * s},${6 * s} l${-4 * s},${-6 * s}Z" fill="#fff3b8"/>`; };
  const hop = 232, now = 318, [lx, ly] = xy(now, RO);
  return `<defs>
<radialGradient id="orbit-sky" cx="50%" cy="46%" r="80%"><stop offset="0" stop-color="#3b2aa8"/><stop offset=".5" stop-color="#1a1160"/><stop offset="1" stop-color="#07041f"/></radialGradient>
<radialGradient id="orbit-halo" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#ff8ad0" stop-opacity=".95"/><stop offset=".35" stop-color="#ff4fa3" stop-opacity=".4"/><stop offset="1" stop-color="#ff4fa3" stop-opacity="0"/></radialGradient>
<radialGradient id="orbit-core" cx="36%" cy="30%" r="80%"><stop offset="0" stop-color="#fff6fb"/><stop offset=".4" stop-color="#ff9ed6"/><stop offset=".8" stop-color="#e0368f"/><stop offset="1" stop-color="#7a1260"/></radialGradient>
<radialGradient id="orbit-redglow" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#ff4b4b" stop-opacity=".7"/><stop offset="1" stop-color="#ff4b4b" stop-opacity="0"/></radialGradient>
<linearGradient id="orbit-red" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffb199"/><stop offset=".4" stop-color="#ff4d57"/><stop offset="1" stop-color="#8f0f2e"/></linearGradient>
<radialGradient id="orbit-gold" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#ffe27a" stop-opacity=".9"/><stop offset="1" stop-color="#ffe27a" stop-opacity="0"/></radialGradient>
<radialGradient id="orbit-light" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#fff"/><stop offset=".25" stop-color="#dffbff" stop-opacity=".9"/><stop offset=".6" stop-color="#7de3ff" stop-opacity=".35"/><stop offset="1" stop-color="#7de3ff" stop-opacity="0"/></radialGradient>
<filter id="orbit-blur" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="5"/></filter>
</defs>
<g id="orbit-bg">
<rect width="300" height="400" fill="url(#orbit-sky)"/>
<g fill="none" stroke="#b9a8ff" opacity=".1">${repeat(6, (i) => `<circle cx="${cx}" cy="${cy}" r="${140 + i * 26}"/>`)}</g>
${repeat(40, () => `<circle cx="${(rnd() * 300).toFixed(0)}" cy="${(rnd() * 400).toFixed(0)}" r="${(rnd() * 1.3 + 0.3).toFixed(1)}" fill="#e8e2ff" opacity="${(rnd() * 0.6 + 0.1).toFixed(2)}"/>`)}
<g stroke="#fff" stroke-linecap="round" opacity=".5"><path d="M40,58 h10 M45,53 v10" stroke-width="1"/><path d="M262,300 h8 M266,296 v8" stroke-width="1"/><path d="M252,44 h6 M255,41 v6" stroke-width="1"/></g>
</g>
<g id="orbit-mid">
<circle cx="${cx}" cy="${cy}" r="150" fill="url(#orbit-halo)" opacity=".55"/>
<circle cx="${cx}" cy="${cy}" r="${RO}" fill="none" stroke="#090524" stroke-width="24" opacity=".55"/>
<circle cx="${cx}" cy="${cy}" r="${RI}" fill="none" stroke="#090524" stroke-width="24" opacity=".55"/>
<g fill="none" stroke="#a99cff">${[RO + 12, RO - 12, RI + 12, RI - 12].map((r, i) => `<circle cx="${cx}" cy="${cy}" r="${r}" stroke-width="1.2" opacity="${i % 3 ? 0.3 : 0.5}"/>`).join("")}</g>
<path d="${arc(200, 262, RO + 12)}" fill="none" stroke="#fff" stroke-width="1.6" stroke-linecap="round" opacity=".6"/>
<g stroke="#ffd3ef" stroke-linecap="round">${repeat(24, (i) => `<path d="M${pt(i * 15 + 4, 36)} L${pt(i * 15 + 4, 43 + (i % 3) * 5)}" stroke-width="1.6" opacity="${(0.25 + (i % 3) * 0.2).toFixed(2)}"/>`)}</g>
${spark(8, RO)}${spark(40, RO, 0.8)}${spark(95, RI)}${spark(180, RO, 0.8)}${spark(20, RI, 0.8)}
</g>
<g id="orbit-hero">
<circle cx="${cx}" cy="${cy + 4}" r="34" fill="#12052e" opacity=".6" filter="url(#orbit-blur)"/>
<circle cx="${cx}" cy="${cy}" r="31" fill="url(#orbit-core)"/>
<path d="${arc(190, 270, 26)}" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" opacity=".75"/>
<circle cx="${cx - 10}" cy="${cy - 12}" r="5" fill="#fff" opacity=".8"/>
${block(268, RI)}${block(352, RO)}${block(128, RO)}
<g fill="none" stroke-linecap="round">${repeat(11, (i) => `<path d="${arc(128 + i * 9.4, 128 + (i + 1) * 9.4 + 1, RI)}" stroke="#7de3ff" stroke-width="${(2 + i * 0.75).toFixed(1)}" opacity="${(0.15 + i * 0.07).toFixed(2)}"/>`)}
<path d="M${pt(hop - 2, RI)} Q${pt(hop + 5, RO + 6)} ${pt(hop + 14, RO)}" stroke="#bff3ff" stroke-width="9" opacity=".8"/>
<path d="${arc(hop + 13, now, RO)}" stroke="#7de3ff" stroke-width="18" opacity=".35" filter="url(#orbit-blur)"/>
<path d="${arc(hop + 13, now, RO)}" stroke="#8fe9ff" stroke-width="10" opacity=".9"/>
<path d="M${pt(hop - 2, RI)} Q${pt(hop + 5, RO + 6)} ${pt(hop + 14, RO)} A${RO},${RO} 0 0 1 ${pt(now, RO)}" stroke="#fff" stroke-width="3.4"/></g>
<g stroke="#dffbff" stroke-linecap="round" stroke-width="1.8">${repeat(6, (i) => `<path d="M${pt(hop - 30 + i * 12, RI - 17)} L${pt(hop - 30 + i * 12, RI - 23 - (i % 2) * 5)}" opacity=".7"/>`)}</g>
<circle cx="${lx.toFixed(1)}" cy="${ly.toFixed(1)}" r="34" fill="url(#orbit-light)"/>
<circle cx="${lx.toFixed(1)}" cy="${ly.toFixed(1)}" r="9" fill="#fff"/>
<g stroke="#fff" stroke-linecap="round" stroke-width="1.6" opacity=".9"><path d="M${(lx - 22).toFixed(1)},${ly.toFixed(1)} h44 M${lx.toFixed(1)},${(ly - 22).toFixed(1)} v44"/></g>
</g>`;
};
