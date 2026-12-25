/** Campsite: a tent glowing from inside, pitched right beside its pine on a slab of night meadow. */
export default ({ rnd, repeat }) => {
  const A = 60, B = 34, OX = 150, OY = 150;
  const P = (u, v, z = 0) => `${(OX + (u - v) * A).toFixed(1)},${(OY + (u + v) * B - z).toFixed(1)}`;
  const tier = (y0, y1, w, x = 210) => `<path d="M${x},${y0} L${x + w},${y1} Q${x},${y1 + 12} ${x - w},${y1}Z" fill="url(#campsite-pine)"/><path d="M${x},${y0} L${x + w},${y1} Q${x + w / 2},${y1 + 8} ${x + 3},${y1 + 6}Z" fill="#03241e" opacity=".5"/><path d="M${x},${y0} L${x - w},${y1}" stroke="#d8ffd0" stroke-width="1.6" stroke-linecap="round" opacity=".7"/>`;
  return `<defs>
<radialGradient id="campsite-sky" cx="30%" cy="20%" r="100%"><stop offset="0" stop-color="#2c7a86"/><stop offset=".4" stop-color="#12425e"/><stop offset=".8" stop-color="#081a36"/><stop offset="1" stop-color="#030816"/></radialGradient>
<radialGradient id="campsite-halo" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#ffe9a0" stop-opacity=".9"/><stop offset=".4" stop-color="#ff9a3c" stop-opacity=".35"/><stop offset="1" stop-color="#ff9a3c" stop-opacity="0"/></radialGradient>
<radialGradient id="campsite-moon" cx="38%" cy="34%" r="70%"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#cfe6e0"/></radialGradient>
<linearGradient id="campsite-grass" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#58c67c"/><stop offset=".6" stop-color="#1f7a56"/><stop offset="1" stop-color="#0e4a40"/></linearGradient>
<linearGradient id="campsite-pine" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#6fd98a"/><stop offset=".5" stop-color="#1f8a5c"/><stop offset="1" stop-color="#0a3f3a"/></linearGradient>
<linearGradient id="campsite-front" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffe2a0"/><stop offset=".5" stop-color="#ff9d3c"/><stop offset="1" stop-color="#e0561c"/></linearGradient>
<linearGradient id="campsite-side" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#d9601e"/><stop offset="1" stop-color="#7a2410"/></linearGradient>
<linearGradient id="campsite-door" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffd76a"/><stop offset="1" stop-color="#fffbe0"/></linearGradient>
<filter id="campsite-blur" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="10"/></filter>
</defs>
<g id="campsite-bg">
<rect width="300" height="400" fill="url(#campsite-sky)"/>
${repeat(46, () => `<circle cx="${(rnd() * 300).toFixed(0)}" cy="${(rnd() * 250).toFixed(0)}" r="${(rnd() * 1.2 + 0.3).toFixed(1)}" fill="#f1fff8" opacity="${(rnd() * 0.6 + 0.12).toFixed(2)}"/>`)}
<circle cx="66" cy="70" r="62" fill="#dffff2" opacity=".14"/><circle cx="66" cy="70" r="40" fill="#dffff2" opacity=".16"/>
<circle cx="66" cy="70" r="25" fill="url(#campsite-moon)"/><circle cx="58" cy="64" r="5" fill="#b9d6d0" opacity=".5"/><circle cx="74" cy="78" r="3.4" fill="#b9d6d0" opacity=".5"/>
<path d="M0,238 L34,186 L58,214 L96,160 L128,206 L150,190 L182,222 L222,170 L262,214 L300,180 V400 H0Z" fill="#0a2a40" opacity=".55"/>
<path d="M0,290 ${repeat(16, (i) => `l10,${-22 - (i % 3) * 9} l10,${22 + (i % 3) * 9}`)} V400 H0Z" fill="#051626" opacity=".8"/>
</g>
<g id="campsite-mid">
<ellipse cx="150" cy="318" rx="128" ry="22" fill="#01050c" opacity=".7" filter="url(#campsite-blur)"/>
<path d="M${P(0, 2)} L${P(2, 2)} L${P(2, 0)} l0,24 L${P(2, 2, -24)} L${P(0, 2, -24)}Z" fill="#2a130c"/>
<path d="M${P(0, 2)} L${P(2, 2)} l0,24 L${P(0, 2, -24)}Z" fill="#6a3a1e"/>
<path d="M${P(0, 2)} L${P(2, 2)} L${P(2, 0)} l0,7 L${P(2, 2, -7)} L${P(0, 2, -7)}Z" fill="#0d4a3c"/>
<path d="M${P(0, 0)} L${P(2, 0)} L${P(2, 2)} L${P(0, 2)}Z" fill="url(#campsite-grass)"/>
<path d="M${P(1, 0)} L${P(1, 2)} M${P(0, 1)} L${P(2, 1)}" stroke="#063a30" stroke-width="2" opacity=".55"/>
<path d="M${P(0, 2)} L${P(0, 0)} L${P(2, 0)}" fill="none" stroke="#d6ffd8" stroke-width="1.6" opacity=".75"/>
<ellipse cx="150" cy="250" rx="84" ry="34" fill="url(#campsite-halo)"/>
<g stroke="#bff5c0" stroke-width="1.6" stroke-linecap="round" opacity=".7">${repeat(12, (i) => { const x = 46 + rnd() * 76, y = 196 + rnd() * 34; return `<path d="M${x.toFixed(0)},${y.toFixed(0)} l-2,-6 M${x.toFixed(0)},${y.toFixed(0)} l2,-7"/>`; })}</g>
<ellipse cx="216" cy="222" rx="36" ry="11" fill="#04201c" opacity=".55"/>
<rect x="204" y="196" width="12" height="28" rx="3" fill="#7a4a26"/><rect x="211" y="196" width="5" height="28" fill="#3d200e"/>
${tier(134, 206, 43)}${tier(92, 164, 34)}${tier(52, 120, 25)}
</g>
<g id="campsite-hero">
<circle cx="146" cy="226" r="92" fill="url(#campsite-halo)" opacity=".8"/>
<ellipse cx="160" cy="262" rx="62" ry="13" fill="#03201a" opacity=".5"/>
<path d="M148,160 L182,144 L226,236 L196,262Z" fill="url(#campsite-side)"/>
<path d="M100,262 L148,160 L196,262Z" fill="url(#campsite-front)" stroke="#fff0c4" stroke-width="1.6" stroke-linejoin="round"/>
<path d="M148,160 L182,144" stroke="#fff0c4" stroke-width="2" stroke-linecap="round"/>
<path d="M148,196 L170,262 L126,262Z" fill="url(#campsite-door)"/>
<path d="M148,196 L126,262 L112,262 L140,200Z" fill="#c9501a" opacity=".7"/>
<path d="M148,160 V196" stroke="#8a2f10" stroke-width="1.6"/>
<path d="M102,260 L148,162" stroke="#fff" stroke-width="1.6" opacity=".8"/>
<g stroke="#ffe9c0" stroke-width="1.2" opacity=".8"><path d="M100,262 L82,270 M196,262 L210,274 M226,236 L244,240"/></g>
<path d="M126,262 L170,262 L178,272 L150,285 L116,272Z" fill="#ffe48a" opacity=".35"/>
${repeat(16, () => { const x = 30 + rnd() * 240, y = 80 + rnd() * 200; return `<circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="5" fill="#f4ff9a" opacity=".16"/><circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="1.6" fill="#fbffc9" opacity=".95"/>`; })}
</g>`;
};
