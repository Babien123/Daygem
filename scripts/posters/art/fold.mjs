/** Fold: a punched sheet of paper caught mid-unfold, light pouring through the holes. Where will they land? */
export default ({ rnd, repeat }) => {
  const cx = 160, cy = 203, ex = [83, 24], ey = [-38, 56], S = 90, th = (68 * Math.PI) / 180;
  const fv = [Math.cos(th) * ey[0], Math.cos(th) * ey[1] + Math.sin(th) * S];
  const m = (v) => `matrix(${ex[0]} ${ex[1]} ${v[0].toFixed(1)} ${v[1].toFixed(1)} ${cx} ${cy})`;
  const M1 = m(ey), M2 = m(fv);
  const arc = (u, v) => repeat(9, (i) => { const t = ((76 + i * 12.4) * Math.PI) / 180; return `${i ? "L" : "M"}${(cx + u * ex[0] - v * Math.cos(t) * ey[0]).toFixed(1)},${(cy + u * ex[1] - v * (Math.cos(t) * ey[1] + Math.sin(t) * S)).toFixed(1)} `; });
  const holes = [[-0.46, 0.5, 0.17], [0.42, 0.66, 0.12]];
  return `<defs>
<radialGradient id="fold-sky" cx="48%" cy="42%" r="85%"><stop offset="0" stop-color="#b0357f"/><stop offset=".45" stop-color="#541452"/><stop offset="1" stop-color="#14041f"/></radialGradient>
<radialGradient id="fold-halo" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#ffd9a8" stop-opacity=".6"/><stop offset=".5" stop-color="#ff8fb0" stop-opacity=".16"/><stop offset="1" stop-color="#ff8fb0" stop-opacity="0"/></radialGradient>
<linearGradient id="fold-paper" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".5" stop-color="#fff0dc"/><stop offset="1" stop-color="#f6c9b4"/></linearGradient>
<linearGradient id="fold-back" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fffaf0"/><stop offset=".5" stop-color="#f8d6d0"/><stop offset="1" stop-color="#d79ab0"/></linearGradient>
<linearGradient id="fold-beam" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#7df9ff" stop-opacity=".85"/><stop offset="1" stop-color="#7df9ff" stop-opacity="0"/></linearGradient>
<radialGradient id="fold-hole" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#eaffff"/><stop offset=".6" stop-color="#58e6f2"/><stop offset="1" stop-color="#1a8fb0"/></radialGradient>
<filter id="fold-blur" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="9"/></filter>
</defs>
<g id="fold-bg">
<rect width="300" height="400" fill="url(#fold-sky)"/>
<g fill="none" stroke="#ffb7d8" opacity=".14">${repeat(7, (i) => `<ellipse cx="150" cy="262" rx="${60 + i * 38}" ry="${24 + i * 15}" stroke-width="${i < 2 ? 1.4 : 0.9}"/>`)}</g>
<g stroke="#ffc4e0" stroke-linecap="round" opacity=".13">${repeat(12, () => `<path d="M${(rnd() * 300).toFixed(0)},${(rnd() * 150).toFixed(0)} l${(20 + rnd() * 50).toFixed(0)},${(-12 - rnd() * 20).toFixed(0)}" stroke-width="${(rnd() * 1.6 + 0.5).toFixed(1)}"/>`)}</g>
${repeat(26, () => `<circle cx="${(rnd() * 300).toFixed(0)}" cy="${(rnd() * 400).toFixed(0)}" r="${(rnd() * 1.2 + 0.3).toFixed(1)}" fill="#ffe3f0" opacity="${(rnd() * 0.45 + 0.1).toFixed(2)}"/>`)}
</g>
<g id="fold-mid">
<ellipse cx="150" cy="180" rx="150" ry="160" fill="url(#fold-halo)"/>
<g transform="${M1}"><rect x="-1" y="-1" width="2" height="2" fill="#0d0216" opacity=".6" filter="url(#fold-blur)" transform="translate(.1 .14)"/>
<rect x="-1" y="-1" width="2" height="1" fill="#2a0a33" opacity=".5"/>
<rect x="-1" y="-1" width="2" height="1" fill="none" stroke="#ffd0e6" stroke-width="1.4" stroke-dasharray="5 5" vector-effect="non-scaling-stroke" opacity=".8"/></g>
<path d="${arc(1, 1)}" fill="none" stroke="#ffe6c4" stroke-width="2" stroke-dasharray="1 6" stroke-linecap="round" opacity=".8"/>
</g>
<g id="fold-hero">
<g transform="${M1}">
<rect x="-1" y="0" width="2" height="1" fill="#7a3350" transform="translate(.012 .05)"/>
<rect x="-1" y="0" width="2" height="1" fill="url(#fold-paper)"/>
<g opacity=".35">${repeat(7, (i) => `<path d="M${(-0.75 + i * 0.25).toFixed(2)},.05 V.95" stroke="#d9a79a" stroke-width=".8" vector-effect="non-scaling-stroke"/>`)}</g>
<rect x="-1" y="0" width="2" height=".2" fill="#5a1848" opacity=".22"/>
${holes.map((h) => `<circle cx="${h[0]}" cy="${h[1]}" r="${h[2] + 0.07}" fill="#7df9ff" opacity=".35"/><circle cx="${h[0]}" cy="${h[1]}" r="${h[2]}" fill="url(#fold-hole)" stroke="#8a4a66" stroke-width="1.2" vector-effect="non-scaling-stroke"/>`).join("")}
<path d="M-1,0 V1" stroke="#fff" stroke-width="1.6" vector-effect="non-scaling-stroke" opacity=".9"/>
</g>
${holes.map((h) => { const x = cx + h[0] * ex[0] + h[1] * ey[0], y = cy + h[0] * ex[1] + h[1] * ey[1], x2 = cx + h[0] * ex[0] - h[1] * fv[0], y2 = cy + h[0] * ex[1] - h[1] * fv[1], w = h[2] * 80; return `<path d="M${(x - w).toFixed(1)},${y.toFixed(1)} L${(x2 - w).toFixed(1)},${y2.toFixed(1)} L${(x2 + w).toFixed(1)},${y2.toFixed(1)} L${(x + w).toFixed(1)},${y.toFixed(1)}Z" fill="url(#fold-beam)" opacity=".45"/>`; }).join("")}
<g transform="${M2}">
<rect x="-1" y="-1" width="2" height="1" fill="url(#fold-back)"/>
<g opacity=".3">${repeat(7, (i) => `<path d="M${(-0.75 + i * 0.25).toFixed(2)},-.95 V-.05" stroke="#b07a9a" stroke-width=".8" vector-effect="non-scaling-stroke"/>`)}</g>
${holes.map((h) => `<circle cx="${h[0]}" cy="${-h[1]}" r="${h[2] + 0.05}" fill="#7df9ff" opacity=".4"/><circle cx="${h[0]}" cy="${-h[1]}" r="${h[2]}" fill="#3a0d3c" stroke="#fff" stroke-width="1.3" vector-effect="non-scaling-stroke"/><circle cx="${h[0] + 0.03}" cy="${-h[1] + 0.02}" r="${h[2] * 0.7}" fill="#b0357f" opacity=".7"/>`).join("")}
<path d="M-1,0 V-1 H1" fill="none" stroke="#fff" stroke-width="1.8" vector-effect="non-scaling-stroke" opacity=".95"/>
<path d="M-1,0 H1" stroke="#a8607f" stroke-width="2" vector-effect="non-scaling-stroke"/>
</g>
${holes.map((h) => `<path d="${arc(h[0], h[1])}" fill="none" stroke="#eaffff" stroke-width="1.8" stroke-dasharray="2 5" stroke-linecap="round" opacity=".9"/>`).join("")}
<g stroke="#fff" stroke-linecap="round" stroke-width="1.6">${repeat(5, (i) => { const x = cx - fv[0] + ex[0] * (0.9 - i * 0.42), y = cy - fv[1] + ex[1] * (0.9 - i * 0.42) - 7; return `<path d="M${x.toFixed(1)},${y.toFixed(1)} l${3 + (i % 2) * 2},${-10 - (i % 2) * 8}" opacity="${0.75 - (i % 2) * 0.3}"/>`; })}</g>
${repeat(10, () => `<circle cx="${(50 + rnd() * 210).toFixed(0)}" cy="${(50 + rnd() * 230).toFixed(0)}" r="${(rnd() * 1.8 + 0.7).toFixed(1)}" fill="#fff" opacity="${(rnd() * 0.5 + 0.3).toFixed(2)}"/>`)}
</g>`;
};
