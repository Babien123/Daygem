/** Safe: the combination dial of a steel safe, caught mid-spin as it swings to its next stop. */
export default ({ rnd, repeat }) => {
  const cx = 150, cy = 172;
  const pt = (deg, rad) => `${(cx + Math.cos((deg * Math.PI) / 180) * rad).toFixed(1)},${(cy + Math.sin((deg * Math.PI) / 180) * rad).toFixed(1)}`;
  const arc = (a0, a1, rad) => `M${pt(a0, rad)} A${rad},${rad} 0 ${a1 - a0 > 180 ? 1 : 0} 1 ${pt(a1, rad)}`;
  const rot = 24;
  return `<defs>
<radialGradient id="safe-sky" cx="44%" cy="36%" r="95%"><stop offset="0" stop-color="#4b6a8c"/><stop offset=".45" stop-color="#1e3048"/><stop offset="1" stop-color="#060b14"/></radialGradient>
<radialGradient id="safe-halo" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#ffd257" stop-opacity=".7"/><stop offset=".6" stop-color="#ffb833" stop-opacity=".18"/><stop offset="1" stop-color="#ffb833" stop-opacity="0"/></radialGradient>
<linearGradient id="safe-steel" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f4f9ff"/><stop offset=".3" stop-color="#9fb4cc"/><stop offset=".6" stop-color="#4a6080"/><stop offset="1" stop-color="#141e30"/></linearGradient>
<linearGradient id="safe-steel2" x1="1" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#dfeaf6"/><stop offset=".4" stop-color="#7d93ad"/><stop offset="1" stop-color="#1a2638"/></linearGradient>
<radialGradient id="safe-face" cx="36%" cy="28%" r="90%"><stop offset="0" stop-color="#2c3e58"/><stop offset=".6" stop-color="#121c2c"/><stop offset="1" stop-color="#070b14"/></radialGradient>
<radialGradient id="safe-knob" cx="34%" cy="28%" r="85%"><stop offset="0" stop-color="#fff8dc"/><stop offset=".4" stop-color="#ffcb4a"/><stop offset="1" stop-color="#8a4c08"/></radialGradient>
<linearGradient id="safe-door" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#3d5674"/><stop offset="1" stop-color="#0f1a2a"/></linearGradient>
<filter id="safe-blur" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="9"/></filter>
</defs>
<g id="safe-bg">
<rect width="300" height="400" fill="url(#safe-sky)"/>
<rect x="14" y="14" width="272" height="372" rx="18" fill="url(#safe-door)" stroke="#8fa9c6" stroke-opacity=".5" stroke-width="1.5"/>
<rect x="26" y="26" width="248" height="348" rx="12" fill="none" stroke="#050a12" stroke-width="3" opacity=".6"/>
<path d="M28,40 a14,14 0 0 1 12,-13 h160" fill="none" stroke="#e6f1ff" stroke-width="1.4" opacity=".5"/>
<g stroke="#bcd3ee" opacity=".07">${repeat(15, (i) => `<path d="M26,${32 + i * 24} H274"/>`)}</g>
${repeat(10, (i) => { const x = i < 5 ? 40 : 260, y = 44 + (i % 5) * 78; return `<circle cx="${x + 1}" cy="${y + 2}" r="5" fill="#050a12" opacity=".7"/><circle cx="${x}" cy="${y}" r="5" fill="url(#safe-steel)"/>`; })}
${repeat(16, () => `<circle cx="${(rnd() * 300).toFixed(0)}" cy="${(rnd() * 400).toFixed(0)}" r="${(rnd() * 1.2 + 0.3).toFixed(1)}" fill="#fff3c9" opacity="${(rnd() * 0.5 + 0.1).toFixed(2)}"/>`)}
</g>
<g id="safe-mid">
<circle cx="${cx}" cy="${cy}" r="150" fill="url(#safe-halo)"/>
<circle cx="${cx + 5}" cy="${cy + 9}" r="118" fill="#03060c" opacity=".7" filter="url(#safe-blur)"/>
<circle cx="${cx}" cy="${cy}" r="118" fill="url(#safe-steel)"/>
<circle cx="${cx}" cy="${cy}" r="109" fill="url(#safe-steel2)"/>
<circle cx="${cx}" cy="${cy}" r="104" fill="#0a111c"/>
<path d="${arc(196, 280, 114)}" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".8"/>
<path d="M${cx - 9},${cy - 122} h18 l-9,17z" fill="url(#safe-knob)" stroke="#5a3004" stroke-width="1"/>
</g>
<g id="safe-hero">
<g fill="none" stroke="#ffd257" stroke-linecap="round">${repeat(5, (i) => `<path d="${arc(-90 - 12 - i * 13, -90 + rot - 4, 130 + i * 0)}" stroke-width="${6 - i}" opacity="${(0.1 + i * 0.03).toFixed(2)}" transform="rotate(${-i * 2} ${cx} ${cy})"/>`)}</g>
<g transform="rotate(${rot} ${cx} ${cy})">
<circle cx="${cx}" cy="${cy}" r="101" fill="url(#safe-face)"/>
<g stroke="#eaf3ff" stroke-linecap="round">${repeat(50, (i) => { const a = i * 7.2 - 90, big = i % 5 === 0; return `<path d="M${pt(a, 97)} L${pt(a, big ? 82 : 89)}" stroke-width="${big ? 3 : 1.3}" opacity="${big ? 0.95 : 0.5}"/>`; })}</g>
${repeat(10, (i) => `<circle cx="${pt(i * 36 - 90, 72).split(",")[0]}" cy="${pt(i * 36 - 90, 72).split(",")[1]}" r="${i ? 3 : 5.5}" fill="${i ? "#9fb4cc" : "#ffd257"}"/>`)}
<circle cx="${cx + 3}" cy="${cy + 6}" r="56" fill="#03060c" opacity=".6"/>
<g fill="url(#safe-steel)">${repeat(12, (i) => `<rect x="${cx - 6}" y="${cy - 59}" width="12" height="16" rx="3" transform="rotate(${i * 30} ${cx} ${cy})"/>`)}</g>
<circle cx="${cx}" cy="${cy}" r="53" fill="url(#safe-steel)"/>
<circle cx="${cx}" cy="${cy}" r="44" fill="url(#safe-steel2)"/>
<circle cx="${cx}" cy="${cy}" r="38" fill="url(#safe-steel)"/>
<rect x="${cx - 6}" y="${cy - 40}" width="12" height="80" rx="6" fill="url(#safe-knob)" stroke="#5a3004" stroke-width="1"/>
</g>
<path d="M${cx - 30},${cy - 26} a40,40 0 0 1 34,-22" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".85"/>
<circle cx="${cx - 16}" cy="${cy - 18}" r="4" fill="#fff" opacity=".8"/>
<path d="${arc(-34, 22, 128)}" fill="none" stroke="#ffe08a" stroke-width="4" stroke-linecap="round"/>
<path d="M${pt(22, 119)} L${pt(30, 129)} L${pt(21, 138)}" fill="none" stroke="#ffe08a" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
<g stroke="#fff3c9" stroke-linecap="round" stroke-width="2.4">${repeat(5, (i) => { const a = -110 + i * 10; return `<path d="M${pt(a, 126)} L${pt(a, 134 + (i % 2) * 7)}" opacity="${i % 2 ? 0.9 : 0.55}"/>`; })}</g>
</g>`;
};
