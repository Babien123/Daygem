/** Haul: a round little mover shoving a wooden crate across the warehouse floor onto its glowing pad. */
export default ({ rnd, repeat }) => {
  const A = 46, B = 26.5, OX = 150, OY = 108;
  const p = (u, v, z = 0) => [OX + (u - v) * A, OY + (u + v) * B - z];
  const P = (u, v, z = 0) => p(u, v, z).map((n) => n.toFixed(1)).join(",");
  const quad = (u0, v0, u1, v1, z = 0) => `M${P(u0, v0, z)} L${P(u1, v0, z)} L${P(u1, v1, z)} L${P(u0, v1, z)}Z`;
  const cu = 1.3, cv = 1.1, s = 0.84, h = 62;
  const pad = p(2.5, 1.5), mv = p(0.36, 1.52, 21);
  return `<defs>
<radialGradient id="haul-sky" cx="46%" cy="30%" r="95%"><stop offset="0" stop-color="#4a6a9c"/><stop offset=".45" stop-color="#1c2c52"/><stop offset="1" stop-color="#05070f"/></radialGradient>
<linearGradient id="haul-floor" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#7388b8"/><stop offset="1" stop-color="#2c3a6c"/></linearGradient>
<linearGradient id="haul-top" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff0c0"/><stop offset="1" stop-color="#f0b45a"/></linearGradient>
<linearGradient id="haul-left" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f0a84a"/><stop offset="1" stop-color="#b8661e"/></linearGradient>
<linearGradient id="haul-right" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#a85a1c"/><stop offset="1" stop-color="#5a2a0c"/></linearGradient>
<linearGradient id="haul-beam" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#7dffb0" stop-opacity=".6"/><stop offset="1" stop-color="#7dffb0" stop-opacity="0"/></linearGradient>
<radialGradient id="haul-mover" cx="36%" cy="28%" r="80%"><stop offset="0" stop-color="#ffffff"/><stop offset=".35" stop-color="#cdbdff"/><stop offset="1" stop-color="#5a3fd0"/></radialGradient>
<radialGradient id="haul-halo" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#b9ffd4" stop-opacity=".85"/><stop offset=".45" stop-color="#3ddc84" stop-opacity=".3"/><stop offset="1" stop-color="#3ddc84" stop-opacity="0"/></radialGradient>
<filter id="haul-blur" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="10"/></filter>
</defs>
<g id="haul-bg">
<rect width="300" height="400" fill="url(#haul-sky)"/>
<path d="M96,-10 L204,-10 L290,400 L10,400Z" fill="#cfe0ff" opacity=".06"/>
<g stroke="#a9c0ff" stroke-width="1" opacity=".09">${repeat(9, (i) => `<path d="M${P(-5, i - 3)} L${P(9, i - 3)} M${P(i - 3, -5)} L${P(i - 3, 9)}"/>`)}</g>
${repeat(30, () => `<circle cx="${(rnd() * 300).toFixed(0)}" cy="${(rnd() * 400).toFixed(0)}" r="${(rnd() * 1.3 + 0.3).toFixed(1)}" fill="#e3ecff" opacity="${(rnd() * 0.4 + 0.08).toFixed(2)}"/>`)}
</g>
<g id="haul-mid">
<ellipse cx="150" cy="300" rx="130" ry="26" fill="#02030a" opacity=".7" filter="url(#haul-blur)"/>
<path d="M${P(0, 3)} L${P(3, 3)} L${P(3, 0)} l0,20 L${P(3, 3, -20)} L${P(0, 3, -20)}Z" fill="#0a1026"/>
<path d="M${P(0, 3)} L${P(3, 3)} l0,20 L${P(0, 3, -20)}Z" fill="#26325e"/>
<path d="${quad(0, 0, 3, 3)}" fill="#141c3c"/>
${repeat(9, (k) => { const u = k % 3, v = (k / 3) | 0; return `<path d="${quad(u + 0.04, v + 0.04, u + 0.96, v + 0.96)}" fill="url(#haul-floor)" opacity="${(u + v) % 2 ? 0.8 : 1}"/>`; })}
<path d="M${P(0, 3)} L${P(0, 0)} L${P(3, 0)} L${P(3, 0, 46)} L${P(0, 0, 46)} L${P(0, 3, 46)}Z" fill="#1a2448"/>
<path d="M${P(0, 0)} L${P(3, 0)} L${P(3, 0, 46)} L${P(0, 0, 46)}Z" fill="#2c3a6c"/>
<path d="M${P(0, 3, 46)} L${P(0, 0, 46)} L${P(3, 0, 46)}" fill="none" stroke="#ffd24d" stroke-width="5" stroke-dasharray="9 9"/>
<path d="M${P(0, 3, 49)} L${P(0, 0, 49)} L${P(3, 0, 49)}" fill="none" stroke="#fff" stroke-width="1.2" opacity=".6"/>
<path d="M${pad[0] - 30},${pad[1].toFixed(1)} l30,-17 l30,17 V-20 h-60Z" fill="url(#haul-beam)" opacity=".7"/>
<ellipse cx="${pad[0]}" cy="${pad[1].toFixed(1)}" rx="62" ry="36" fill="url(#haul-halo)"/>
<path d="${quad(2.14, 1.14, 2.86, 1.86)}" fill="#3ddc84" opacity=".35"/>
<path d="${quad(2.14, 1.14, 2.86, 1.86)}" fill="none" stroke="#b9ffd4" stroke-width="2.6" stroke-dasharray="7 5" stroke-linejoin="round"/>
<g stroke="#fff" stroke-linecap="round" opacity=".55">${repeat(4, (i) => `<path d="M${P(0.05 + i * 0.12, 1.2 + i * 0.2, 6 + i * 7)} l-${30 - i * 4},-${((30 - i * 4) * 0.57).toFixed(1)}" stroke-width="${i % 2 ? 1.2 : 2.2}"/>`)}</g>
</g>
<g id="haul-hero">
<ellipse cx="${mv[0].toFixed(1)}" cy="${(mv[1] + 21).toFixed(1)}" rx="22" ry="9" fill="#060a1c" opacity=".6"/>
<circle cx="${mv[0].toFixed(1)}" cy="${mv[1].toFixed(1)}" r="23" fill="url(#haul-mover)" stroke="#efe8ff" stroke-width="1.4"/>
<ellipse cx="${(mv[0] + 11).toFixed(1)}" cy="${(mv[1] + 1).toFixed(1)}" rx="4" ry="5.6" fill="#1b1040"/><circle cx="${(mv[0] + 12.2).toFixed(1)}" cy="${(mv[1] - 1).toFixed(1)}" r="1.5" fill="#fff"/>
<path d="${quad(cu - 0.02, cv - 0.02, cu + s + 0.12, cv + s + 0.12)}" fill="#060a1c" opacity=".5"/>
<path d="M${P(cu, cv + s)} L${P(cu + s, cv + s)} L${P(cu + s, cv + s, h)} L${P(cu, cv + s, h)}Z" fill="url(#haul-left)"/>
<path d="M${P(cu + s, cv + s)} L${P(cu + s, cv)} L${P(cu + s, cv, h)} L${P(cu + s, cv + s, h)}Z" fill="url(#haul-right)"/>
<path d="${quad(cu, cv, cu + s, cv + s, h)}" fill="url(#haul-top)"/>
<g fill="none" stroke-linejoin="round"><path d="M${P(cu + 0.1, cv + s, 9)} L${P(cu + s - 0.1, cv + s, 9)} L${P(cu + s - 0.1, cv + s, h - 9)} L${P(cu + 0.1, cv + s, h - 9)}Z M${P(cu + 0.1, cv + s, 9)} L${P(cu + s - 0.1, cv + s, h - 9)} M${P(cu + s - 0.1, cv + s, 9)} L${P(cu + 0.1, cv + s, h - 9)}" stroke="#7a3a0c" stroke-width="4"/>
<path d="M${P(cu + s, cv + s - 0.1, 9)} L${P(cu + s, cv + 0.1, 9)} L${P(cu + s, cv + 0.1, h - 9)} L${P(cu + s, cv + s - 0.1, h - 9)}Z M${P(cu + s, cv + s - 0.1, 9)} L${P(cu + s, cv + 0.1, h - 9)} M${P(cu + s, cv + 0.1, 9)} L${P(cu + s, cv + s - 0.1, h - 9)}" stroke="#3d1a06" stroke-width="4"/>
<path d="${quad(cu + 0.1, cv + 0.1, cu + s - 0.1, cv + s - 0.1, h)}" stroke="#c98a3a" stroke-width="3"/>
<path d="M${P(cu, cv + s, h)} L${P(cu, cv, h)} L${P(cu + s, cv, h)}" stroke="#fff" stroke-width="1.8" opacity=".9"/><path d="M${P(cu, cv + s, h)} L${P(cu + s, cv + s, h)} L${P(cu + s, cv, h)} M${P(cu + s, cv + s, h)} L${P(cu + s, cv + s)}" stroke="#fff3cf" stroke-width="1.4" opacity=".7"/></g>
<g fill="#dfe8ff">${repeat(7, (i) => { const q = p(cu - 0.1 + rnd() * 0.3, cv + s + rnd() * 0.3, rnd() * 10); return `<circle cx="${(q[0] - 14 - i * 5).toFixed(1)}" cy="${(q[1] - 4).toFixed(1)}" r="${(2 + rnd() * 5).toFixed(1)}" opacity="${(0.15 + rnd() * 0.3).toFixed(2)}"/>`; })}</g>
${repeat(12, () => `<circle cx="${(170 + rnd() * 80).toFixed(0)}" cy="${(40 + rnd() * 170).toFixed(0)}" r="${(rnd() * 1.6 + 0.6).toFixed(1)}" fill="#d9ffe6" opacity="${(rnd() * 0.6 + 0.35).toFixed(2)}"/>`)}
</g>`;
};
