/** Odd Beat: a spinning record carrying a ring of eight beats, one of which has just jumped out of place. */
export default ({ rnd, repeat }) => {
  const cx = 146, cy = 186, R = 112, br = 84;
  const P = (deg, r) => [(cx + Math.cos((deg * Math.PI) / 180) * r).toFixed(1), (cy + Math.sin((deg * Math.PI) / 180) * r).toFixed(1)];
  const wedge = (a0, a1, r) => `M${cx},${cy} L${P(a0, r)} A${r},${r} 0 0 1 ${P(a1, r)} Z`;
  const odd = P(-38, br + 2), was = P(-67.5, br);
  return `<defs>
<radialGradient id="oddbeat-sky" cx="48%" cy="44%" r="88%"><stop offset="0" stop-color="#3a5cf0"/><stop offset=".45" stop-color="#1c1c8a"/><stop offset="1" stop-color="#070424"/></radialGradient>
<radialGradient id="oddbeat-halo" cx="50%" cy="50%" r="50%"><stop offset=".6" stop-color="#7df9ff" stop-opacity=".55"/><stop offset=".8" stop-color="#5a8aff" stop-opacity=".18"/><stop offset="1" stop-color="#5a8aff" stop-opacity="0"/></radialGradient>
<radialGradient id="oddbeat-disc" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#1c1436"/><stop offset=".7" stop-color="#0a0718"/><stop offset="1" stop-color="#1e1a40"/></radialGradient>
<radialGradient id="oddbeat-label" cx="38%" cy="32%" r="80%"><stop offset="0" stop-color="#ffd0f4"/><stop offset=".4" stop-color="#ff5fc8"/><stop offset="1" stop-color="#8a1470"/></radialGradient>
<radialGradient id="oddbeat-pip" cx="35%" cy="30%" r="80%"><stop offset="0" stop-color="#fff"/><stop offset=".4" stop-color="#7df9ff"/><stop offset="1" stop-color="#0f7f9c"/></radialGradient>
<radialGradient id="oddbeat-odd" cx="35%" cy="30%" r="80%"><stop offset="0" stop-color="#fff"/><stop offset=".4" stop-color="#ffe066"/><stop offset="1" stop-color="#f07a1c"/></radialGradient>
<radialGradient id="oddbeat-og" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#ffe066" stop-opacity=".9"/><stop offset="1" stop-color="#ffb03a" stop-opacity="0"/></radialGradient>
<linearGradient id="oddbeat-arm" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#8a9ad8"/></linearGradient>
<clipPath id="oddbeat-clip"><circle cx="${cx}" cy="${cy}" r="${R}"/></clipPath>
</defs>
<g id="oddbeat-bg">
<rect width="300" height="400" fill="url(#oddbeat-sky)"/>
<g fill="none" stroke="#a9c4ff" stroke-linecap="round">${repeat(22, (i) => { const r = 128 + i * 11 + rnd() * 6, a = rnd() * 360, l = 20 + rnd() * 50; return `<path d="M${P(a, r)} A${r.toFixed(0)},${r.toFixed(0)} 0 0 1 ${P(a + l, r)}" stroke-width="${(rnd() * 1.8 + 0.6).toFixed(1)}" opacity="${(rnd() * 0.25 + 0.08).toFixed(2)}"/>`; })}</g>
${repeat(28, () => `<circle cx="${(rnd() * 300).toFixed(0)}" cy="${(rnd() * 400).toFixed(0)}" r="${(rnd() * 1.2 + 0.3).toFixed(1)}" fill="#e1e9ff" opacity="${(rnd() * 0.45 + 0.08).toFixed(2)}"/>`)}
</g>
<g id="oddbeat-mid">
<circle cx="${cx}" cy="${cy}" r="${R + 44}" fill="url(#oddbeat-halo)"/>
<ellipse cx="154" cy="322" rx="112" ry="14" fill="#02030f" opacity=".6"/>
<circle cx="${cx + 7}" cy="${cy + 11}" r="${R}" fill="#02030f" opacity=".5"/>
</g>
<g id="oddbeat-hero">
<circle cx="${cx}" cy="${cy}" r="${R}" fill="url(#oddbeat-disc)" stroke="#4a4a8a" stroke-width="1.5"/>
<g fill="none" stroke="#8f9aff">${repeat(11, (i) => `<circle cx="${cx}" cy="${cy}" r="${44 + i * 6.2}" stroke-width=".8" opacity="${i % 3 ? 0.14 : 0.3}"/>`)}</g>
<g clip-path="url(#oddbeat-clip)"><path d="${wedge(200, 238, R)}" fill="#fff" opacity=".16"/><path d="${wedge(214, 226, R)}" fill="#fff" opacity=".2"/><path d="${wedge(20, 58, R)}" fill="#7df9ff" opacity=".12"/><path d="${wedge(34, 44, R)}" fill="#fff" opacity=".14"/></g>
<path d="M${P(196, R - 2)} A${R - 2},${R - 2} 0 0 1 ${P(262, R - 2)}" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".85"/>
<circle cx="${cx}" cy="${cy}" r="${br}" fill="none" stroke="#7df9ff" stroke-width="1.4" stroke-dasharray="1 5" stroke-linecap="round" opacity=".55"/>
${repeat(8, (i) => { const a = -112.5 + i * 45, p = P(a, br); return i === 1 ? "" : `<circle cx="${p[0]}" cy="${p[1]}" r="17" fill="#7df9ff" opacity=".22"/><circle cx="${p[0]}" cy="${p[1]}" r="${i % 4 === 0 ? 11.5 : 9}" fill="url(#oddbeat-pip)" stroke="#eaffff" stroke-width="1.2"/>`; })}
<circle cx="${cx}" cy="${cy}" r="37" fill="url(#oddbeat-label)" stroke="#ffd0f4" stroke-width="1.4"/>
<circle cx="${cx}" cy="${cy}" r="26" fill="none" stroke="#fff" stroke-width="1" opacity=".4"/><path d="M${cx - 27},${cy - 12} a30,30 0 0 1 20,-17" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" opacity=".85"/>
<circle cx="${cx}" cy="${cy}" r="6" fill="#0a0718" stroke="#ffd0f4" stroke-width="1.5"/>
<circle cx="${was[0]}" cy="${was[1]}" r="10" fill="#0a0718" stroke="#ffe066" stroke-width="2" stroke-dasharray="4 4" opacity=".9"/>
<path d="M${P(-62, br + 3)} A${br + 3},${br + 3} 0 0 1 ${P(-46, br + 3)}" fill="none" stroke="#ffe066" stroke-width="5" stroke-linecap="round" opacity=".45"/>
<circle cx="${odd[0]}" cy="${odd[1]}" r="40" fill="url(#oddbeat-og)"/>
<circle cx="${+odd[0] + 2}" cy="${+odd[1] + 4}" r="15" fill="#02030f" opacity=".5"/>
<circle cx="${odd[0]}" cy="${odd[1]}" r="15" fill="url(#oddbeat-odd)" stroke="#fff" stroke-width="2.2"/><circle cx="${+odd[0] - 5}" cy="${+odd[1] - 5}" r="3.6" fill="#fff"/>
<g stroke="#fff6c9" stroke-linecap="round">${repeat(9, (i) => { const a = (i * 40 + 10) * (Math.PI / 180), r1 = 30 + (i % 2) * 8; return `<path d="M${(+odd[0] + Math.cos(a) * 22).toFixed(1)},${(+odd[1] + Math.sin(a) * 22).toFixed(1)} L${(+odd[0] + Math.cos(a) * r1).toFixed(1)},${(+odd[1] + Math.sin(a) * r1).toFixed(1)}" stroke-width="${i % 2 ? 2.6 : 1.8}" opacity="${i % 2 ? 0.95 : 0.6}"/>`; })}</g>
<path d="M262,52 L231,232" stroke="#02030f" stroke-width="8" stroke-linecap="round" opacity=".4" transform="translate(6 8)"/>
<path d="M262,52 L231,232" stroke="url(#oddbeat-arm)" stroke-width="6.500" stroke-linecap="round"/>
<path d="M221,222 l24,5 l-5,30 l-25,-5 Z" fill="url(#oddbeat-arm)" stroke="#fff" stroke-width="1.2" stroke-linejoin="round"/>
<circle cx="262" cy="52" r="17" fill="#1c1c5a" stroke="#c9d4ff" stroke-width="2"/><circle cx="262" cy="52" r="8" fill="url(#oddbeat-arm)"/>
</g>`;
};
