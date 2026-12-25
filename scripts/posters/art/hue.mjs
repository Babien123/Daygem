/** Hue: one remembered colour, burning bright, and the three sliders that must mix it back. */
export default ({ rnd, repeat }) => {
  const cx = 150, cy = 140;
  const pt = (deg, rad) => `${(cx + Math.cos((deg * Math.PI) / 180) * rad).toFixed(1)},${(cy + Math.sin((deg * Math.PI) / 180) * rad).toFixed(1)}`;
  const rainbow = repeat(7, (i) => `<stop offset="${(i / 6).toFixed(2)}" stop-color="hsl(${i * 60},95%,58%)"/>`);
  const slider = (y, grad, knobX, knobFill) => `
<rect x="46" y="${y - 7}" width="208" height="14" rx="7" fill="#07060f" opacity=".7"/>
<rect x="48" y="${y - 5}" width="204" height="10" rx="5" fill="url(#hue-${grad})"/>
<rect x="52" y="${y - 4}" width="196" height="2" rx="1" fill="#fff" opacity=".35"/>
<circle cx="${knobX + 2}" cy="${y + 4}" r="12" fill="#04030a" opacity=".5"/>
<circle cx="${knobX}" cy="${y}" r="12" fill="url(#hue-knob)"/>
<circle cx="${knobX}" cy="${y}" r="7" fill="${knobFill}"/>
<circle cx="${knobX - 3.5}" cy="${y - 4}" r="2.4" fill="#fff" opacity=".85"/>`;
  return `<defs>
<radialGradient id="hue-sky" cx="50%" cy="34%" r="90%"><stop offset="0" stop-color="#3b2a6e"/><stop offset=".45" stop-color="#1a1438"/><stop offset="1" stop-color="#07060f"/></radialGradient>
<radialGradient id="hue-halo" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#ff9a3d" stop-opacity=".8"/><stop offset=".5" stop-color="#ff6a2a" stop-opacity=".25"/><stop offset="1" stop-color="#ff6a2a" stop-opacity="0"/></radialGradient>
<linearGradient id="hue-sw" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffc06a"/><stop offset=".4" stop-color="#ff7f2e"/><stop offset="1" stop-color="#d9431c"/></linearGradient>
<linearGradient id="hue-edge" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff3d6"/><stop offset=".5" stop-color="#ff9a4a"/><stop offset="1" stop-color="#7a1d0a"/></linearGradient>
<linearGradient id="hue-gloss" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".5"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
<linearGradient id="hue-rain" x1="0" y1="0" x2="1" y2="0">${rainbow}</linearGradient>
<linearGradient id="hue-sat" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#8d8a86"/><stop offset="1" stop-color="#ff6a14"/></linearGradient>
<linearGradient id="hue-bri" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#140904"/><stop offset=".6" stop-color="#ff7f2e"/><stop offset="1" stop-color="#fff1e0"/></linearGradient>
<radialGradient id="hue-knob" cx="35%" cy="28%" r="85%"><stop offset="0" stop-color="#ffffff"/><stop offset=".6" stop-color="#d9d6ea"/><stop offset="1" stop-color="#77719a"/></radialGradient>
<filter id="hue-blur" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="10"/></filter>
</defs>
<g id="hue-bg">
<rect width="300" height="400" fill="url(#hue-sky)"/>
<g fill="none" stroke-width="15" opacity=".5">${repeat(24, (i) => `<path d="M${pt(i * 15 - 90, 132)} A132,132 0 0 1 ${pt(i * 15 - 74.5, 132)}" stroke="hsl(${i * 15},90%,58%)"/>`)}</g>
<circle cx="${cx}" cy="${cy}" r="141" fill="none" stroke="#fff" stroke-width=".8" opacity=".25"/>
<circle cx="${cx}" cy="${cy}" r="123" fill="none" stroke="#07060f" stroke-width="3" opacity=".5"/>
<g stroke="#fff" opacity=".3">${repeat(24, (i) => `<path d="M${pt(i * 15, 146)} L${pt(i * 15, i % 3 ? 150 : 155)}"/>`)}</g>
${repeat(20, () => `<circle cx="${(rnd() * 300).toFixed(0)}" cy="${(rnd() * 400).toFixed(0)}" r="${(rnd() * 1.3 + 0.3).toFixed(1)}" fill="hsl(${(rnd() * 360).toFixed(0)},90%,75%)" opacity="${(rnd() * 0.5 + 0.15).toFixed(2)}"/>`)}
</g>
<g id="hue-mid">
<circle cx="${cx}" cy="${cy}" r="128" fill="url(#hue-halo)"/>
<ellipse cx="150" cy="335" rx="120" ry="15" fill="#020108" opacity=".6"/>
<g transform="rotate(9 150 140)" fill="none" stroke-linejoin="round">
<rect x="94" y="78" width="132" height="132" rx="24" fill="#ff7f2e" opacity=".12"/>
<rect x="94" y="78" width="132" height="132" rx="24" stroke="#ffd0a0" stroke-width="1.6" stroke-dasharray="3 6" opacity=".75"/>
</g>
<g transform="rotate(2 150 140)"><rect x="88" y="76" width="132" height="132" rx="24" fill="#ff7f2e" opacity=".2"/></g>
</g>
<g id="hue-hero">
<g transform="rotate(-7 150 140)">
<rect x="78" y="80" width="136" height="136" rx="26" fill="#ff5a14" opacity=".55" filter="url(#hue-blur)"/>
<rect x="88" y="84" width="136" height="136" rx="26" fill="#07030a" opacity=".5"/>
<rect x="80" y="70" width="140" height="140" rx="27" fill="url(#hue-edge)"/>
<rect x="84" y="74" width="132" height="132" rx="23" fill="url(#hue-sw)"/>
<path d="M107,74 h86 a23,23 0 0 1 23,23 v14 q-66,-18 -132,10 v-24 a23,23 0 0 1 23,-23z" fill="url(#hue-gloss)" opacity=".7"/>
<path d="M92,104 a15,15 0 0 1 15,-22 h60" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" opacity=".8"/>
<circle cx="199" cy="190" r="5" fill="#ffd9a0" opacity=".35"/>
</g>
<g stroke-linecap="round" stroke="#ffe7c4" stroke-width="2.4">${repeat(6, (i) => { const a = -150 + i * 22; return `<path d="M${pt(a, 108 + (i % 2) * 4)} L${pt(a, 118 + (i % 2) * 8)}" opacity="${i % 2 ? 0.9 : 0.5}"/>`; })}</g>
${slider(240, "rain", 74, "#ff6a14")}
${slider(262, "sat", 222, "#ff6a14")}
${slider(284, "bri", 176, "#ff7f2e")}
</g>`;
};
