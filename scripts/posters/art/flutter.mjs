/** Flutter: a crystal moth, wings raised mid-flap, slipping through the gap between two crystal pillars under a moon. */
export default ({ rnd, repeat }) => {
  const wing = `<path d="M4,-6 L22,-64 L70,-58Z" fill="#e9fbff"/><path d="M4,-6 L70,-58 L84,-22Z" fill="#8fe6ff"/><path d="M4,-6 L84,-22 L56,6Z" fill="#4fb4f0"/><path d="M4,2 L56,6 L62,40Z" fill="#b08cff"/><path d="M4,2 L62,40 L24,50Z" fill="#6f4fd8"/><path d="M4,-6 L22,-64 L70,-58 L84,-22 L56,6 L62,40 L24,50 L4,2Z" fill="none" stroke="#fff" stroke-width="1.3" stroke-linejoin="round" opacity=".85"/><path d="M4,-6 L70,-58 M4,-6 L84,-22 M4,2 L62,40" stroke="#fff" stroke-width=".8" opacity=".5"/><circle cx="56" cy="-36" r="6" fill="#fff" opacity=".55"/><circle cx="42" cy="28" r="4" fill="#ffd9f6" opacity=".7"/>`;
  const pillar = (x, y0, y1, w, up) => { const tip = up ? y0 - 34 : y1 + 34, base = up ? y1 : y0, e = up ? y0 : y1; return `<path d="M${x},${base} V${e} L${x + w * 0.45},${tip} L${x + w},${e} V${base}Z" fill="url(#flutter-pil)"/><path d="M${x},${base} V${e} L${x + w * 0.45},${tip} L${x + w * 0.38},${base}Z" fill="#fff" opacity=".2"/><path d="M${x + w * 0.45},${tip} L${x + w},${e} V${base} H${x + w * 0.72}Z" fill="#0a0530" opacity=".4"/><path d="M${x},${base} V${e} L${x + w * 0.45},${tip} L${x + w},${e}" fill="none" stroke="#e6dcff" stroke-width="1.3" opacity=".8"/>`; };
  return `<defs>
<linearGradient id="flutter-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0d0b3a"/><stop offset=".5" stop-color="#3a1f86"/><stop offset=".8" stop-color="#a03a9a"/><stop offset="1" stop-color="#2a0d4a"/></linearGradient>
<radialGradient id="flutter-moon" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#fff7e0"/><stop offset=".28" stop-color="#ffe9b8" stop-opacity=".9"/><stop offset=".32" stop-color="#ffd9a0" stop-opacity=".35"/><stop offset="1" stop-color="#ffb0d0" stop-opacity="0"/></radialGradient>
<linearGradient id="flutter-pil" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#a98cff"/><stop offset=".5" stop-color="#5a3fc8"/><stop offset="1" stop-color="#22105e"/></linearGradient>
<radialGradient id="flutter-halo" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#d8f8ff" stop-opacity=".8"/><stop offset=".4" stop-color="#7fd8ff" stop-opacity=".28"/><stop offset="1" stop-color="#7fd8ff" stop-opacity="0"/></radialGradient>
<linearGradient id="flutter-body" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff"/><stop offset=".5" stop-color="#ffd9f6"/><stop offset="1" stop-color="#b05fd0"/></linearGradient>
<filter id="flutter-blur" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="6"/></filter>
</defs>
<g id="flutter-bg">
<rect width="300" height="400" fill="url(#flutter-sky)"/>
<circle cx="214" cy="170" r="150" fill="url(#flutter-moon)"/>
${repeat(46, () => `<circle cx="${(rnd() * 300).toFixed(0)}" cy="${(rnd() * 300).toFixed(0)}" r="${(rnd() * 1.3 + 0.3).toFixed(1)}" fill="#efeaff" opacity="${(rnd() * 0.6 + 0.1).toFixed(2)}"/>`)}
<path d="M0,330 L40,296 L70,318 L112,284 L150,322 L196,290 L236,320 L270,298 L300,316 V400 H0Z" fill="#1a0a3c" opacity=".8"/>
<path d="M0,356 L50,330 L96,352 L150,334 L210,356 L262,336 L300,350 V400 H0Z" fill="#0c0420"/>
</g>
<g id="flutter-mid">
${pillar(8, -10, 96, 44, false)}${pillar(-6, 282, 410, 50, true)}
${pillar(214, -10, 78, 58, false)}${pillar(210, 268, 410, 64, true)}
<g stroke="#d8f8ff" stroke-linecap="round" fill="none"><path d="M-10,250 Q30,262 54,232" stroke-width="2.4" stroke-dasharray="1 9" opacity=".8"/><path d="M4,206 h34 M-6,226 h26 M10,186 h20" stroke-width="1.6" opacity=".4"/></g>
<circle cx="140" cy="186" r="120" fill="url(#flutter-halo)"/>
</g>
<g id="flutter-hero">
<g transform="translate(140 196) rotate(14)">
<ellipse cx="6" cy="64" rx="64" ry="9" fill="#0a0428" opacity=".0"/>
<g transform="scale(-.82 1) rotate(8)" opacity=".92">${wing}</g>
<g transform="rotate(4)">${wing}</g>
<path d="M0,-70 L0,60" stroke="#8fe6ff" stroke-width="20" opacity=".0"/>
<path d="M-7,-18 Q0,-30 7,-18 L5,34 Q0,46 -5,34Z" fill="url(#flutter-body)" stroke="#fff" stroke-width="1"/>
<circle cx="0" cy="-24" r="7.5" fill="#fff"/>
<path d="M-3,-30 Q-12,-50 -24,-54 M3,-30 Q10,-52 20,-58" fill="none" stroke="#fff" stroke-width="1.6" stroke-linecap="round"/>
<circle cx="-24" cy="-54" r="2.2" fill="#fff"/><circle cx="20" cy="-58" r="2.2" fill="#fff"/>
</g>
<g stroke="#fff" stroke-linecap="round" stroke-width="2" opacity=".85"><path d="M204,112 q10,-8 12,-22 M72,124 q-10,-6 -14,-18 M92,110 q-6,-10 -6,-20"/></g>
${repeat(16, () => { const t = rnd(); return `<circle cx="${(20 + t * 90 + (rnd() - 0.5) * 20).toFixed(0)}" cy="${(262 - t * 30 + (rnd() - 0.5) * 34).toFixed(0)}" r="${(rnd() * 2.2 + 0.7).toFixed(1)}" fill="${rnd() > 0.5 ? "#fff" : "#bff3ff"}" opacity="${(0.25 + t * 0.7).toFixed(2)}"/>`; })}
</g>`;
};
