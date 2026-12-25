/** Landmarks: a sunset postcard of an iron lattice tower, stamped and postmarked, flying across the map. */
export default ({ rnd, repeat }) => {
  const frame = (extra) => `<rect x="-107" y="-76" width="214" height="152" rx="8" ${extra}/>`;
  const tower = `<path d="M-52,64 C-34,40 -26,0 -23,-52 L-17,-52 C-14,0 -6,40 12,64 L0,64 C-6,50 -12,45 -20,45 C-28,45 -34,50 -40,64Z"/><rect x="-42" y="29" width="44" height="5"/><rect x="-32" y="-6" width="24" height="4"/><rect x="-26" y="-36" width="12" height="3"/><rect x="-21" y="-66" width="2" height="16"/>`;
  return `<defs>
<radialGradient id="landmarks-sky" cx="46%" cy="38%" r="90%"><stop offset="0" stop-color="#2aa6d8"/><stop offset=".45" stop-color="#11589a"/><stop offset="1" stop-color="#04122e"/></radialGradient>
<radialGradient id="landmarks-halo" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#ffe6a0" stop-opacity=".8"/><stop offset=".5" stop-color="#ffb060" stop-opacity=".22"/><stop offset="1" stop-color="#ffb060" stop-opacity="0"/></radialGradient>
<linearGradient id="landmarks-paper" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fffdf2"/><stop offset="1" stop-color="#e2cfa0"/></linearGradient>
<linearGradient id="landmarks-dusk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a2a8a"/><stop offset=".45" stop-color="#d8508a"/><stop offset=".8" stop-color="#ffa04a"/><stop offset="1" stop-color="#ffe08a"/></linearGradient>
<linearGradient id="landmarks-sand" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffd27a"/><stop offset="1" stop-color="#e8743a"/></linearGradient>
<radialGradient id="landmarks-sun" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#fffbe0"/><stop offset=".5" stop-color="#ffe08a"/><stop offset="1" stop-color="#ffb04a" stop-opacity="0"/></radialGradient>
<linearGradient id="landmarks-stamp" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#5ae0c8"/><stop offset="1" stop-color="#0c7a8a"/></linearGradient>
<clipPath id="landmarks-clip"><rect x="-98" y="-67" width="196" height="134" rx="4"/></clipPath>
<filter id="landmarks-blur" x="-40%" y="-60%" width="180%" height="220%"><feGaussianBlur stdDeviation="10"/></filter>
</defs>
<g id="landmarks-bg">
<rect width="300" height="400" fill="url(#landmarks-sky)"/>
<g fill="none" stroke="#bfe8ff" stroke-width=".8" opacity=".17">${repeat(7, (i) => `<ellipse cx="150" cy="180" rx="${30 + i * 34}" ry="230"/>`)}${repeat(9, (i) => `<path d="M-10,${20 + i * 44} Q150,${-10 + i * 44} 310,${20 + i * 44}"/>`)}</g>
<path d="M-10,330 C60,180 180,60 310,40" fill="none" stroke="#fff" stroke-width="1.600" stroke-dasharray="2 7" stroke-linecap="round" opacity=".45"/>
${repeat(26, () => `<circle cx="${(rnd() * 300).toFixed(0)}" cy="${(rnd() * 400).toFixed(0)}" r="${(rnd() * 1.2 + 0.3).toFixed(1)}" fill="#e0f4ff" opacity="${(rnd() * 0.5 + 0.1).toFixed(2)}"/>`)}
</g>
<g id="landmarks-mid">
<ellipse cx="152" cy="314" rx="112" ry="13" fill="#020a18" opacity=".6"/>
<circle cx="150" cy="170" r="145" fill="url(#landmarks-halo)"/>
<g transform="translate(164 132) rotate(11) scale(.96)">${frame('fill="#020a18" opacity=".45" transform="translate(5 8)"')}${frame('fill="url(#landmarks-paper)"')}
<rect x="-98" y="-67" width="196" height="134" rx="4" fill="url(#landmarks-sand)"/><circle cx="52" cy="-34" r="16" fill="#fffbe0"/>
<path d="M30,67 L72,-10 L114,67Z" fill="#b8502a"/><path d="M72,-10 L114,67 L84,67Z" fill="#7a2c1c"/><path d="M-20,67 L14,6 L48,67Z" fill="#c8643a"/></g>
${repeat(5, (i) => `<g transform="translate(${132 - i * 13} ${196 + i * 5}) rotate(${-8 - i * 2})" opacity="${(0.15 - i * 0.027).toFixed(3)}">${frame('fill="#fff3d0"')}</g>`)}
</g>
<g id="landmarks-hero">
<g transform="translate(146 190) rotate(-8)">
${frame('fill="#ffb060" opacity=".6" filter="url(#landmarks-blur)"')}
${frame('fill="#020a18" opacity=".5" transform="translate(7 12)"')}
${frame('fill="url(#landmarks-paper)" stroke="#fff" stroke-width="1.600"')}
<g clip-path="url(#landmarks-clip)">
<rect x="-98" y="-67" width="196" height="134" fill="url(#landmarks-dusk)"/>
${repeat(12, () => `<circle cx="${(-95 + rnd() * 190).toFixed(0)}" cy="${(-64 + rnd() * 40).toFixed(0)}" r="${(rnd() * 0.8 + 0.4).toFixed(1)}" fill="#fff" opacity="${(rnd() * 0.6 + 0.3).toFixed(2)}"/>`)}
<circle cx="18" cy="26" r="58" fill="url(#landmarks-sun)"/>
<g fill="#fff" opacity=".4"><rect x="-90" y="-22" width="50" height="5" rx="2.500"/><rect x="-74" y="-14" width="34" height="4" rx="2"/><rect x="38" y="-34" width="52" height="5" rx="2.500"/><rect x="50" y="-26" width="28" height="4" rx="2"/></g>
<path d="M-98,67 V44 h12 v-8 h10 v8 h14 v-14 h8 v14 h60 v-10 h12 v10 h16 v-18 h10 v18 h18 v-8 h14 v8 h22 V67Z" fill="#7a2a6a" opacity=".75"/>
<g fill="#1c0f40">${tower}</g>
<path d="M-50,62 C-34,40 -27,0 -24,-52" fill="none" stroke="#ffc88a" stroke-width="1.600" opacity=".9"/>
<path d="M-36,30 l28,-32 M-4,30 l-28,-32 M-30,-8 l16,-26 M-10,-8 l-16,-26" stroke="#ffb070" stroke-width="1" opacity=".55"/>
<rect x="-98" y="58" width="196" height="9" fill="#1c0f40"/>
<rect x="-98" y="-67" width="196" height="134" fill="#fff" opacity=".07"/>
</g>
<path d="M-98,-73.500 h120" stroke="#fff" stroke-width="1.600" stroke-linecap="round"/>
<g fill="none" stroke="#1c0f40" stroke-width="1.400" opacity=".55"><circle cx="46" cy="-44" r="15"/><circle cx="46" cy="-44" r="10"/><path d="M8,-52 q6,-5 12,0 t12,0 M8,-44 q6,-5 12,0 t12,0 M8,-36 q6,-5 12,0 t12,0"/></g>
<g transform="translate(82 -58) rotate(7)"><rect x="-18" y="-22" width="36" height="44" rx="2" fill="#020a18" opacity=".4" transform="translate(2 4)"/><rect x="-18" y="-22" width="36" height="44" rx="2" fill="#fffdf2" stroke="#fffdf2" stroke-width="4" stroke-dasharray="3.200 2.600"/><rect x="-14" y="-18" width="28" height="36" fill="url(#landmarks-stamp)"/><path d="M0,-11 l3.500,8 8.500,1 -6.500,6 2,8.500 -7.500,-4.500 -7.500,4.500 2,-8.500 -6.500,-6 8.500,-1Z" fill="#fffbe0"/></g>
</g>
<g stroke="#fff6d8" stroke-linecap="round" stroke-width="2.600"><path d="M262,128 l11,-7 M266,146 l14,0 M250,112 l6,-12"/></g>
${repeat(12, () => `<circle cx="${(30 + rnd() * 250).toFixed(0)}" cy="${(60 + rnd() * 220).toFixed(0)}" r="${(rnd() * 1.6 + 0.6).toFixed(1)}" fill="#fff3c0" opacity="${(rnd() * 0.6 + 0.3).toFixed(2)}"/>`)}
</g>`;
};
