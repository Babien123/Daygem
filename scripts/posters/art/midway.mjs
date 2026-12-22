/** Midway: a looping track lit gold from its start dot to the two-thirds mark, where the tap lands. */
export default ({ rnd, repeat }) => {
  const seg = [[[36, 262], [96, 268], [150, 236], [160, 176]], [[160, 176], [172, 100], [96, 76], [88, 132]], [[88, 132], [80, 196], [190, 216], [262, 92]]];
  const pts = [];
  for (const [a, b, c, d] of seg) for (let i = 0; i < 30; i++) { const t = i / 30, u = 1 - t; pts.push([0, 1].map((k) => u * u * u * a[k] + 3 * u * u * t * b[k] + 3 * u * t * t * c[k] + t * t * t * d[k])); }
  pts.push([262, 92]);
  let len = 0; const acc = [0];
  for (let i = 1; i < pts.length; i++) { len += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); acc.push(len); }
  const cut = acc.findIndex((v) => v >= (len * 2) / 3);
  const d = (arr) => arr.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)},${y.toFixed(1)}`).join("");
  const full = "M36,262 C96,268 150,236 160,176 C172,100 96,76 88,132 C80,196 190,216 262,92";
  const done = d(pts.slice(0, cut + 1).filter((_, i) => i % 2 === 0 || i === cut));
  const [mx, my] = pts[cut], [nx, ny] = pts[cut + 1];
  const tl = Math.hypot(nx - mx, ny - my), ux = (nx - mx) / tl, uy = (ny - my) / tl;
  return `<defs>
<radialGradient id="midway-sky" cx="58%" cy="40%" r="92%"><stop offset="0" stop-color="#c22c58"/><stop offset=".45" stop-color="#5c0f30"/><stop offset="1" stop-color="#14030c"/></radialGradient>
<radialGradient id="midway-halo"><stop offset="0" stop-color="#ffe9a0" stop-opacity=".95"/><stop offset=".3" stop-color="#ffd25a" stop-opacity=".45"/><stop offset="1" stop-color="#ffd25a" stop-opacity="0"/></radialGradient>
<linearGradient id="midway-gold" gradientUnits="userSpaceOnUse" x1="36" y1="262" x2="230" y2="120"><stop offset="0" stop-color="#ff9a2e"/><stop offset=".6" stop-color="#ffd25a"/><stop offset="1" stop-color="#fff6c8"/></linearGradient>
<radialGradient id="midway-dot" cx="34%" cy="28%" r="80%"><stop offset="0" stop-color="#fffbe0"/><stop offset=".45" stop-color="#ffc03a"/><stop offset="1" stop-color="#a84a08"/></radialGradient>
<filter id="midway-blur" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="8"/></filter>
</defs>
<g id="midway-bg">
<rect width="300" height="400" fill="url(#midway-sky)"/>
<g fill="none" stroke="#ffb0c4" stroke-width=".8" opacity=".14">${repeat(7, (i) => `<circle cx="${mx.toFixed(0)}" cy="${my.toFixed(0)}" r="${40 + i * 38}"/>`)}</g>
<g stroke="#ffb0c4" stroke-linecap="round" opacity=".14">${repeat(16, (i) => `<path d="M${(-30 + rnd() * 240).toFixed(0)},${14 + i * 24} h${(30 + rnd() * 110).toFixed(0)}" stroke-width="${(rnd() * 1.6 + 0.5).toFixed(1)}"/>`)}</g>
${repeat(28, () => `<circle cx="${(rnd() * 300).toFixed(0)}" cy="${(rnd() * 400).toFixed(0)}" r="${(rnd() * 1.2 + 0.3).toFixed(1)}" fill="#ffe0e8" opacity="${(rnd() * 0.45 + 0.08).toFixed(2)}"/>`)}
</g>
<g id="midway-mid">
<ellipse cx="150" cy="330" rx="112" ry="12" fill="#0a0105" opacity=".55"/>
<path d="${full}" fill="none" stroke="#0a0105" stroke-width="22" stroke-linecap="round" opacity=".55" transform="translate(6 12)" filter="url(#midway-blur)"/>
<path d="${full}" fill="none" stroke="#2a0714" stroke-width="20" stroke-linecap="round"/>
<path d="${full}" fill="none" stroke="#f4dce2" stroke-width="13" stroke-linecap="round"/>
<path d="${full}" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" transform="translate(-2.5 -3)" opacity=".9"/>
<path d="${full}" fill="none" stroke="#b07a8c" stroke-width="2.5" stroke-linecap="round" transform="translate(3 3.5)" opacity=".6"/>
</g>
<g id="midway-hero">
<path d="${done}" fill="none" stroke="#ffb43a" stroke-width="26" stroke-linecap="round" stroke-linejoin="round" opacity=".55" filter="url(#midway-blur)"/>
<path d="${done}" fill="none" stroke="#6a2a06" stroke-width="15" stroke-linecap="round" stroke-linejoin="round"/>
<path d="${done}" fill="none" stroke="url(#midway-gold)" stroke-width="12" stroke-linecap="round" stroke-linejoin="round"/>
<path d="${done}" fill="none" stroke="#fffbe0" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" transform="translate(-2 -3)" opacity=".9"/>
<circle cx="36" cy="262" r="15" fill="#2a0714"/><circle cx="36" cy="262" r="12.5" fill="url(#midway-dot)"/><circle cx="32" cy="257.5" r="3.2" fill="#fff" opacity=".9"/>
<circle cx="262" cy="92" r="13" fill="#2a0714"/><circle cx="262" cy="92" r="8" fill="#1a040c" stroke="#fff" stroke-width="3.5"/>
<circle cx="${mx.toFixed(1)}" cy="${my.toFixed(1)}" r="52" fill="url(#midway-halo)"/>
<g fill="none" stroke="#fff3c8"><circle cx="${mx.toFixed(1)}" cy="${my.toFixed(1)}" r="22" stroke-width="1.8" opacity=".85"/><circle cx="${mx.toFixed(1)}" cy="${my.toFixed(1)}" r="33" stroke-width="1.2" opacity=".5"/><circle cx="${mx.toFixed(1)}" cy="${my.toFixed(1)}" r="45" stroke-width=".8" opacity=".3"/></g>
<path d="M${(mx + uy * 19).toFixed(1)},${(my - ux * 19).toFixed(1)} L${(mx - uy * 19).toFixed(1)},${(my + ux * 19).toFixed(1)}" stroke="#3a1004" stroke-width="10" stroke-linecap="round"/>
<path d="M${(mx + uy * 19).toFixed(1)},${(my - ux * 19).toFixed(1)} L${(mx - uy * 19).toFixed(1)},${(my + ux * 19).toFixed(1)}" stroke="#fffbe8" stroke-width="6" stroke-linecap="round"/>
<g transform="translate(222 218)"><circle r="30" fill="#14030c" opacity=".5" transform="translate(3 5)"/><circle r="30" fill="#2a0714" stroke="#ffd25a" stroke-width="2"/><path d="M-22,-12 A26,26 0 0 1 2,-26" fill="none" stroke="#fff" stroke-width="1.5" stroke-linecap="round" opacity=".7"/>
<text x="-8" y="0" font-family="Arial, Helvetica, sans-serif" font-weight="900" font-size="24" fill="#ffe9a8" text-anchor="middle">2</text><text x="9" y="19" font-family="Arial, Helvetica, sans-serif" font-weight="900" font-size="24" fill="#ffe9a8" text-anchor="middle">3</text><path d="M-9,14 L10,-14" stroke="#ffe9a8" stroke-width="3" stroke-linecap="round"/></g>
</g>`;
};
