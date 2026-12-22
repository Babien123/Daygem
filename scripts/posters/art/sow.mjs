/** Sow: the store end of a mahogany board; a scooped handful of gem seeds arcs over the pits, the last one falling into the glowing store. */
export default ({ rnd, repeat }) => {
  const cx = 88, cy = 126, a = 44, b = 25;
  const f = (n) => n.toFixed(0);
  const Q = (x, y, z = 0) => [cx + (x - y) * a, cy + (x + y) * b - z];
  const P = (x, y, z = 0) => { const q = Q(x, y, z); return `${f(q[0])},${f(q[1])}`; };
  const G = ["#8b7cf6", "#3fd0a8", "#ff7fb0", "#ffc94a", "#4aa8ff", "#fff3e0"];
  const gem = (x, y, r, c, big) => `<circle cx="${f(x)}" cy="${f(y)}" r="${r.toFixed(1)}" fill="${c}"/><circle cx="${f(x)}" cy="${f(y)}" r="${r.toFixed(1)}" fill="url(#sow-gem)"/>${big ? `<circle cx="${(x - r * 0.35).toFixed(1)}" cy="${(y - r * 0.4).toFixed(1)}" r="${(r * 0.26).toFixed(1)}" fill="#fff"/>` : ""}`;
  const pit = (x, y, n, lit) => { const [X, Y] = Q(x, y); return `<ellipse cx="${f(X)}" cy="${f(Y)}" rx="25" ry="14.5" fill="url(#sow-pit)" stroke="url(#sow-rim)" stroke-width="2"/>${lit ? `<ellipse cx="${f(X)}" cy="${f(Y)}" rx="25" ry="14.5" fill="#ffd98a" opacity=".3"/>` : ""}` + repeat(n, (i) => { const an = i * 2.4 + x; const r = i ? 9.5 : 0; return gem(X + Math.cos(an) * r * 1.3, Y + 2 + Math.sin(an) * r * 0.7, 6, G[(i + x * 2 + y * 3) % 6]); }); };
  const [sx, sy] = Q(3.35, 0.5);
  const arcPt = (t) => { const p0 = Q(1, 1), p2 = [sx, sy], p1 = [150, -30]; const u = 1 - t; return [u * u * p0[0] + 2 * u * t * p1[0] + t * t * p2[0], u * u * p0[1] + 2 * u * t * p1[1] + t * t * p2[1]]; };
  const [a0x, a0y] = Q(1, 1);
  const arc = `M${f(a0x)},${f(a0y)} Q150,-30 ${f(sx)},${f(sy)}`;
  return `<defs>
<radialGradient id="sow-sky" cx="60%" cy="40%" r="90%"><stop offset="0" stop-color="#3c2a8a"/><stop offset=".45" stop-color="#1a1050"/><stop offset="1" stop-color="#05030f"/></radialGradient>
<linearGradient id="sow-wood" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e07a50"/><stop offset=".5" stop-color="#a03c28"/><stop offset="1" stop-color="#5a1a18"/></linearGradient>
<linearGradient id="sow-wl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6c2418"/><stop offset="1" stop-color="#250a0a"/></linearGradient>
<linearGradient id="sow-wr" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#40120e"/><stop offset="1" stop-color="#140406"/></linearGradient>
<radialGradient id="sow-pit" cx="42%" cy="30%" r="75%"><stop offset="0" stop-color="#1a0606"/><stop offset=".7" stop-color="#3a100c"/><stop offset="1" stop-color="#6a241a"/></radialGradient>
<linearGradient id="sow-rim" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#1a0404"/><stop offset=".55" stop-color="#8a3020"/><stop offset="1" stop-color="#ffc0a0"/></linearGradient>
<radialGradient id="sow-gem" cx="34%" cy="28%" r="75%"><stop offset="0" stop-color="#fff" stop-opacity=".95"/><stop offset=".45" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#1a0630" stop-opacity=".55"/></radialGradient>
<radialGradient id="sow-halo" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#fff3c0" stop-opacity=".9"/><stop offset=".45" stop-color="#ffc04a" stop-opacity=".32"/><stop offset="1" stop-color="#ffc04a" stop-opacity="0"/></radialGradient>
<filter id="sow-blur" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="9"/></filter>
</defs>
<g id="sow-bg">
<rect width="300" height="400" fill="url(#sow-sky)"/>
<g fill="none" stroke="#c8b8ff" stroke-width="1">${repeat(6, (i) => `<circle cx="${f(sx)}" cy="${f(sy)}" r="${50 + i * 44}" opacity="${(0.18 - i * 0.026).toFixed(2)}"/>`)}</g>
${repeat(32, () => `<circle cx="${f(rnd() * 300)}" cy="${f(rnd() * 400)}" r="${(rnd() * 1.3 + 0.3).toFixed(1)}" fill="#efe6ff" opacity="${(rnd() * 0.5 + 0.1).toFixed(2)}"/>`)}
</g>
<g id="sow-mid">
<ellipse cx="140" cy="312" rx="170" ry="36" fill="#020108" opacity=".75" filter="url(#sow-blur)"/>
<polygon points="${P(-2, 1.62)} ${P(4.15, 1.62)} ${P(4.15, 1.62, -30)} ${P(-2, 1.62, -30)}" fill="url(#sow-wl)"/>
<polygon points="${P(4.15, 1.62)} ${P(4.15, -0.62)} ${P(4.15, -0.62, -30)} ${P(4.15, 1.62, -30)}" fill="url(#sow-wr)"/>
<polygon points="${P(-2, -0.62)} ${P(4.15, -0.62)} ${P(4.15, 1.62)} ${P(-2, 1.62)}" fill="url(#sow-wood)"/>
<g stroke="#4a140c" stroke-linecap="round" opacity=".3">${repeat(12, (i) => { const t = -0.55 + i * 0.19; return `<path d="M${P(-2 + rnd() * 2, t)} L${P(4.1 - rnd() * 1.5, t + (rnd() - 0.5) * 0.08)}" stroke-width="${(0.8 + rnd() * 1.4).toFixed(1)}"/>`; })}</g>
<path d="M${P(-2, -0.62)} L${P(4.15, -0.62)}" stroke="#ffd0b0" stroke-width="1.6" opacity=".8"/>
<path d="M${P(-2, 1.62, -2)} L${P(4.15, 1.62, -2)} L${P(4.15, -0.62, -2)}" fill="none" stroke="#ffb090" stroke-width="1.2" opacity=".5"/>
<circle cx="${f(sx)}" cy="${f(sy)}" r="92" fill="url(#sow-halo)"/>
</g>
<g id="sow-hero">
${pit(0, 0, 3)}${pit(1, 0, 4)}${pit(2, 0, 2)}${pit(0, 1, 4)}${pit(1, 1, 0, 1)}${pit(2, 1, 4)}
<path d="M${P(3.35, 0.08)} L${P(3.35, 0.92)}" stroke="url(#sow-rim)" stroke-width="35" stroke-linecap="round"/>
<path d="M${P(3.35, 0.08)} L${P(3.35, 0.92)}" stroke="#2a0a08" stroke-width="31" stroke-linecap="round"/>
<path d="M${P(3.35, 0.08)} L${P(3.35, 0.92)}" stroke="#ffc04a" stroke-width="31" stroke-linecap="round" opacity=".3"/>
${repeat(11, (i) => { const [X, Y] = Q(3.35 + (rnd() - 0.5) * 0.2, 0.1 + (i / 10) * 0.8); return gem(X, Y + (i % 2 ? 3 : -3), 5.6, G[i % 6]); })}
<path d="${arc}" fill="none" stroke="#ffd98a" stroke-width="14" stroke-linecap="round" opacity=".12"/>
<path d="${arc}" fill="none" stroke="#fff3c9" stroke-width="2" stroke-dasharray="2 7" stroke-linecap="round" opacity=".9"/>
${[0.2, 0.36, 0.52, 0.68, 0.84].map((t, i) => { const [X, Y] = arcPt(t), [X2, Y2] = arcPt(t - 0.06), r = 8 + i * 1.6; return `<path d="M${f(X2)},${f(Y2)} L${f(X)},${f(Y)}" stroke="${G[(i + 1) % 6]}" stroke-width="${(r * 1.5).toFixed(0)}" stroke-linecap="round" opacity=".3"/>` + gem(X, Y, r, G[(i + 1) % 6], 1); }).join("")}
<g fill="#fff3c9">${repeat(16, () => `<circle cx="${f(sx - 60 + rnd() * 110)}" cy="${f(sy - 110 + rnd() * 130)}" r="${(rnd() * 1.6 + 0.5).toFixed(1)}" opacity="${(0.4 + rnd() * 0.5).toFixed(1)}"/>`)}</g>
</g>`;
};
