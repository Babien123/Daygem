/** Grapple: a comet of light yanked up a jagged shaft on a taut tether to a ringed crystal, pink mist rising below. */
export default ({ rnd, repeat }) => {
  const wall = (side) => { let d = `M${side ? 300 : 0},-10`; for (let i = 0; i <= 14; i++) { const w = 18 + rnd() * 30 + (i % 2) * 14; d += ` L${(side ? 300 - w : w).toFixed(0)},${i * 30}`; } return d + ` L${side ? 300 : 0},410Z`; };
  const wl = wall(0), wr = wall(1);
  const crystal = (x, y, s, c1, c2, c3) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0,-22 L15,0 L0,22 L-15,0Z" fill="${c2}"/><path d="M0,-22 L-15,0 L0,-3Z" fill="${c1}"/><path d="M15,0 L0,-3 L0,22Z" fill="${c3}"/><path d="M0,-22 L15,0 L0,22 L-15,0Z" fill="none" stroke="#fff" stroke-width="1.1" opacity=".75"/></g>`;
  const cx = 190, cy = 96, px = 106, py = 232;
  return `<defs>
<linearGradient id="grapple-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a56a8"/><stop offset=".55" stop-color="#1a2468"/><stop offset=".85" stop-color="#5a1f6e"/><stop offset="1" stop-color="#b03a7a"/></linearGradient>
<linearGradient id="grapple-rock" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#3a3f86"/><stop offset=".5" stop-color="#171a48"/><stop offset="1" stop-color="#070818"/></linearGradient>
<radialGradient id="grapple-halo" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#fff" stop-opacity=".95"/><stop offset=".3" stop-color="#ffd9a0" stop-opacity=".55"/><stop offset="1" stop-color="#ff9a5a" stop-opacity="0"/></radialGradient>
<radialGradient id="grapple-ring" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#d9c8ff" stop-opacity=".8"/><stop offset=".6" stop-color="#8a6bff" stop-opacity=".25"/><stop offset="1" stop-color="#8a6bff" stop-opacity="0"/></radialGradient>
<linearGradient id="grapple-mist" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff7ab8" stop-opacity="0"/><stop offset=".5" stop-color="#ff7ab8" stop-opacity=".45"/><stop offset="1" stop-color="#ffb0d6" stop-opacity=".85"/></linearGradient>
<linearGradient id="grapple-tr" x1="40" y1="400" x2="106" y2="232" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#ff9a5a" stop-opacity="0"/><stop offset="1" stop-color="#fff3d0"/></linearGradient>
<filter id="grapple-blur" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="9"/></filter>
</defs>
<g id="grapple-bg">
<rect width="300" height="400" fill="url(#grapple-sky)"/>
<path d="M110,0 L190,0 L230,300 L70,300Z" fill="#9fc4ff" opacity=".1"/>
<g stroke="#cfe0ff" stroke-linecap="round">${repeat(22, () => `<path d="M${(50 + rnd() * 200).toFixed(0)},${(rnd() * 380).toFixed(0)} v${(rnd() * 50 + 12).toFixed(0)}" stroke-width="${(rnd() * 1.6 + 0.5).toFixed(1)}" opacity="${(rnd() * 0.22 + 0.05).toFixed(2)}"/>`)}</g>
${repeat(24, () => `<circle cx="${(rnd() * 300).toFixed(0)}" cy="${(rnd() * 300).toFixed(0)}" r="${(rnd() * 1.2 + 0.3).toFixed(1)}" fill="#e6eeff" opacity="${(rnd() * 0.5 + 0.1).toFixed(2)}"/>`)}
</g>
<g id="grapple-mid">
<path d="${wl}" fill="url(#grapple-rock)"/><path d="${wr}" fill="url(#grapple-rock)"/>
<path d="${wl}" fill="none" stroke="#8f9bff" stroke-width="1.4" opacity=".55"/><path d="${wr}" fill="none" stroke="#5560c0" stroke-width="1.2" opacity=".5"/>
${crystal(92, 44, 0.8, "#ffe0d0", "#ff8a6b", "#a8381f")}${crystal(232, 196, 0.7, "#d6fff1", "#3fd0b0", "#12705e")}${crystal(126, 142, 0.55, "#fff3c2", "#f3c84a", "#9a6a00")}
<rect y="250" width="300" height="150" fill="url(#grapple-mist)"/>
<ellipse cx="80" cy="372" rx="110" ry="26" fill="#ffc4e0" opacity=".5" filter="url(#grapple-blur)"/><ellipse cx="236" cy="356" rx="90" ry="22" fill="#ff9ccc" opacity=".45" filter="url(#grapple-blur)"/>
<circle cx="${cx}" cy="${cy}" r="70" fill="url(#grapple-ring)"/>
</g>
<g id="grapple-hero">
<g fill="none" stroke-linecap="round"><path d="M40,400 C52,330 78,286 ${px},${py}" stroke="url(#grapple-tr)" stroke-width="26" opacity=".35"/><path d="M40,400 C52,330 78,286 ${px},${py}" stroke="url(#grapple-tr)" stroke-width="12" opacity=".7"/><path d="M40,400 C52,330 78,286 ${px},${py}" stroke="url(#grapple-tr)" stroke-width="3.4"/></g>
<path d="M${px},${py} L${cx},${cy}" stroke="#8a6bff" stroke-width="9" opacity=".35" stroke-linecap="round"/>
<path d="M${px},${py} L${cx},${cy}" stroke="#f2ecff" stroke-width="2.6" stroke-linecap="round"/>
<g stroke="#fff" stroke-width="1.6" stroke-linecap="round" opacity=".8">${repeat(5, (i) => { const t = 0.22 + i * 0.14, x = px + (cx - px) * t, y = py + (cy - py) * t; return `<path d="M${(x - 5).toFixed(1)},${(y - 3).toFixed(1)} l10,6"/>`; })}</g>
<circle cx="${cx}" cy="${cy}" r="36" fill="none" stroke="#12103a" stroke-width="5" opacity=".5" transform="translate(2 4)"/>
<circle cx="${cx}" cy="${cy}" r="36" fill="none" stroke="#efe6ff" stroke-width="3.4" stroke-dasharray="20 7"/>
<circle cx="${cx}" cy="${cy}" r="43" fill="none" stroke="#b9a3ff" stroke-width="1.2" opacity=".7"/>
${crystal(cx, cy, 1.2, "#f4eeff", "#a98cff", "#4a2fb8")}
<circle cx="${cx - 6}" cy="${cy - 12}" r="2.6" fill="#fff"/>
<circle cx="${px}" cy="${py}" r="58" fill="url(#grapple-halo)"/>
<circle cx="${px}" cy="${py}" r="17" fill="#fff6dc"/><circle cx="${px}" cy="${py}" r="17" fill="none" stroke="#fff" stroke-width="2.4"/>
<circle cx="${px - 5}" cy="${py - 6}" r="5" fill="#fff"/>
<g stroke="#fff3d0" stroke-linecap="round" stroke-width="2">${repeat(6, (i) => { const a = 1.9 + i * 0.42; return `<path d="M${(px + Math.cos(a) * 26).toFixed(1)},${(py + Math.sin(a) * 26).toFixed(1)} L${(px + Math.cos(a) * (36 + (i % 2) * 9)).toFixed(1)},${(py + Math.sin(a) * (36 + (i % 2) * 9)).toFixed(1)}" opacity="${i % 2 ? 0.9 : 0.55}"/>`; })}</g>
</g>`;
};
