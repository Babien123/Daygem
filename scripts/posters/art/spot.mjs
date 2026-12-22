/** Spot: two snapshots of the same little house; the roof changed colour and a ring of light has caught it. */
export default ({ rnd, repeat }) => {
  const pic = (alt) => `<rect x="-83" y="-70" width="166" height="146" rx="9" fill="#1a0505" opacity=".55" filter="url(#spot-blur)" transform="translate(6 12)"/>
<rect x="-83" y="-70" width="166" height="146" rx="9" fill="url(#spot-paper)"/>
<rect x="-74" y="-61" width="148" height="116" fill="url(#spot-air)"/>
${alt ? "" : `<circle cx="42" cy="-34" r="22" fill="#fff3b0" opacity=".35"/><circle cx="42" cy="-34" r="13" fill="url(#spot-sun)"/>`}
<path d="M-74,6 Q-44,-22 -8,-4 T74,-10 V55 H-74 Z" fill="#3f9a5e"/>
<path d="M-74,24 Q-30,6 10,20 T74,14 V55 H-74 Z" fill="url(#spot-grass)"/>
<rect x="31" y="2" width="7" height="26" rx="2" fill="#7a4a2a"/><circle cx="34" cy="-6" r="19" fill="#1f7a45"/><circle cx="29" cy="-11" r="12" fill="#2f9c59"/><circle cx="41" cy="-3" r="3" fill="#ff5a4d"/>${alt ? "" : `<circle cx="26" cy="-1" r="3" fill="#ff5a4d"/>`}
<rect x="-48" y="-6" width="52" height="38" fill="#fff6e6"/><rect x="-22" y="-6" width="26" height="38" fill="#e9d6c0"/>
<path d="M-56,-4 L-22,-34 L12,-4 Z" fill="url(#spot-roof${alt ? "b" : "a"})" stroke="url(#spot-roof${alt ? "b" : "a"})" stroke-width="4" stroke-linejoin="round"/>
<path d="M-50,-7 L-22,-32" stroke="#fff" stroke-width="1.6" stroke-linecap="round" opacity=".6"/>
<rect x="-40" y="10" width="12" height="22" rx="2" fill="#8a5cf0"/><rect x="-16" y="6" width="13" height="12" rx="1.5" fill="#7fd4ff" stroke="#fff6e6" stroke-width="2"/>
<rect x="-74" y="-61" width="148" height="116" fill="none" stroke="#3a1a10" stroke-width="1" opacity=".35"/>
<path d="M-78,-66 h156" stroke="#fff" stroke-width="1.6" stroke-linecap="round" opacity=".9"/>`;
  const ring = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r + 16}" fill="url(#spot-halo)"/><circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="#0a3a22" stroke-width="7" opacity=".45" transform="translate(2 4)"/><circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="url(#spot-ring)" stroke-width="5.5"/><circle cx="${x}" cy="${y}" r="${r + 3.6}" fill="none" stroke="#fff" stroke-width="1" opacity=".7"/>`;
  return `<defs>
<radialGradient id="spot-sky" cx="46%" cy="40%" r="90%"><stop offset="0" stop-color="#d9591f"/><stop offset=".45" stop-color="#7c2414"/><stop offset="1" stop-color="#1c0609"/></radialGradient>
<linearGradient id="spot-paper" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#e6d3c0"/></linearGradient>
<linearGradient id="spot-air" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3b8cf0"/><stop offset="1" stop-color="#b6e6ff"/></linearGradient>
<linearGradient id="spot-grass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7fd66a"/><stop offset="1" stop-color="#3f9d48"/></linearGradient>
<radialGradient id="spot-sun" cx="35%" cy="30%" r="80%"><stop offset="0" stop-color="#fffbe0"/><stop offset="1" stop-color="#ffc62e"/></radialGradient>
<linearGradient id="spot-roofa" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ff7a66"/><stop offset="1" stop-color="#d4262f"/></linearGradient>
<linearGradient id="spot-roofb" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#6fb2ff"/><stop offset="1" stop-color="#2a55d8"/></linearGradient>
<linearGradient id="spot-ring" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#eafff2"/><stop offset=".5" stop-color="#5dffa8"/><stop offset="1" stop-color="#17c476"/></linearGradient>
<radialGradient id="spot-halo" cx="50%" cy="50%" r="50%"><stop offset=".58" stop-color="#5dffa8" stop-opacity="0"/><stop offset=".72" stop-color="#5dffa8" stop-opacity=".5"/><stop offset="1" stop-color="#5dffa8" stop-opacity="0"/></radialGradient>
<radialGradient id="spot-glow" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#ffd58a" stop-opacity=".6"/><stop offset="1" stop-color="#ff9a4d" stop-opacity="0"/></radialGradient>
<filter id="spot-blur" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="8"/></filter>
</defs>
<g id="spot-bg">
<rect width="300" height="400" fill="url(#spot-sky)"/>
<g stroke="#ffd0a8" stroke-linecap="round" opacity=".14">${repeat(16, (i) => `<path d="M${(-20 + rnd() * 260).toFixed(0)},${14 + i * 25} h${(30 + rnd() * 110).toFixed(0)}" stroke-width="${(rnd() * 1.6 + 0.6).toFixed(1)}"/>`)}</g>
${repeat(28, () => `<circle cx="${(rnd() * 300).toFixed(0)}" cy="${(rnd() * 400).toFixed(0)}" r="${(rnd() * 1.3 + 0.3).toFixed(1)}" fill="#ffe9d2" opacity="${(rnd() * 0.5 + 0.1).toFixed(2)}"/>`)}
<circle cx="150" cy="170" r="170" fill="url(#spot-glow)"/>
</g>
<g id="spot-mid">
<ellipse cx="150" cy="324" rx="110" ry="12" fill="#120305" opacity=".3"/>
<g transform="translate(112 106) rotate(-8)">${pic(false)}</g>
</g>
<g id="spot-hero">
<g transform="translate(184 218) rotate(6)">${pic(true)}${ring(-22, -17, 31)}
<g stroke="#eafff2" stroke-linecap="round" stroke-width="2.4">${repeat(5, (i) => { const a = -2.5 + i * 0.42; return `<path d="M${(-22 + Math.cos(a) * 42).toFixed(1)},${(-17 + Math.sin(a) * 42).toFixed(1)} L${(-22 + Math.cos(a) * (50 + (i % 2) * 6)).toFixed(1)},${(-17 + Math.sin(a) * (50 + (i % 2) * 6)).toFixed(1)}" opacity="${i % 2 ? 0.9 : 0.6}"/>`; })}</g></g>
<g transform="translate(112 106) rotate(-8)"><circle cx="-22" cy="-17" r="26" fill="none" stroke="#fff" stroke-width="2" stroke-dasharray="5 6" stroke-linecap="round" opacity=".85"/></g>
</g>`;
};
