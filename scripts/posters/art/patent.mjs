/** Patent: a sealed blueprint of the incandescent lamp, lit, above a brass timeline slider locked on its year. */
export default ({ rnd, repeat }) => {
  const sheet = (extra) => `<path d="M-98,-100 H70 L98,-72 V92 H-98Z" ${extra}/>`;
  const kx = 186;
  return `<defs>
<radialGradient id="patent-sky" cx="50%" cy="38%" r="90%"><stop offset="0" stop-color="#4a3a8a"/><stop offset=".45" stop-color="#1c1a48"/><stop offset="1" stop-color="#06060f"/></radialGradient>
<radialGradient id="patent-halo" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#ffe9a0" stop-opacity=".95"/><stop offset=".4" stop-color="#ffc04a" stop-opacity=".4"/><stop offset="1" stop-color="#ffb04a" stop-opacity="0"/></radialGradient>
<radialGradient id="patent-amb" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#5ab4ff" stop-opacity=".55"/><stop offset="1" stop-color="#5ab4ff" stop-opacity="0"/></radialGradient>
<linearGradient id="patent-paper" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#3f9cff"/><stop offset=".5" stop-color="#1c5fd8"/><stop offset="1" stop-color="#0c2a8a"/></linearGradient>
<linearGradient id="patent-brass" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff6c0"/><stop offset=".45" stop-color="#ffc845"/><stop offset="1" stop-color="#c8781a"/></linearGradient>
<radialGradient id="patent-seal" cx="35%" cy="30%" r="80%"><stop offset="0" stop-color="#ff9a8a"/><stop offset=".55" stop-color="#e02c4a"/><stop offset="1" stop-color="#7a0c2c"/></radialGradient>
<clipPath id="patent-clip">${sheet("")}</clipPath>
<filter id="patent-blur" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="7"/></filter>
</defs>
<g id="patent-bg">
<rect width="300" height="400" fill="url(#patent-sky)"/>
<g fill="none" stroke="#b4b8ff" stroke-width=".8" opacity=".16">${repeat(8, (i) => `<circle cx="140" cy="130" r="${60 + i * 28}"/>`)}</g>
<g fill="none" stroke="#c8ccff" stroke-width="1.400" opacity=".16">${repeat(3, (k) => { const [x, y, r] = [[30, 60, 26], [274, 216, 34], [40, 330, 30]][k]; return `<circle cx="${x}" cy="${y}" r="${r}" stroke-dasharray="${(r * 0.52).toFixed(1)} ${(r * 0.26).toFixed(1)}" stroke-width="7"/><circle cx="${x}" cy="${y}" r="${(r * 0.5).toFixed(0)}"/>`; })}</g>
${repeat(26, () => `<circle cx="${(rnd() * 300).toFixed(0)}" cy="${(rnd() * 400).toFixed(0)}" r="${(rnd() * 1.2 + 0.3).toFixed(1)}" fill="#e6e8ff" opacity="${(rnd() * 0.5 + 0.1).toFixed(2)}"/>`)}
</g>
<g id="patent-mid">
<ellipse cx="150" cy="318" rx="118" ry="12" fill="#020208" opacity=".6"/>
<circle cx="150" cy="140" r="150" fill="url(#patent-amb)"/>
<g transform="translate(158 144) rotate(4)">${sheet('fill="#0c1a5a" opacity=".8"')}</g>
<rect x="30" y="264" width="240" height="14" rx="7" fill="#020208" opacity=".55" transform="translate(3 6)"/>
<rect x="30" y="264" width="240" height="14" rx="7" fill="#12102c" stroke="#8a8cd8" stroke-width="1.200"/>
<rect x="33" y="267" width="${kx - 33}" height="8" rx="4" fill="url(#patent-brass)"/>
<g stroke="#c8ccff" stroke-linecap="round">${repeat(13, (i) => `<path d="M${40 + i * 18.4},284 v${i % 3 ? 5 : 9}" stroke-width="${i % 3 ? 1 : 1.8}" opacity="${i % 3 ? 0.4 : 0.75}"/>`)}</g>
</g>
<g id="patent-hero">
<g transform="translate(146 142) rotate(-6)">
${sheet('fill="#020208" opacity=".5" transform="translate(7 12)"')}
${sheet('fill="url(#patent-paper)" stroke="#bfe0ff" stroke-width="1.600"')}
<g clip-path="url(#patent-clip)"><g stroke="#fff" stroke-width=".7" opacity=".2">${repeat(10, (i) => `<path d="M${-98 + i * 20},-100 V92"/>`)}${repeat(10, (i) => `<path d="M-98,${-100 + i * 20} H98"/>`)}</g></g>
<path d="M70,-100 V-72 H98Z" fill="#9ad0ff"/><path d="M70,-100 L98,-72" stroke="#fff" stroke-width="1.400" opacity=".9"/>
<rect x="-90" y="-92" width="180" height="176" fill="none" stroke="#fff" stroke-width="1" opacity=".45"/>
<circle cx="-8" cy="-22" r="62" fill="url(#patent-halo)"/>
<circle cx="-8" cy="-26" r="30" fill="#ffd76a" opacity=".7" filter="url(#patent-blur)"/>
<g fill="none" stroke="#fff" stroke-linecap="round" stroke-linejoin="round">
<path d="M-32,2 A40,40 0 1 1 16,2 C12,12 10,18 10,26 H-26 C-26,18 -28,12 -32,2Z" stroke-width="3" fill="#fff6c0" fill-opacity=".28"/>
<path d="M-26,32 H10 M-26,39 H10 M-24,46 H8 M-16,53 H0" stroke-width="3"/>
<path d="M-16,26 V2 l4,-14 4,12 4,-12 4,12 V26" stroke="#fff3a0" stroke-width="2.400"/>
<g stroke-width="1.100" opacity=".8"><path d="M-48,-76 H32 M-48,-81 v10 M32,-81 v10 M46,-66 V54 M41,-66 h10 M41,54 h10 M-8,-26 L-58,-58 h-18"/><circle cx="-8" cy="-26" r="52" stroke-dasharray="3 5" opacity=".7"/></g>
</g>
<g fill="#fff" opacity=".75"><rect x="38" y="62" width="44" height="4" rx="2"/><rect x="38" y="70" width="30" height="4" rx="2"/><rect x="-84" y="-84" width="34" height="4" rx="2"/></g>
<g transform="translate(-62 58)"><path d="M-9,10 L-16,44 -5,37 2,46 4,12Z M6,12 L16,42 22,30 33,32 18,6Z" fill="#b8143a"/><circle r="24" fill="#020208" opacity=".4" transform="translate(2 4)"/>
<path d="${repeat(16, (i) => { const a = (i * Math.PI) / 8, b = a + Math.PI / 16; return `${i ? "L" : "M"}${(Math.cos(a) * 25).toFixed(1)},${(Math.sin(a) * 25).toFixed(1)} L${(Math.cos(b) * 21).toFixed(1)},${(Math.sin(b) * 21).toFixed(1)}`; })}Z" fill="url(#patent-seal)" stroke="#ffc0c8" stroke-width="1"/>
<circle r="15" fill="none" stroke="#ffd0d8" stroke-width="1.400"/><path d="M-7,0 l5,6 9,-11" fill="none" stroke="#fff" stroke-width="3.600" stroke-linecap="round" stroke-linejoin="round"/></g>
<path d="M-94,-97.500 h120" stroke="#fff" stroke-width="1.600" stroke-linecap="round" opacity=".9"/>
</g>
<circle cx="${kx}" cy="271" r="26" fill="url(#patent-halo)" opacity=".8"/>
<circle cx="${kx}" cy="271" r="15" fill="#020208" opacity=".5" transform="translate(3 5)"/><circle cx="${kx}" cy="271" r="15" fill="url(#patent-brass)" stroke="#fffbe0" stroke-width="1.800"/><circle cx="${kx}" cy="271" r="6" fill="#7a4406" opacity=".7"/><circle cx="${kx - 5}" cy="266" r="2.600" fill="#fff"/>
<g transform="translate(${kx + 30} 232) rotate(4)"><path d="M-38,-16 h76 a7,7 0 0 1 7,7 v18 a7,7 0 0 1 -7,7 h-56 l-12,12 -2,-12 h-6 a7,7 0 0 1 -7,-7 v-18 a7,7 0 0 1 7,-7Z" fill="#020208" opacity=".45" transform="translate(3 5)"/><path d="M-38,-16 h76 a7,7 0 0 1 7,7 v18 a7,7 0 0 1 -7,7 h-56 l-12,12 -2,-12 h-6 a7,7 0 0 1 -7,-7 v-18 a7,7 0 0 1 7,-7Z" fill="url(#patent-brass)" stroke="#fffbe0" stroke-width="1.600"/>
<text y="9" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-weight="900" font-size="25" fill="#4a2606">1879</text></g>
<g stroke="#fff3c9" stroke-linecap="round" stroke-width="2.600"><path d="M178,52 l8,-11 M194,68 l13,-6 M84,58 l-9,-10 M134,40 l-1,-13"/></g>
${repeat(10, () => `<circle cx="${(60 + rnd() * 180).toFixed(0)}" cy="${(40 + rnd() * 150).toFixed(0)}" r="${(rnd() * 1.6 + 0.6).toFixed(1)}" fill="#fff3c0" opacity="${(rnd() * 0.6 + 0.3).toFixed(2)}"/>`)}
</g>`;
};
