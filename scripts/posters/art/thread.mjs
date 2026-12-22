/** Thread: one glowing thread winding across a floating board, through numbered beads, its tip mid-stitch. */
export default ({ rnd, repeat }) => {
  const A = 32, B = 18.5, OX = 150, OY = 98;
  const P = (u, v, z = 0) => [OX + (u - v) * A, OY + (u + v) * B - z];
  const f = (p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`;
  const quad = (u0, v0, u1, v1, z = 0) => `M${f(P(u0, v0, z))} L${f(P(u1, v0, z))} L${f(P(u1, v1, z))} L${f(P(u0, v1, z))}Z`;
  const order = [0, 1, 2, 3, 7, 6, 5, 4, 8, 12, 13, 9, 10, 14, 15, 11];
  const ctr = (c, z = 0) => P((c % 4) + 0.5, Math.floor(c / 4) + 0.5, z);
  const done = order.slice(0, 14);
  const line = (cells, z) => "M" + cells.map((c) => f(ctr(c, z))).join(" L");
  const visited = new Set(done);
  const head = ctr(14, 7);
  const beads = [[0, "1", true], [12, "2", true], [11, "3", false]];
  return `<defs>
<radialGradient id="thread-sky" cx="50%" cy="42%" r="85%"><stop offset="0" stop-color="#6a3be0"/><stop offset=".45" stop-color="#2b1380"/><stop offset="1" stop-color="#080322"/></radialGradient>
<radialGradient id="thread-halo" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#ffd9f0" stop-opacity=".95"/><stop offset=".3" stop-color="#ff6fc0" stop-opacity=".45"/><stop offset="1" stop-color="#ff6fc0" stop-opacity="0"/></radialGradient>
<linearGradient id="thread-top" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#3f2a9c"/><stop offset="1" stop-color="#1c0f58"/></linearGradient>
<linearGradient id="thread-lit" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#9a6bff"/><stop offset="1" stop-color="#5a2fd0"/></linearGradient>
<linearGradient id="thread-cord" gradientUnits="userSpaceOnUse" x1="150" y1="110" x2="150" y2="260"><stop offset="0" stop-color="#ffe08a"/><stop offset=".5" stop-color="#ff8f6b"/><stop offset="1" stop-color="#ff4fb0"/></linearGradient>
<radialGradient id="thread-bead" cx="34%" cy="28%" r="80%"><stop offset="0" stop-color="#ffffff"/><stop offset=".45" stop-color="#ffe9a8"/><stop offset="1" stop-color="#e0842c"/></radialGradient>
<radialGradient id="thread-wait" cx="34%" cy="28%" r="80%"><stop offset="0" stop-color="#e6dcff"/><stop offset=".5" stop-color="#8f78e6"/><stop offset="1" stop-color="#2f1c86"/></radialGradient>
<filter id="thread-blur" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="10"/></filter>
<path id="thread-p" d="${line(done, 7)}"/>
</defs>
<g id="thread-bg">
<rect width="300" height="400" fill="url(#thread-sky)"/>
<g fill="none" stroke="#c7b0ff" stroke-width="1">${repeat(9, (i) => `<path d="M${f(P(-5, i - 2))} L${f(P(9, i - 2))} M${f(P(i - 2, -5))} L${f(P(i - 2, 9))}" opacity="${(0.05 + (i % 3) * 0.02).toFixed(2)}"/>`)}</g>
${repeat(28, () => `<circle cx="${(rnd() * 300).toFixed(0)}" cy="${(rnd() * 400).toFixed(0)}" r="${(rnd() * 1.3 + 0.3).toFixed(1)}" fill="#efe3ff" opacity="${(rnd() * 0.5 + 0.08).toFixed(2)}"/>`)}
<g stroke="#ff9ad8" stroke-linecap="round" opacity=".2">${repeat(9, (i) => `<path d="M${(rnd() * 260).toFixed(0)},${(20 + rnd() * 70).toFixed(0)} l${(20 + rnd() * 40).toFixed(0)},${(11 + rnd() * 20).toFixed(0)}" stroke-width="${(rnd() * 1.2 + 0.5).toFixed(1)}"/>`)}</g>
</g>
<g id="thread-mid">
<ellipse cx="150" cy="296" rx="128" ry="30" fill="#03010d" opacity=".7" filter="url(#thread-blur)"/>
<ellipse cx="150" cy="186" rx="150" ry="96" fill="#8f5bff" opacity=".28" filter="url(#thread-blur)"/>
<path d="M${f(P(0, 4))} L${f(P(4, 4))} L${f(P(4, 0))} l0,26 L${f(P(4, 4, -26))} L${f(P(0, 4, -26))}Z" fill="#0e0633"/>
<path d="M${f(P(0, 4))} L${f(P(4, 4))} l0,26 L${f(P(0, 4, -26))}Z" fill="#241272"/>
<path d="M${f(P(4, 4))} L${f(P(4, 0))} l0,26 L${f(P(4, 4, -26))}Z" fill="#150a48"/>
<path d="${quad(0, 0, 4, 4)}" fill="#120840"/>
${repeat(16, (c) => { const u = c % 4, v = Math.floor(c / 4), on = visited.has(c); return `<path d="${quad(u + 0.05, v + 0.05, u + 0.95, v + 0.95)}" fill="url(#thread-${on ? "lit" : "top"})" opacity="${on ? 0.95 : 1}" stroke="#d9c8ff" stroke-opacity="${on ? 0.55 : 0.16}" stroke-width="1"/>`; })}
<path d="M${f(P(0, 4))} L${f(P(0, 0))} L${f(P(4, 0))}" fill="none" stroke="#f1e8ff" stroke-width="1.6" opacity=".7"/>
<path d="${line([14, 15, 11], 2)}" fill="none" stroke="#fff" stroke-width="2" stroke-dasharray="1 7" stroke-linecap="round" opacity=".55"/>
</g>
<g id="thread-hero">
<g fill="none" stroke-linecap="round" stroke-linejoin="round"><use href="#thread-p" y="12" stroke="#08021f" stroke-width="13" opacity=".55"/><use href="#thread-p" stroke="#ff7fd0" stroke-width="30" opacity=".13"/><use href="#thread-p" stroke="#ff9ad0" stroke-width="20" opacity=".2"/>
<use href="#thread-p" stroke="#7a1f5e" stroke-width="14.5"/>
<use href="#thread-p" stroke="url(#thread-cord)" stroke-width="12"/>
<use href="#thread-p" y="-2.8" stroke="#fff" stroke-width="2.2" opacity=".75"/>
<use href="#thread-p" y="2" stroke="#8a1466" stroke-width="1.6" opacity=".35" stroke-dasharray="2 5"/></g>
${beads.map(([c, n, on]) => { const p = ctr(c, on ? 11 : 9); const x = p[0].toFixed(1), y = p[1].toFixed(1); return `<ellipse cx="${(p[0] + 3).toFixed(1)}" cy="${(p[1] + 13).toFixed(1)}" rx="15" ry="6" fill="#06021a" opacity=".5"/>${on ? `<circle cx="${x}" cy="${y}" r="27" fill="url(#thread-halo)" opacity=".7"/>` : `<circle cx="${x}" cy="${y}" r="19" fill="none" stroke="#fff" stroke-width="1.2" opacity=".5" stroke-dasharray="3 4"/>`}<circle cx="${x}" cy="${y}" r="15" fill="url(#thread-${on ? "bead" : "wait"})" stroke="${on ? "#fff6d8" : "#d9c8ff"}" stroke-width="1.4"/><text x="${x}" y="${(p[1] + 6.3).toFixed(1)}" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-weight="900" font-size="18" fill="${on ? "#4a1c06" : "#140a45"}">${n}</text><ellipse cx="${(p[0] - 5).toFixed(1)}" cy="${(p[1] - 8).toFixed(1)}" rx="5" ry="2.6" fill="#fff" opacity=".8" transform="rotate(-30 ${(p[0] - 5).toFixed(1)} ${(p[1] - 8).toFixed(1)})"/>`; }).join("")}
<circle cx="${head[0].toFixed(1)}" cy="${head[1].toFixed(1)}" r="40" fill="url(#thread-halo)"/>
<circle cx="${head[0].toFixed(1)}" cy="${head[1].toFixed(1)}" r="8.5" fill="#fff"/>
<g stroke="#fff" stroke-linecap="round" stroke-width="2">${repeat(10, (i) => { const a = (i * 36 + 12) * Math.PI / 180, r0 = 14, r1 = 20 + (i % 3) * 7; return `<path d="M${(head[0] + Math.cos(a) * r0).toFixed(1)},${(head[1] + Math.sin(a) * r0 * 0.7).toFixed(1)} L${(head[0] + Math.cos(a) * r1).toFixed(1)},${(head[1] + Math.sin(a) * r1 * 0.7).toFixed(1)}" opacity="${i % 2 ? 0.9 : 0.5}"/>`; })}</g>
${repeat(14, () => `<circle cx="${(40 + rnd() * 220).toFixed(0)}" cy="${(60 + rnd() * 200).toFixed(0)}" r="${(rnd() * 1.6 + 0.6).toFixed(1)}" fill="#ffe6f6" opacity="${(rnd() * 0.6 + 0.25).toFixed(2)}"/>`)}
</g>`;
};
