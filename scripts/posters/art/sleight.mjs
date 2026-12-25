/** Sleight: face-down tiles whip past each other mid-shuffle while the one in front flashes the gem it hides. */
export default ({ rnd, repeat }) => {
  const back = (x, y, rot, s) => `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${s})"><rect x="-31" y="-38" width="70" height="92" rx="11" fill="#12030f" opacity=".55" filter="url(#sleight-blur)"/><rect x="-33" y="-41" width="70" height="92" rx="11" fill="#2a0c3c"/><rect x="-35" y="-46" width="70" height="92" rx="11" fill="url(#sleight-back)"/><rect x="-29" y="-40" width="58" height="80" rx="7" fill="none" stroke="#ffc8a8" stroke-width="1.3" opacity=".5"/><path d="M0,-17 L13,0 L0,17 L-13,0 Z" fill="none" stroke="#ffc8a8" stroke-width="2" stroke-linejoin="round" opacity=".7"/><path d="M-24,-43 h48" stroke="#fff" stroke-width="1.5" stroke-linecap="round" opacity=".7"/></g>`;
  const P = { tl: "-27,-40", tr: "27,-40", l: "-46,-14", r: "46,-14", b: "0,50", ml: "-16,-14", mr: "16,-14" };
  return `<defs>
<radialGradient id="sleight-sky" cx="50%" cy="46%" r="90%"><stop offset="0" stop-color="#c2244a"/><stop offset=".45" stop-color="#5e0f3a"/><stop offset="1" stop-color="#14030f"/></radialGradient>
<linearGradient id="sleight-back" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#8a4fd0"/><stop offset=".5" stop-color="#5327a0"/><stop offset="1" stop-color="#33136e"/></linearGradient>
<linearGradient id="sleight-face" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#3b2a86"/><stop offset=".5" stop-color="#1c1250"/><stop offset="1" stop-color="#0e0830"/></linearGradient>
<linearGradient id="sleight-gold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fffbe0"/><stop offset=".4" stop-color="#ffd05a"/><stop offset="1" stop-color="#b86a14"/></linearGradient>
<radialGradient id="sleight-halo" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#b8fbff" stop-opacity=".9"/><stop offset=".4" stop-color="#4fd8ff" stop-opacity=".35"/><stop offset="1" stop-color="#4fd8ff" stop-opacity="0"/></radialGradient>
<radialGradient id="sleight-back2" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#ff9a7a" stop-opacity=".55"/><stop offset="1" stop-color="#ff9a7a" stop-opacity="0"/></radialGradient>
<filter id="sleight-blur" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="8"/></filter>
</defs>
<g id="sleight-bg">
<rect width="300" height="400" fill="url(#sleight-sky)"/>
<g fill="none" stroke="#ffb9c8" opacity=".13">${repeat(7, (i) => `<ellipse cx="150" cy="190" rx="${70 + i * 36}" ry="${40 + i * 30}" stroke-width="${i % 2 ? 0.6 : 1.1}" transform="rotate(-12 150 190)"/>`)}</g>
${repeat(30, () => `<circle cx="${(rnd() * 300).toFixed(0)}" cy="${(rnd() * 400).toFixed(0)}" r="${(rnd() * 1.3 + 0.3).toFixed(1)}" fill="#ffe2ea" opacity="${(rnd() * 0.5 + 0.1).toFixed(2)}"/>`)}
</g>
<g id="sleight-mid">
<circle cx="150" cy="180" r="160" fill="url(#sleight-back2)"/>
<ellipse cx="150" cy="322" rx="112" ry="13" fill="#0c0209" opacity=".5"/>
<g fill="none" stroke-linecap="round">${repeat(5, (i) => `<path d="M${84 + i * 5},${58 + i * 7} Q150,${-2 + i * 12} ${222 - i * 5},${70 + i * 7}" stroke="#ffd0b0" stroke-width="${7 - i}" opacity="${(0.1 + i * 0.07).toFixed(2)}"/><path d="M${44 + i * 4},${196 + i * 6} Q150,${330 - i * 9} ${262 - i * 4},${202 + i * 6}" stroke="#d9b0ff" stroke-width="${7 - i}" opacity="${(0.08 + i * 0.05).toFixed(2)}"/>`)}</g>
${back(62, 122, -16, 1)}${back(240, 118, 14, 1)}
</g>
<g id="sleight-hero">
<g transform="translate(150 186) rotate(-5)">
<rect x="-56" y="-70" width="124" height="164" rx="17" fill="#0c0209" opacity=".65" filter="url(#sleight-blur)"/>
<rect x="-60" y="-76" width="124" height="164" rx="17" fill="#7a4410"/>
<rect x="-64" y="-84" width="128" height="168" rx="18" fill="url(#sleight-gold)"/>
<rect x="-58" y="-78" width="116" height="156" rx="13" fill="url(#sleight-face)"/>
<circle r="74" fill="url(#sleight-halo)"/>
<g stroke-linejoin="round" stroke-width="1">
<path d="M${P.l} L${P.tl} L${P.ml} Z" fill="#7fe9ff" stroke="#7fe9ff"/><path d="M${P.tl} L${P.tr} L${P.mr} L${P.ml} Z" fill="#e6fdff" stroke="#e6fdff"/><path d="M${P.tr} L${P.r} L${P.mr} Z" fill="#35b4f0" stroke="#35b4f0"/>
<path d="M${P.l} L${P.ml} L${P.b} Z" fill="#2fa8ee" stroke="#2fa8ee"/><path d="M${P.ml} L${P.mr} L${P.b} Z" fill="#62d4ff" stroke="#62d4ff"/><path d="M${P.mr} L${P.r} L${P.b} Z" fill="#1565c8" stroke="#1565c8"/>
</g>
<path d="M${P.l} L${P.tl} L${P.tr} L${P.r} L${P.b} Z" fill="none" stroke="#fff" stroke-width="1.6" stroke-linejoin="round" opacity=".9"/>
<path d="M-20,-34 L-8,-34 L-14,-20 Z" fill="#fff" opacity=".9"/>
<path d="M-48,-81 h96" stroke="#fff" stroke-width="1.8" stroke-linecap="round" opacity=".9"/>
<path d="M46,-58 L48,-46 L60,-44 L48,-42 L46,-30 L44,-42 L32,-44 L44,-46 Z" fill="#fff"/>
<path d="M-36,22 L-35,29 L-28,30 L-35,31 L-36,38 L-37,31 L-44,30 L-37,29 Z" fill="#fff" opacity=".85"/>
</g>
<g stroke="#e6fdff" stroke-linecap="round" stroke-width="2.4">${repeat(5, (i) => { const a = -2.05 + i * 0.24; return `<path d="M${(150 + Math.cos(a) * 92).toFixed(1)},${(186 + Math.sin(a) * 108).toFixed(1)} L${(150 + Math.cos(a) * (102 + (i % 2) * 9)).toFixed(1)},${(186 + Math.sin(a) * (118 + (i % 2) * 9)).toFixed(1)}" opacity="${i % 2 ? 0.9 : 0.5}"/>`; })}</g>
</g>`;
};
