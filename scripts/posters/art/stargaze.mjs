/** Stargaze: a deep night sky where one small constellation has just been found and joins up in gold. */
export default ({ rnd, repeat }) => {
  const S = [[70, 222], [112, 150], [176, 172], [226, 96], [196, 244], [134, 262]];
  const lines = [[0, 1], [1, 2], [2, 3], [2, 4], [4, 5], [5, 0]];
  const flare = (x, y, r, o = 1) => `<path d="M${x},${y - r} Q${x},${y} ${x + r},${y} Q${x},${y} ${x},${y + r} Q${x},${y} ${x - r},${y} Q${x},${y} ${x},${y - r} Z" fill="#fff" opacity="${o}"/>`;
  return `<defs>
<radialGradient id="stargaze-sky" cx="46%" cy="44%" r="90%"><stop offset="0" stop-color="#1a4fa8"/><stop offset=".45" stop-color="#0c2466"/><stop offset="1" stop-color="#030820"/></radialGradient>
<radialGradient id="stargaze-neb" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#7a5cff" stop-opacity=".5"/><stop offset=".6" stop-color="#2f8fe0" stop-opacity=".15"/><stop offset="1" stop-color="#2f8fe0" stop-opacity="0"/></radialGradient>
<radialGradient id="stargaze-neb2" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#2fe0c8" stop-opacity=".35"/><stop offset="1" stop-color="#2fe0c8" stop-opacity="0"/></radialGradient>
<radialGradient id="stargaze-halo" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#fff6c8"/><stop offset=".18" stop-color="#ffd86b" stop-opacity=".8"/><stop offset=".5" stop-color="#ffb52e" stop-opacity=".22"/><stop offset="1" stop-color="#ffb52e" stop-opacity="0"/></radialGradient>
<linearGradient id="stargaze-hill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0a1c4a"/><stop offset="1" stop-color="#02061a"/></linearGradient>
<filter id="stargaze-blur" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="5"/></filter>
</defs>
<g id="stargaze-bg">
<rect width="300" height="400" fill="url(#stargaze-sky)"/>
<ellipse cx="110" cy="130" rx="190" ry="80" fill="url(#stargaze-neb)" transform="rotate(-32 110 130)"/>
<ellipse cx="220" cy="230" rx="150" ry="60" fill="url(#stargaze-neb2)" transform="rotate(-32 220 230)"/>
${repeat(90, (i) => { const big = i % 9 === 0; return `<circle cx="${(rnd() * 300).toFixed(0)}" cy="${(rnd() * 330).toFixed(0)}" r="${(rnd() * (big ? 1.4 : 0.9) + (big ? 1.2 : 0.3)).toFixed(1)}" fill="${i % 5 === 0 ? "#bfe0ff" : "#fff"}" opacity="${(rnd() * 0.6 + (big ? 0.4 : 0.15)).toFixed(2)}"/>`; })}
${flare(38, 60, 7, 0.8)}${flare(262, 196, 6, 0.7)}${flare(250, 40, 5, 0.6)}${flare(30, 290, 5, 0.6)}
<g fill="none" stroke="#bfd4ff" opacity=".1">${repeat(5, (i) => `<circle cx="150" cy="430" r="${160 + i * 60}" stroke-width="1"/>`)}</g>
</g>
<g id="stargaze-mid">
<path d="M0,330 Q50,296 104,318 T210,306 T300,322 V400 H0 Z" fill="url(#stargaze-hill)"/>
<path d="M0,330 Q50,296 104,318 T210,306 T300,322" fill="none" stroke="#5f8cff" stroke-width="1.2" opacity=".5"/>
<path d="M${lines.map(([a, b]) => `${S[a][0]},${S[a][1]} L${S[b][0]},${S[b][1]}`).join(" M")}" fill="none" stroke="#ffcf52" stroke-width="12" stroke-linecap="round" opacity=".35" filter="url(#stargaze-blur)"/>
</g>
<g id="stargaze-hero">
<path d="M${lines.map(([a, b]) => `${S[a][0]},${S[a][1]} L${S[b][0]},${S[b][1]}`).join(" M")}" fill="none" stroke="#ffe08a" stroke-width="3.2" stroke-linecap="round"/>
<path d="M${lines.map(([a, b]) => `${S[a][0]},${S[a][1]} L${S[b][0]},${S[b][1]}`).join(" M")}" fill="none" stroke="#fff" stroke-width="1" stroke-linecap="round" opacity=".9"/>
${S.map(([x, y], i) => { const r = i === 2 ? 15 : i === 3 || i === 0 ? 11 : 9; return `<circle cx="${x}" cy="${y}" r="${r * 3.2}" fill="url(#stargaze-halo)"/>${flare(x, y, r * 2.1)}<circle cx="${x}" cy="${y}" r="${(r * 0.55).toFixed(1)}" fill="#fff"/><circle cx="${x}" cy="${y}" r="${r * 1.25}" fill="none" stroke="#ffe08a" stroke-width="1.2" opacity=".8"/>`; }).join("")}
<g stroke-linecap="round"><path d="M292,10 L236,44" stroke="#bfe0ff" stroke-width="5" opacity=".18"/><path d="M276,20 L236,44" stroke="#fff" stroke-width="2" opacity=".85"/></g>
</g>`;
};
