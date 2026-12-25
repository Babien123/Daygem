/** Factor: the block "84" cracks clean in two and its primes, 2, 2, 3 and 7, burst out as glowing orbs. */
export default ({ rnd, repeat }) => {
  const F = `font-family="Arial, Helvetica, sans-serif" font-weight="900" text-anchor="middle"`;
  const DG = { 2: "M1,4 C1,-1 9,-1 9,4 C9,8 1,12 1,16 H9", 3: "M1,2 C4,-1 9,0 9,4 C9,7 6,8 4,8 C7,8 10,9 10,12 C10,17 3,17 1,14", 7: "M1,0 H9 L4,16" };
  const crack = "6,-90 -9,-46 11,-14 -7,18 9,52 -5,90";
  const half = (side) => `<g transform="translate(${side * 9} ${side * 2}) rotate(${side * 5})"><g clip-path="url(#factor-c${side < 0 ? "l" : "r"})">
<rect x="-70" y="-61" width="140" height="140" rx="24" fill="url(#factor-side)"/>
<rect x="-70" y="-72" width="140" height="140" rx="24" fill="url(#factor-face)"/>
<rect x="-68.5" y="-70.5" width="137" height="137" rx="23" fill="none" stroke="#fff" stroke-width="2" opacity=".8"/>
<path d="M-70,20 V-48 Q-70,-72 -46,-72 H50Z" fill="#fff" opacity=".3"/>
<text y="30" font-size="88" fill="#0a2350" ${F}>84</text></g>
<polyline points="${crack}" fill="none" stroke="#fff" stroke-width="2.4" stroke-linejoin="round" opacity=".95"/></g>`;
  const orbs = [[50, 78, 23, 2], [250, 92, 21, 2], [46, 258, 21, 3], [254, 246, 25, 7]];
  return `<defs>
<radialGradient id="factor-sky" cx="50%" cy="44%" r="86%"><stop offset="0" stop-color="#3b3fd0"/><stop offset=".42" stop-color="#1a1670"/><stop offset="1" stop-color="#05041c"/></radialGradient>
<radialGradient id="factor-flash" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#fff"/><stop offset=".25" stop-color="#fff0a6" stop-opacity=".85"/><stop offset=".6" stop-color="#ffb23d" stop-opacity=".25"/><stop offset="1" stop-color="#ffb23d" stop-opacity="0"/></radialGradient>
<linearGradient id="factor-face" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#d6fbff"/><stop offset=".5" stop-color="#5fd0f5"/><stop offset="1" stop-color="#1f7fd6"/></linearGradient>
<linearGradient id="factor-side" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1558a8"/><stop offset="1" stop-color="#082a5e"/></linearGradient>
<radialGradient id="factor-orb" cx="34%" cy="28%" r="80%"><stop offset="0" stop-color="#fffde0"/><stop offset=".45" stop-color="#ffc838"/><stop offset="1" stop-color="#c2600c"/></radialGradient>
<clipPath id="factor-cl"><polygon points="-120,-120 ${crack} -120,120"/></clipPath>
<clipPath id="factor-cr"><polygon points="120,-120 ${crack} 120,120"/></clipPath>
<filter id="factor-blur" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="10"/></filter>
</defs>
<g id="factor-bg">
<rect width="300" height="400" fill="url(#factor-sky)"/>
<g stroke="#c2c8ff" stroke-width="1" opacity=".1">${repeat(24, (i) => { const a = (i * 15 + 4) * Math.PI / 180; return `<path d="M${(150 + Math.cos(a) * 110).toFixed(0)},${(172 + Math.sin(a) * 110).toFixed(0)} L${(150 + Math.cos(a) * 420).toFixed(0)},${(172 + Math.sin(a) * 420).toFixed(0)}"/>`; })}</g>
<g fill="none" stroke="#d4d8ff" opacity=".1">${repeat(5, (i) => `<circle cx="150" cy="172" r="${90 + i * 40}"/>`)}</g>
${repeat(32, () => `<circle cx="${(rnd() * 300).toFixed(0)}" cy="${(rnd() * 400).toFixed(0)}" r="${(rnd() * 1.3 + 0.3).toFixed(1)}" fill="#e9ebff" opacity="${(rnd() * 0.5 + 0.1).toFixed(2)}"/>`)}
</g>
<g id="factor-mid">
<ellipse cx="150" cy="318" rx="112" ry="15" fill="#02010c" opacity=".6"/>
<circle cx="150" cy="172" r="150" fill="url(#factor-flash)" opacity=".75"/>
${orbs.map(([x, y, r]) => `<path d="M150,172 L${x},${y}" stroke="#ffe9a0" stroke-width="${r * 1.5}" stroke-linecap="round" opacity=".1"/><path d="M150,172 L${x},${y}" stroke="#fff6cf" stroke-width="${(r * 0.5).toFixed(0)}" stroke-linecap="round" opacity=".28"/>`).join("")}
<ellipse cx="156" cy="190" rx="86" ry="80" fill="#03031a" opacity=".5" filter="url(#factor-blur)"/>
</g>
<g id="factor-hero">
<g transform="translate(150 172)">
<polyline points="${crack}" fill="none" stroke="#fff3b0" stroke-width="34" stroke-linejoin="round" opacity=".6" filter="url(#factor-blur)"/>
<polyline points="${crack}" fill="none" stroke="#fff" stroke-width="11" stroke-linejoin="round"/>
${half(-1)}${half(1)}
<g stroke="#fff6cf" stroke-linecap="round">${repeat(8, (i) => { const up = i < 4, a = ((up ? -90 : 90) + (i % 4 - 1.5) * 22) * Math.PI / 180, r0 = 84, r1 = 100 + (i % 2) * 14; return `<path d="M${(Math.cos(a) * r0).toFixed(1)},${(Math.sin(a) * r0).toFixed(1)} L${(Math.cos(a) * r1).toFixed(1)},${(Math.sin(a) * r1).toFixed(1)}" stroke-width="${i % 2 ? 3.2 : 2}" opacity=".9"/>`; })}</g>
${repeat(9, () => { const x = (rnd() * 150 - 75).toFixed(0), y = (rnd() * 190 - 95).toFixed(0), s = (rnd() * 5 + 3).toFixed(1); return `<path d="M${x},${y} l${s},${(-s * 0.6).toFixed(1)} l${(s * 0.3).toFixed(1)},${s}Z" fill="#c9f6ff" opacity=".9"/>`; })}
</g>
${orbs.map(([x, y, r, d]) => `<circle cx="${x}" cy="${y}" r="${r * 2.1}" fill="url(#factor-flash)" opacity=".55"/><circle cx="${x + 2}" cy="${y + 4}" r="${r}" fill="#3a1500" opacity=".5"/><circle cx="${x}" cy="${y}" r="${r}" fill="url(#factor-orb)" stroke="#fff3c2" stroke-width="1.4"/><path d="${DG[d]}" transform="translate(${(x - r * 0.42).toFixed(1)} ${(y - r * 0.66).toFixed(1)}) scale(${(r / 12).toFixed(2)})" fill="none" stroke="#5a2a04" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/><path d="M${(x - r * 0.7).toFixed(1)},${(y - r * 0.25).toFixed(1)} A${r * 0.75},${r * 0.75} 0 0 1 ${(x - r * 0.1).toFixed(1)},${(y - r * 0.74).toFixed(1)}" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".9"/>`).join("")}
</g>`;
};
