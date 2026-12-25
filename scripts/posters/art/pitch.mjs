/** Pitch: a chrome tuning fork ringing, with two glowing notes a hair apart on either side: is the second higher? */
export default ({ rnd, repeat }) => {
  const tine = (x) => `M${x},62 a11,11 0 0 1 22,0 v150 h-22 Z`;
  const fork = `M106,62 a11,11 0 0 1 22,0 v128 a22,22 0 0 0 44,0 v-128 a11,11 0 0 1 22,0 v130 a44,44 0 0 1 -33,42.6 v74 a11,11 0 0 1 -22,0 v-74 a44,44 0 0 1 -33,-42.6 Z`;
  return `<defs>
<radialGradient id="pitch-sky" cx="50%" cy="36%" r="90%"><stop offset="0" stop-color="#1b7fb8"/><stop offset=".45" stop-color="#12306e"/><stop offset="1" stop-color="#070a26"/></radialGradient>
<radialGradient id="pitch-halo" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#7df9ff" stop-opacity=".6"/><stop offset=".55" stop-color="#3fb8ff" stop-opacity=".16"/><stop offset="1" stop-color="#3fb8ff" stop-opacity="0"/></radialGradient>
<linearGradient id="pitch-steel" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#ffffff"/><stop offset=".28" stop-color="#c9f4ff"/><stop offset=".62" stop-color="#5fa7d8"/><stop offset="1" stop-color="#1c3b7a"/></linearGradient>
<radialGradient id="pitch-a" cx="35%" cy="30%" r="75%"><stop offset="0" stop-color="#fff"/><stop offset=".3" stop-color="#ff9be8"/><stop offset="1" stop-color="#c2189a"/></radialGradient>
<radialGradient id="pitch-b" cx="35%" cy="30%" r="75%"><stop offset="0" stop-color="#fff"/><stop offset=".3" stop-color="#ffd9a0"/><stop offset="1" stop-color="#ff5f8f"/></radialGradient>
<radialGradient id="pitch-pg" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#ff6ad5" stop-opacity=".8"/><stop offset="1" stop-color="#ff6ad5" stop-opacity="0"/></radialGradient>
<filter id="pitch-blur" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="8"/></filter>
</defs>
<g id="pitch-bg">
<rect width="300" height="400" fill="url(#pitch-sky)"/>
<g stroke="#9fe6ff" stroke-width="1">${repeat(19, (i) => `<path d="M0,${20 + i * 20} h300" opacity="${i % 4 === 2 ? 0.16 : 0.06}"/>`)}</g>
<g fill="none" stroke="#9fe6ff">${repeat(7, (i) => `<ellipse cx="150" cy="130" rx="${96 + i * 30}" ry="${130 + i * 34}" stroke-width="1" opacity="${(0.2 - i * 0.026).toFixed(3)}"/>`)}</g>
${repeat(30, () => `<circle cx="${(rnd() * 300).toFixed(0)}" cy="${(rnd() * 400).toFixed(0)}" r="${(rnd() * 1.2 + 0.3).toFixed(1)}" fill="#dff8ff" opacity="${(rnd() * 0.45 + 0.08).toFixed(2)}"/>`)}
</g>
<g id="pitch-mid">
<circle cx="150" cy="150" r="150" fill="url(#pitch-halo)"/>
<ellipse cx="154" cy="322" rx="70" ry="11" fill="#02030f" opacity=".6"/>
<g fill="none" stroke="#7df9ff" stroke-linecap="round">${repeat(4, (i) => `<path d="M${92 - i * 15},${78 + i * 6} q-${12 + i * 3},52 0,104" stroke-width="${3 - i * 0.5}" opacity="${(0.7 - i * 0.16).toFixed(2)}"/><path d="M${208 + i * 15},${78 + i * 6} q${12 + i * 3},52 0,104" stroke-width="${3 - i * 0.5}" opacity="${(0.7 - i * 0.16).toFixed(2)}"/>`)}</g>
<path d="M24,236 H112" stroke="#ff9be8" stroke-width="1.4" stroke-dasharray="2 5" opacity=".7"/><path d="M188,222 H276" stroke="#ffd9a0" stroke-width="1.4" stroke-dasharray="2 5" opacity=".8"/>
<path d="M188,236 H276" stroke="#ff9be8" stroke-width="1" stroke-dasharray="2 5" opacity=".35"/>
</g>
<g id="pitch-hero">
<g fill="#bdf3ff">${[-9, 9, -17, 17].map((d, i) => `<path d="${tine(106)}" transform="translate(${-Math.abs(d)} 0) rotate(${-Math.abs(d) / 4} 117 212)" opacity="${i < 2 ? 0.2 : 0.09}"/><path d="${tine(172)}" transform="translate(${Math.abs(d)} 0) rotate(${Math.abs(d) / 4} 183 212)" opacity="${i < 2 ? 0.2 : 0.09}"/>`).join("")}</g>
<path d="${fork}" fill="#02030f" opacity=".45" transform="translate(7 9)"/>
<path d="${fork}" fill="#7df9ff" opacity=".5" filter="url(#pitch-blur)"/>
<path d="${fork}" fill="url(#pitch-steel)"/>
<path d="M111,64 v128 a39,39 0 0 0 28,36 v76" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" opacity=".95"/>
<path d="M177,64 v126" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".8"/>
<path d="M189,62 v130 a39,39 0 0 1 -28,37 v74" fill="none" stroke="#0b1c4e" stroke-width="3" stroke-linecap="round" opacity=".4"/>
<circle cx="150" cy="322" r="15" fill="url(#pitch-steel)"/><circle cx="145" cy="317" r="4" fill="#fff" opacity=".9"/>
<circle cx="58" cy="236" r="46" fill="url(#pitch-pg)" opacity=".8"/><circle cx="62" cy="242" r="24" fill="#02030f" opacity=".4"/>
<circle cx="58" cy="236" r="24" fill="url(#pitch-a)" stroke="#ffd6f5" stroke-width="1.5"/><ellipse cx="50" cy="226" rx="8" ry="5" fill="#fff" opacity=".7" transform="rotate(-35 50 226)"/>
<circle cx="242" cy="222" r="52" fill="url(#pitch-pg)"/><circle cx="246" cy="228" r="24" fill="#02030f" opacity=".4"/>
<circle cx="242" cy="222" r="24" fill="url(#pitch-b)" stroke="#fff3dc" stroke-width="1.5"/><ellipse cx="234" cy="212" rx="8" ry="5" fill="#fff" opacity=".8" transform="rotate(-35 234 212)"/>
<g fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M228,180 l14,-14 l14,14" stroke="#fff" stroke-width="5"/><path d="M231,162 l11,-11 l11,11" stroke="#ffd9a0" stroke-width="3.5" opacity=".6"/><path d="M234,146 l8,-8 l8,8" stroke="#ffd9a0" stroke-width="2.5" opacity=".3"/></g>
${repeat(10, () => `<circle cx="${(100 + rnd() * 100).toFixed(0)}" cy="${(24 + rnd() * 40).toFixed(0)}" r="${(rnd() * 1.7 + 0.6).toFixed(1)}" fill="#fff" opacity="${(rnd() * 0.6 + 0.3).toFixed(2)}"/>`)}
</g>`;
};
