/** Swarm: a river of golden lights swooping past in the dark, too many to count. */
export default ({ rnd, repeat }) => {
  // the swarm follows a swooping curve from bottom-left to top-right
  const C = (t) => { const u = 1 - t; return [u * u * u * 8 + 3 * u * u * t * 120 + 3 * u * t * t * 150 + t * t * t * 262, u * u * u * 300 + 3 * u * u * t * 330 + 3 * u * t * t * 70 + t * t * t * 84]; };
  const T = (t) => { const [a, b] = C(t - 0.01), [c, d] = C(t + 0.01); const l = Math.hypot(c - a, d - b); return [(c - a) / l, (d - b) / l]; };
  const g = () => (rnd() + rnd() + rnd() - 1.5) / 1.5;
  const spot = (bias) => { const t = Math.pow(rnd(), bias); const [x, y] = C(t), [tx, ty] = T(t); const w = (8 + 26 * Math.sin(Math.PI * Math.min(1, t * 1.15))) * g(); return [x - ty * w, y + tx * w, tx, ty, t]; };
  return `<defs>
<radialGradient id="swarm-sky" cx="62%" cy="36%" r="95%"><stop offset="0" stop-color="#3b2f9c"/><stop offset=".4" stop-color="#1a1660"/><stop offset="1" stop-color="#05061c"/></radialGradient>
<radialGradient id="swarm-cloud"><stop offset="0" stop-color="#ffc85a" stop-opacity=".5"/><stop offset=".5" stop-color="#ff9a3a" stop-opacity=".16"/><stop offset="1" stop-color="#ff9a3a" stop-opacity="0"/></radialGradient>
<radialGradient id="swarm-g"><stop offset="0" stop-color="#fff6c8" stop-opacity=".95"/><stop offset=".3" stop-color="#ffd25a" stop-opacity=".6"/><stop offset="1" stop-color="#ffb02e" stop-opacity="0"/></radialGradient>
<radialGradient id="swarm-b"><stop offset="0" stop-color="#ffd872" stop-opacity=".3"/><stop offset="1" stop-color="#ffd872" stop-opacity="0"/></radialGradient>
<linearGradient id="swarm-hill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0d0b38"/><stop offset="1" stop-color="#02020c"/></linearGradient>
<filter id="swarm-blur" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="14"/></filter>
<g id="swarm-l"><circle r="10" fill="url(#swarm-g)"/><circle r="2" fill="#fffbe6"/></g>
</defs>
<g id="swarm-bg">
<rect width="300" height="400" fill="url(#swarm-sky)"/>
${repeat(40, () => `<circle cx="${(rnd() * 300).toFixed(0)}" cy="${(rnd() * 300).toFixed(0)}" r="${(rnd() * 0.9 + 0.2).toFixed(1)}" fill="#cfd4ff" opacity="${(rnd() * 0.5 + 0.1).toFixed(2)}"/>`)}
<path d="M0,318 C40,296 84,306 120,322 C170,342 226,300 300,312 V400 H0Z" fill="url(#swarm-hill)"/>
<path d="M0,318 C40,296 84,306 120,322 C170,342 226,300 300,312" fill="none" stroke="#6a62d8" stroke-width="1" opacity=".45"/>
<g fill="#04041a">${repeat(13, (i) => { const x = 6 + i * 24 + rnd() * 10, y = 312 + Math.sin(i * 1.1) * 9, h = 20 + rnd() * 26; return `<path d="M${x.toFixed(0)},${(y + 14).toFixed(0)} l${(h * 0.22).toFixed(0)},${(-h).toFixed(0)} l${(h * 0.22).toFixed(0)},${h.toFixed(0)}z"/>`; })}</g>
</g>
<g id="swarm-mid">
<path d="M8,300 C120,330 150,70 262,84" fill="none" stroke="#ffb648" stroke-width="60" stroke-linecap="round" opacity=".5" filter="url(#swarm-blur)"/>
<circle cx="214" cy="108" r="120" fill="url(#swarm-cloud)"/>
<circle cx="110" cy="250" r="90" fill="url(#swarm-cloud)" opacity=".6"/>
${[[1.6, 0.5, 60], [2.6, 0.75, 50], [3.6, 0.9, 26]].map(([w, o, n]) => `<path d="${repeat(n, () => { const [x, y] = spot(0.8); return `M${(x + g() * 9).toFixed(0)},${(y + g() * 9).toFixed(0)}h0`; })}" stroke="#ffe2a0" stroke-width="${w}" stroke-linecap="round" opacity="${o}"/>`).join("")}
</g>
<g id="swarm-hero">
${(() => { let tr = "", li = ""; for (let i = 0; i < 44; i++) { const [x, y, tx, ty, t] = spot(0.6); const L = 8 + rnd() * 18; tr += `M${x.toFixed(0)},${y.toFixed(0)}l${(-tx * L).toFixed(0)},${(-ty * L).toFixed(0)}`; li += `<use href="#swarm-l" transform="translate(${x.toFixed(0)} ${y.toFixed(0)}) scale(${(0.7 + rnd() * 0.7 + t * 0.5).toFixed(2)})"/>`; } return `<path d="${tr}" stroke="#ffd87a" stroke-width="1.6" stroke-linecap="round" opacity=".4"/>${li}`; })()}
${[[248, 216, 18]].map(([x, y, q]) => `<circle cx="${x}" cy="${y}" r="${q}" fill="#ffc85a" opacity=".16"/><circle cx="${x}" cy="${y}" r="${q}" fill="none" stroke="#ffe2a0" stroke-width="1" opacity=".35"/>`).join("")}
<circle cx="258" cy="86" r="34" fill="url(#swarm-g)"/><circle cx="258" cy="86" r="5" fill="#fff"/>
<path d="M258,62 v48 M234,86 h48" stroke="#fff6d0" stroke-width="1.2" stroke-linecap="round" opacity=".8"/>
</g>`;
};
