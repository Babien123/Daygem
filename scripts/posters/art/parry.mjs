/** Parry: the shield gem in its ring, a blade from the left stopped dead on a white-hot block, another winding up above. */
export default ({ rnd, repeat }) => {
  const cx = 158, cy = 190, R = 70;
  const pt = (deg, r) => `${(cx + Math.cos((deg * Math.PI) / 180) * r).toFixed(1)},${(cy + Math.sin((deg * Math.PI) / 180) * r).toFixed(1)}`;
  const blade = (o) => `<path d="M0,0 L-34,-13 L-112,-7 L-120,0 L-112,7 L-34,13Z" fill="#0a1424" opacity=".5" transform="translate(4 7)"/><path d="M0,0 L-34,-13 L-112,-7 L-120,0Z" fill="url(#parry-steel)"/><path d="M0,0 L-34,13 L-112,7 L-120,0Z" fill="#7f95b8"/><path d="M0,0 L-34,-13 L-112,-7" fill="none" stroke="#fff" stroke-width="1.4" stroke-linejoin="round" opacity="${o}"/><path d="M0,0 H-120" stroke="#fff" stroke-width=".8" opacity=".5"/>`;
  const ix = cx - R, iy = cy;
  return `<defs>
<radialGradient id="parry-sky" cx="52%" cy="44%" r="88%"><stop offset="0" stop-color="#2f6a9a"/><stop offset=".5" stop-color="#17304f"/><stop offset="1" stop-color="#060b18"/></radialGradient>
<radialGradient id="parry-halo" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#fff0b0" stop-opacity=".9"/><stop offset=".4" stop-color="#ffb84d" stop-opacity=".3"/><stop offset="1" stop-color="#ffb84d" stop-opacity="0"/></radialGradient>
<radialGradient id="parry-disc" cx="38%" cy="30%" r="85%"><stop offset="0" stop-color="#4a3f9a"/><stop offset=".6" stop-color="#231c5c"/><stop offset="1" stop-color="#0d0a2c"/></radialGradient>
<linearGradient id="parry-rim" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f3eeff"/><stop offset=".4" stop-color="#a593ff"/><stop offset="1" stop-color="#3a2a90"/></linearGradient>
<linearGradient id="parry-steel" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#b9c9e6"/></linearGradient>
<linearGradient id="parry-trail" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#d9e9ff" stop-opacity="0"/><stop offset="1" stop-color="#d9e9ff" stop-opacity=".55"/></linearGradient>
<filter id="parry-blur" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="9"/></filter>
</defs>
<g id="parry-bg">
<rect width="300" height="400" fill="url(#parry-sky)"/>
<g fill="none" stroke="#a9d4ff" stroke-width="1">${repeat(5, (i) => `<circle cx="${cx}" cy="${cy}" r="${104 + i * 38}" opacity="${(0.15 - i * 0.025).toFixed(3)}"/>`)}</g>
<g stroke="#a9d4ff" stroke-width="1.2" stroke-dasharray="3 8" opacity=".25"><path d="M${cx},0 V400 M0,${cy} H300"/></g>
<g stroke="#cfe6ff" stroke-linecap="round" opacity=".2">${repeat(14, (i) => `<path d="M${(-30 + rnd() * 120).toFixed(0)},${(120 + rnd() * 140).toFixed(0)} h${(30 + rnd() * 80).toFixed(0)}" stroke-width="${(rnd() * 1.6 + 0.5).toFixed(1)}"/>`)}</g>
${repeat(26, () => `<circle cx="${(rnd() * 300).toFixed(0)}" cy="${(rnd() * 400).toFixed(0)}" r="${(rnd() * 1.2 + 0.3).toFixed(1)}" fill="#e0efff" opacity="${(rnd() * 0.45 + 0.1).toFixed(2)}"/>`)}
</g>
<g id="parry-mid">
<ellipse cx="152" cy="324" rx="116" ry="14" fill="#02050c" opacity=".65"/>
<circle cx="${cx + 6}" cy="${cy + 10}" r="${R + 8}" fill="#02050c" opacity=".6" filter="url(#parry-blur)"/>
<circle cx="${cx}" cy="34" r="30" fill="none" stroke="#fff0b0" stroke-width="1.6" opacity=".7"/>
<circle cx="${cx}" cy="34" r="40" fill="none" stroke="#fff0b0" stroke-width="1" opacity=".35"/>
<circle cx="${cx}" cy="40" r="46" fill="url(#parry-halo)" opacity=".7"/>
<g transform="translate(${cx} 78) rotate(90) scale(.62)">${blade(0.9)}</g>
<g transform="translate(296 ${cy}) rotate(180) scale(.5)" opacity=".4">${blade(0.6)}</g>
<circle cx="${cx}" cy="${cy}" r="${R + 6}" fill="url(#parry-rim)"/>
<circle cx="${cx}" cy="${cy}" r="${R - 1}" fill="url(#parry-disc)"/>
<path d="M${pt(205, R + 3)} A${R + 3},${R + 3} 0 0 1 ${pt(300, R + 3)}" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round" opacity=".8"/>
<g fill="none" stroke="#a593ff" stroke-width="1" opacity=".5"><circle cx="${cx}" cy="${cy}" r="${R - 12}"/></g>
</g>
<g id="parry-hero">
<g transform="translate(${cx} ${cy + 2}) scale(4.1)"><path d="M-10,-4 L-5,-10 L5,-10 L10,-4 L0,12Z" fill="#1a1050" opacity=".5" transform="translate(1 1.6)"/><path d="M-10,-4 L-5,-10 L5,-10 L10,-4 L0,12Z" fill="#8b7cf6"/><path d="M-5,-10 L5,-10 L3,-4 L-3,-4Z" fill="#f0ecff"/><path d="M-10,-4 L-5,-10 L-3,-4Z" fill="#c9bfff"/><path d="M-3,-4 L3,-4 L0,12Z" fill="#b3a5ff"/><path d="M3,-4 L10,-4 L0,12Z" fill="#4a38c0"/><path d="M-10,-4 L-5,-10 L5,-10" fill="none" stroke="#fff" stroke-width=".4"/></g>
<rect x="-10" y="${iy - 16}" width="70" height="6" fill="url(#parry-trail)"/><rect x="-10" y="${iy - 3}" width="60" height="8" fill="url(#parry-trail)"/><rect x="-10" y="${iy + 12}" width="72" height="5" fill="url(#parry-trail)"/>
<path d="M${pt(148, R + 3)} A${R + 3},${R + 3} 0 0 1 ${pt(212, R + 3)}" fill="none" stroke="#ffd36b" stroke-width="22" stroke-linecap="round" opacity=".55" filter="url(#parry-blur)"/>
<path d="M${pt(148, R + 3)} A${R + 3},${R + 3} 0 0 1 ${pt(212, R + 3)}" fill="none" stroke="#fff" stroke-width="11" stroke-linecap="round"/>
<g transform="translate(${ix - 6} ${iy})">${blade(1)}</g>
<circle cx="${ix - 5}" cy="${iy}" r="60" fill="url(#parry-halo)"/>
<path d="M${repeat(16, (i) => { const a = (i * 22.5 + 10) * Math.PI / 180, r = i % 2 ? 6 : 20 + (i % 4) * 6; return `${i ? "L" : ""}${(ix - 6 + Math.cos(a) * r).toFixed(1)},${(iy + Math.sin(a) * r).toFixed(1)} `; }).trim()}Z" fill="#fff"/>
<g stroke="#ffe9a8" stroke-linecap="round" stroke-width="2.6">${repeat(9, (i) => { const a = (95 + i * 21) * Math.PI / 180, r0 = 34 + (i % 2) * 6, r1 = r0 + 12 + (i % 3) * 9; return `<path d="M${(ix + Math.cos(a) * r0).toFixed(1)},${(iy + Math.sin(a) * r0).toFixed(1)} L${(ix + Math.cos(a) * r1).toFixed(1)},${(iy + Math.sin(a) * r1).toFixed(1)}" opacity="${i % 2 ? 0.95 : 0.6}"/>`; })}</g>
${repeat(14, () => `<circle cx="${(ix - 60 + rnd() * 110).toFixed(0)}" cy="${(iy - 70 + rnd() * 140).toFixed(0)}" r="${(rnd() * 2 + 0.6).toFixed(1)}" fill="#ffe9a8" opacity="${(rnd() * 0.6 + 0.3).toFixed(2)}"/>`)}
</g>`;
};
