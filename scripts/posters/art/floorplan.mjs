/** Floorplan: a house seen from above; a walking light has left a golden key in one room and is slipping through the door to the next. */
export default ({ rnd, repeat }) => {
  // walls as segments, leaving door gaps
  const walls = "M30,40 H270 V280 H30 Z M140,40 V86 M140,116 V180 M30,180 H66 M96,180 H196 M226,180 H270 M170,180 V216 M170,246 V280 M140,115 H188 M218,115 H270";
  return `<defs>
<radialGradient id="floorplan-sky" cx="40%" cy="34%" r="95%"><stop offset="0" stop-color="#5a3a8c"/><stop offset=".45" stop-color="#2a1a52"/><stop offset="1" stop-color="#0a0618"/></radialGradient>
<radialGradient id="floorplan-lamp" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#fff6c9" stop-opacity=".95"/><stop offset=".3" stop-color="#ffd257" stop-opacity=".55"/><stop offset="1" stop-color="#ffb833" stop-opacity="0"/></radialGradient>
<linearGradient id="floorplan-floor" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#231645"/><stop offset="1" stop-color="#100a26"/></linearGradient>
<linearGradient id="floorplan-wall" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".5" stop-color="#d6c2ff"/><stop offset="1" stop-color="#8f6fe0"/></linearGradient>
<linearGradient id="floorplan-key" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fffbe0"/><stop offset=".4" stop-color="#ffd24a"/><stop offset="1" stop-color="#d97a0c"/></linearGradient>
<radialGradient id="floorplan-orb" cx="38%" cy="32%" r="75%"><stop offset="0" stop-color="#ffffff"/><stop offset=".5" stop-color="#fff0a8"/><stop offset="1" stop-color="#ffb833"/></radialGradient>
<filter id="floorplan-blur" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="8"/></filter>
</defs>
<g id="floorplan-bg">
<rect width="300" height="400" fill="url(#floorplan-sky)"/>
<g stroke="#c9a8ff" opacity=".1">${repeat(16, (i) => `<path d="M${i * 20},0 V400"/>`)}${repeat(21, (i) => `<path d="M0,${i * 20} H300"/>`)}</g>
<g stroke="#c9a8ff" opacity=".18">${repeat(4, (i) => `<path d="M${i * 100},0 V400 M0,${i * 100 + 20} H300"/>`)}</g>
${repeat(22, () => `<circle cx="${(rnd() * 300).toFixed(0)}" cy="${(rnd() * 400).toFixed(0)}" r="${(rnd() * 1.3 + 0.3).toFixed(1)}" fill="#f0e0ff" opacity="${(rnd() * 0.45 + 0.1).toFixed(2)}"/>`)}
</g>
<g id="floorplan-mid" transform="rotate(-4 150 160)">
<rect x="32" y="48" width="248" height="246" rx="8" fill="#04020c" opacity=".65" filter="url(#floorplan-blur)"/>
<rect x="30" y="40" width="240" height="240" fill="url(#floorplan-floor)"/>
<g stroke="#8f6fe0" opacity=".13">${repeat(11, (i) => `<path d="M30,${60 + i * 20} H270"/>`)}</g>
<rect x="30" y="40" width="110" height="140" fill="#ffc94a" opacity=".1"/>
<circle cx="84" cy="212" r="92" fill="url(#floorplan-lamp)" opacity=".75"/>
<g transform="translate(205 78)"><ellipse cx="2" cy="14" rx="19" ry="5" fill="#04020c" opacity=".6"/><path d="M-13,-12 h26 v14 a10,10 0 0 1 -10,10 h-6 a10,10 0 0 1 -10,-10z" fill="#ff7a8a"/><path d="M13,-8 h4 a6,6 0 0 1 0,12 h-5" fill="none" stroke="#ff7a8a" stroke-width="3.5"/><ellipse cx="0" cy="-12" rx="13" ry="3.5" fill="#ffd0d6"/><path d="M-9,-6 v8" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".7"/></g>
<g transform="translate(222 232) rotate(-12)"><rect x="-17" y="-20" width="38" height="46" rx="3" fill="#04020c" opacity=".55"/><rect x="-20" y="-24" width="38" height="46" rx="3" fill="#3fd0c0"/><rect x="-20" y="-24" width="7" height="46" rx="2" fill="#1c8a86"/><path d="M-7,-12 h18 M-7,-4 h12" stroke="#e6fffa" stroke-width="2.5" stroke-linecap="round" opacity=".8"/></g>
<path d="${walls}" fill="none" stroke="#04020c" stroke-width="9" stroke-linecap="square" opacity=".7" transform="translate(4 6)"/>
<path d="${walls}" fill="none" stroke="#5a3fb0" stroke-width="9" stroke-linecap="square" transform="translate(1.5 2.5)"/>
<path d="${walls}" fill="none" stroke="url(#floorplan-wall)" stroke-width="7" stroke-linecap="square"/>
<path d="M30,38 H270 M28,40 V280" stroke="#fff" stroke-width="1.5" opacity=".9"/>
</g>
<g id="floorplan-hero" transform="rotate(-4 150 160)">
<path d="M196,150 Q160,150 148,101 Q120,96 102,128" fill="none" stroke="#ffe9a8" stroke-width="2" stroke-dasharray="2 7" stroke-linecap="round" opacity=".55"/>
<path d="M84,128 Q76,160 81,182 Q84,196 84,208" fill="none" stroke="#ffd257" stroke-width="12" stroke-linecap="round" opacity=".25"/>
<path d="M84,128 Q76,160 81,182 Q84,196 84,208" fill="none" stroke="#fff3c4" stroke-width="3" stroke-dasharray="2 8" stroke-linecap="round"/>
<circle cx="84" cy="98" r="62" fill="url(#floorplan-lamp)" opacity=".55"/>
<g transform="translate(86 100) rotate(-38)">
<g transform="translate(4 7)" fill="none" stroke="#04020c" opacity=".55"><circle cx="-24" cy="0" r="16" stroke-width="11"/><path d="M-6,0 H42 M26,0 v13 M38,0 v10" stroke-width="10" stroke-linecap="round"/></g>
<g fill="none" stroke="url(#floorplan-key)" stroke-linecap="round"><circle cx="-24" cy="0" r="16" stroke-width="11"/><path d="M-6,0 H42 M26,0 v13 M38,0 v10" stroke-width="10"/></g>
<path d="M-36,-9 a16,16 0 0 1 20,-5 M-2,-2.5 H40" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".85"/>
</g>
<g stroke="#fff7d1" stroke-linecap="round" stroke-width="2.2"><path d="M40,62 l-7,-6 M56,52 l-3,-9 M132,70 l8,-6" opacity=".8"/></g>
<circle cx="84" cy="214" r="24" fill="#ffd257" opacity=".5"/>
<circle cx="84" cy="214" r="15" fill="url(#floorplan-orb)"/>
<circle cx="79" cy="209" r="4" fill="#fff"/>
<g stroke="#fff3c9" stroke-linecap="round" stroke-width="2.4">${repeat(10, (i) => { const a = (i * 36 + 10) * Math.PI / 180; return `<path d="M${(84 + Math.cos(a) * 28).toFixed(1)},${(214 + Math.sin(a) * 28).toFixed(1)} L${(84 + Math.cos(a) * (35 + (i % 2) * 7)).toFixed(1)},${(214 + Math.sin(a) * (35 + (i % 2) * 7)).toFixed(1)}" opacity="${i % 2 ? 0.9 : 0.5}"/>`; })}</g>
</g>`;
};
