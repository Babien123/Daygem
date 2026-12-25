/** Clapback: a big rubber pad struck dead on, shockwaves ringing out, the rhythm to copy lit above it. */
export default ({ rnd, repeat }) => {
  const hits = [0, 2, 3, 6];
  const sq = (s, rr) => `<rect x="${-s}" y="${-s}" width="${s * 2}" height="${s * 2}" rx="${rr}"`;
  return `<defs>
<radialGradient id="clapback-sky" cx="50%" cy="50%" r="85%"><stop offset="0" stop-color="#e02a7e"/><stop offset=".45" stop-color="#7a0f52"/><stop offset="1" stop-color="#1c0420"/></radialGradient>
<radialGradient id="clapback-halo" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#aefcff" stop-opacity=".8"/><stop offset=".5" stop-color="#4fe3f0" stop-opacity=".22"/><stop offset="1" stop-color="#4fe3f0" stop-opacity="0"/></radialGradient>
<radialGradient id="clapback-pad" cx="50%" cy="50%" r="72%"><stop offset="0" stop-color="#ffffff"/><stop offset=".3" stop-color="#9ffcff"/><stop offset=".75" stop-color="#27b9d6"/><stop offset="1" stop-color="#0f6f98"/></radialGradient>
<linearGradient id="clapback-case" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#5b2a78"/><stop offset=".5" stop-color="#2b0f48"/><stop offset="1" stop-color="#12041f"/></linearGradient>
<linearGradient id="clapback-on" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#7df9ff"/></linearGradient>
<filter id="clapback-blur" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="10"/></filter>
</defs>
<g id="clapback-bg">
<rect width="300" height="400" fill="url(#clapback-sky)"/>
<g stroke="#ffc0e2" stroke-linecap="round">${repeat(36, (i) => { const a = (i / 36) * Math.PI * 2 + 0.05, r0 = 150 + rnd() * 30, r1 = r0 + 30 + rnd() * 90; return `<path d="M${(150 + Math.cos(a) * r0).toFixed(0)},${(196 + Math.sin(a) * r0).toFixed(0)} L${(150 + Math.cos(a) * r1).toFixed(0)},${(196 + Math.sin(a) * r1).toFixed(0)}" stroke-width="${(rnd() * 2 + 0.6).toFixed(1)}" opacity="${(rnd() * 0.2 + 0.08).toFixed(2)}"/>`; })}</g>
${repeat(26, () => `<circle cx="${(rnd() * 300).toFixed(0)}" cy="${(rnd() * 400).toFixed(0)}" r="${(rnd() * 1.3 + 0.3).toFixed(1)}" fill="#ffe1f1" opacity="${(rnd() * 0.45 + 0.1).toFixed(2)}"/>`)}
</g>
<g id="clapback-mid">
<circle cx="150" cy="196" r="150" fill="url(#clapback-halo)"/>
<g transform="translate(150 200) rotate(-8)" fill="none" stroke="#bafdff">${repeat(4, (i) => `${sq(96 + i * 17, 30 + i * 7)} stroke-width="${(3 - i * 0.6).toFixed(1)}" opacity="${(0.6 - i * 0.14).toFixed(2)}"/>`)}</g>
</g>
<g id="clapback-hero">
<g transform="translate(150 200) rotate(-8)">
${sq(84, 26)} fill="#12020f" opacity=".5" transform="translate(7 12)"/>
${sq(84, 26)} fill="url(#clapback-case)" stroke="#8a4aa8" stroke-width="1.5"/>
<path d="M-60,-83 h120" stroke="#f0c8ff" stroke-width="1.6" stroke-linecap="round" opacity=".8"/>
${sq(70, 18)} fill="#7df9ff" opacity=".8" filter="url(#clapback-blur)"/>
${sq(68, 17)} fill="#0b5674" transform="translate(0 5)"/>
${sq(68, 17)} fill="url(#clapback-pad)" stroke="#eaffff" stroke-width="2"/>
<g fill="none" stroke="#fff">${repeat(3, (i) => `<circle r="${16 + i * 16}" stroke-width="${3 - i * 0.8}" opacity="${0.9 - i * 0.25}"/>`)}</g>
<circle r="9" fill="#fff"/>
<path d="M-56,-40 a14,14 0 0 1 14,-18 h60" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" opacity=".85"/>
<g stroke="#ffffff" stroke-linecap="round">${repeat(12, (i) => { const a = (i / 12) * Math.PI * 2 + 0.26, r0 = 104, r1 = 118 + (i % 3) * 9; return `<path d="M${(Math.cos(a) * r0).toFixed(1)},${(Math.sin(a) * r0).toFixed(1)} L${(Math.cos(a) * r1).toFixed(1)},${(Math.sin(a) * r1).toFixed(1)}" stroke-width="${i % 3 ? 2.2 : 3.4}" opacity="${i % 3 ? 0.6 : 0.95}"/>`; })}</g>
</g>
<g transform="translate(150 62) rotate(-8)">
<rect x="-118" y="-19" width="236" height="38" rx="13" fill="#1c0420" opacity=".75" stroke="#ff8fc8" stroke-opacity=".5" stroke-width="1.2"/>
${repeat(8, (i) => { const on = hits.includes(i), x = -108 + i * 27.4; return `${on ? `<rect x="${(x - 4).toFixed(1)}" y="-15" width="32" height="30" rx="9" fill="#7df9ff" opacity=".3"/>` : ""}<rect x="${x.toFixed(1)}" y="-11" width="24" height="22" rx="6" fill="${on ? "url(#clapback-on)" : "#4a1446"}" ${on ? "" : 'stroke="#8a2f7a" stroke-width="1"'}/>`; })}
<rect x="-30.5" y="-26" width="3" height="52" rx="1.5" fill="#fff"/>
</g>
${repeat(12, () => `<circle cx="${(30 + rnd() * 240).toFixed(0)}" cy="${(90 + rnd() * 210).toFixed(0)}" r="${(rnd() * 2 + 0.8).toFixed(1)}" fill="#eaffff" opacity="${(rnd() * 0.6 + 0.3).toFixed(2)}"/>`)}
</g>`;
};
