/** Breach: one pale pawn charging the gap in a wall of dark pawns, light pouring through from the far row. */
export default ({ rnd, repeat }) => {
  const f = (n) => n.toFixed(0);
  const Y = (z) => 96 + 420 / (z + 1.2), X = (c, z) => 150 + (c * 190) / (z + 1.2);
  const sq = (c, z) => `${f(X(c, z))},${f(Y(z))} ${f(X(c + 1, z))},${f(Y(z))} ${f(X(c + 1, z + 1))},${f(Y(z + 1))} ${f(X(c, z + 1))},${f(Y(z + 1))}`;
  const pawn = (x, y, h, k, o = 1) => {
    const p = (dx, dy) => `${(x + dx * h).toFixed(1)},${(y - dy * h).toFixed(1)}`;
    return `<g opacity="${o}"><path d="M${p(-0.36, 0.02)} Q${p(0, -0.09)} ${p(0.36, 0.02)} L${p(0.33, 0.1)} Q${p(0.12, 0.2)} ${p(0.11, 0.56)} L${p(-0.11, 0.56)} Q${p(-0.12, 0.2)} ${p(-0.33, 0.1)}Z" fill="url(#breach-${k})"/><ellipse cx="${x.toFixed(1)}" cy="${(y - 0.57 * h).toFixed(1)}" rx="${(0.2 * h).toFixed(1)}" ry="${(0.05 * h).toFixed(1)}" fill="url(#breach-${k})"/><circle cx="${x.toFixed(1)}" cy="${(y - 0.78 * h).toFixed(1)}" r="${(0.2 * h).toFixed(1)}" fill="url(#breach-${k}h)"/>${k === "a" ? `<path d="M${p(0.17, 0.9)} A${(0.2 * h).toFixed(1)},${(0.2 * h).toFixed(1)} 0 0 1 ${p(0.13, 0.63)} M${p(0.12, 0.5)} Q${p(0.14, 0.2)} ${p(0.34, 0.09)}" fill="none" stroke="#ffd48a" stroke-width="1.3" opacity=".85"/>` : ""}</g>`;
  };
  const back = [[-2, 4.5], [-1, 4.5], [1, 4.5], [2, 4.5], [-2, 3.4], [2, 3.4]];
  return `<defs>
<radialGradient id="breach-sky" cx="50%" cy="38%" r="80%"><stop offset="0" stop-color="#a3214e"/><stop offset=".45" stop-color="#4a0d33"/><stop offset="1" stop-color="#0d0312"/></radialGradient>
<linearGradient id="breach-floor" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f0a25a"/><stop offset=".2" stop-color="#8a3560"/><stop offset="1" stop-color="#2a0f30"/></linearGradient>
<linearGradient id="breach-dark" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5a1c3c"/><stop offset=".25" stop-color="#2a0d28"/><stop offset="1" stop-color="#0c0412"/></linearGradient>
<linearGradient id="breach-y" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff"/><stop offset=".4" stop-color="#f6ead0"/><stop offset="1" stop-color="#a08a6c"/></linearGradient>
<radialGradient id="breach-yh" cx="34%" cy="28%" r="80%"><stop offset="0" stop-color="#fff"/><stop offset=".5" stop-color="#f6ead0"/><stop offset="1" stop-color="#9c8668"/></radialGradient>
<linearGradient id="breach-a" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#3b4468"/><stop offset=".5" stop-color="#1a1e36"/><stop offset="1" stop-color="#0a0b18"/></linearGradient>
<radialGradient id="breach-ah" cx="36%" cy="30%" r="80%"><stop offset="0" stop-color="#5f6c98"/><stop offset=".5" stop-color="#1f2440"/><stop offset="1" stop-color="#090a16"/></radialGradient>
<radialGradient id="breach-halo" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#fff6d6"/><stop offset=".25" stop-color="#ffd27a" stop-opacity=".75"/><stop offset=".6" stop-color="#ff8f5a" stop-opacity=".22"/><stop offset="1" stop-color="#ff8f5a" stop-opacity="0"/></radialGradient>
<linearGradient id="breach-beam" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff1c4" stop-opacity=".85"/><stop offset="1" stop-color="#ffd27a" stop-opacity="0"/></linearGradient>
<filter id="breach-blur" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="8"/></filter>
</defs>
<g id="breach-bg">
<rect width="300" height="400" fill="url(#breach-sky)"/>
<g stroke="#ffc48a" stroke-width="1" opacity=".16">${repeat(18, (i) => { const an = (i / 18) * Math.PI; return `<path d="M150,150 L${f(150 - Math.cos(an) * 400)},${f(150 - Math.sin(an) * 400)}"/>`; })}</g>
${repeat(28, () => `<circle cx="${f(rnd() * 300)}" cy="${f(rnd() * 150)}" r="${(rnd() * 1.2 + 0.3).toFixed(1)}" fill="#ffe0c0" opacity="${(rnd() * 0.5 + 0.1).toFixed(2)}"/>`)}
<circle cx="150" cy="150" r="150" fill="url(#breach-halo)"/>
</g>
<g id="breach-mid">
<polygon points="${f(X(-2.5, 6))},${f(Y(6))} ${f(X(2.5, 6))},${f(Y(6))} ${f(X(2.5, -0.4))},${f(Y(-0.4))} ${f(X(-2.5, -0.4))},${f(Y(-0.4))}" fill="url(#breach-floor)"/>
<g fill="url(#breach-dark)" opacity=".82">${repeat(35, (i) => { const c = (i % 5) - 2.5, z = Math.floor(i / 5) - 1; return (i + Math.floor(i / 5)) % 2 ? `<polygon points="${sq(c, z)}"/>` : ""; })}</g>
<polygon points="${sq(-2.5, 5)} ${f(X(-2.5, 5))},${f(Y(5))} ${f(X(2.5, 5))},${f(Y(5))} ${f(X(2.5, 6))},${f(Y(6))} ${f(X(-2.5, 6))},${f(Y(6))}" fill="#ffe9a8" opacity=".5"/>
<path d="M${f(X(-2.5, 6))},${f(Y(6))} L${f(X(-2.5, -0.4))},${f(Y(-0.4))} M${f(X(2.5, 6))},${f(Y(6))} L${f(X(2.5, -0.4))},${f(Y(-0.4))}" stroke="#ffb98a" stroke-width="1.6" opacity=".6"/>
<polygon points="${f(X(-0.5, 5))},${f(Y(5))} ${f(X(0.5, 5))},${f(Y(5))} ${f(X(0.75, 0.3))},${f(Y(0.3))} ${f(X(-0.75, 0.3))},${f(Y(0.3))}" fill="url(#breach-beam)"/>
${back.map(([c, z]) => { const s = z + 1.2; return `<ellipse cx="${f(X(c, z) + (X(c, z) - 150) * 0.16)}" cy="${f(Y(z) + 6)}" rx="${f(120 / s)}" ry="${f(32 / s)}" fill="#0a0210" opacity=".6"/>` + pawn(X(c, z), Y(z), 290 / s, "a"); }).join("")}
</g>
<g id="breach-hero">
<ellipse cx="150" cy="268" rx="70" ry="20" fill="#0a0210" opacity=".75" filter="url(#breach-blur)"/>
<path d="M112,262 L98,400 H202 L188,262Z" fill="#0a0210" opacity=".45"/>
<g stroke="#fff3d6" stroke-linecap="round" stroke-width="2">${repeat(9, (i) => `<path d="M${f(100 + i * 12.5)},${f(292 + rnd() * 14)} L${f(88 + i * 15.6)},${f(350 + rnd() * 50)}" opacity="${(0.15 + rnd() * 0.4).toFixed(2)}"/>`)}</g>
${pawn(150, 300, 150, "y", 0.14)}${pawn(150, 282, 150, "y", 0.22)}
<circle cx="150" cy="148" r="46" fill="#ffe2a0" opacity=".55" filter="url(#breach-blur)"/>
${pawn(150, 262, 150, "y")}
<path d="M126,156 a30,30 0 0 1 36,-22" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/>
<path d="M131,188 Q130,226 102,246" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round" opacity=".9"/>
<g fill="#fff3d0">${repeat(14, () => `<circle cx="${f(70 + rnd() * 160)}" cy="${f(110 + rnd() * 150)}" r="${(rnd() * 1.6 + 0.6).toFixed(1)}" opacity="${(0.4 + rnd() * 0.5).toFixed(1)}"/>`)}</g>
</g>`;
};
