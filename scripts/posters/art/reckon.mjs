/** Reckon: two number tiles slam together under a "×" flash and shoot a beam at the target, 24. */
export default ({ rnd, repeat }) => {
  const F = `font-family="Arial, Helvetica, sans-serif" font-weight="900" text-anchor="middle"`;
  const DG = { 3: "M1,2 C4,-1 9,0 9,4 C9,7 6,8 4,8 C7,8 10,9 10,12 C10,17 3,17 1,14", 1: "M2,4 L6,0 V16" };
  const tile = (x, y, rot, g, dir) => `<g transform="translate(${x} ${y}) rotate(${rot})">
${repeat(4, (i) => `<rect x="${-44 + dir * (i + 1) * 13}" y="-44" width="88" height="88" rx="18" fill="url(#reckon-${g})" opacity="${(0.2 - i * 0.045).toFixed(3)}"/>`)}
<rect x="-44" y="-35" width="88" height="88" rx="18" fill="url(#reckon-${g}d)"/>
<rect x="-44" y="-44" width="88" height="88" rx="18" fill="url(#reckon-${g})"/>
<rect x="-42.8" y="-42.8" width="85.6" height="85.6" rx="17" fill="none" stroke="#fff" stroke-width="1.8" opacity=".7"/>
<path d="M-44,10 V-26 Q-44,-44 -26,-44 H30Z" fill="#fff" opacity=".28"/></g>`;
  const idle = (x, y, rot, d) => `<g transform="translate(${x} ${y}) rotate(${rot})"><rect x="-25" y="-19" width="50" height="50" rx="11" fill="#150833"/><rect x="-25" y="-25" width="50" height="50" rx="11" fill="url(#reckon-idle)" stroke="#c9b3ff" stroke-opacity=".5" stroke-width="1.2"/><path d="${DG[d]}" transform="translate(-9 -14) scale(1.75)" fill="none" stroke="#e3d6ff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" opacity=".85"/></g>`;
  const lg = (id, a, b) => `<linearGradient id="reckon-${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`;
  return `<defs>
<radialGradient id="reckon-sky" cx="50%" cy="44%" r="85%"><stop offset="0" stop-color="#7440e0"/><stop offset=".45" stop-color="#301372"/><stop offset="1" stop-color="#090320"/></radialGradient>
<radialGradient id="reckon-flash" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#fff" stop-opacity="1"/><stop offset=".25" stop-color="#fff3b0" stop-opacity=".8"/><stop offset=".6" stop-color="#ffb84d" stop-opacity=".22"/><stop offset="1" stop-color="#ffb84d" stop-opacity="0"/></radialGradient>
<linearGradient id="reckon-beam" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#fff" stop-opacity=".95"/><stop offset="1" stop-color="#ffd66b" stop-opacity=".15"/></linearGradient>
${lg("c", "#b9fbff", "#1a9fdc")}${lg("cd", "#0f6fa8", "#083a66")}${lg("p", "#ffc0e4", "#e2318f")}${lg("pd", "#a31763", "#5a0a3a")}${lg("idle", "#4b2a9c", "#27125e")}${lg("gold", "#fff6c9", "#ffb52e")}
<filter id="reckon-blur" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="9"/></filter>
</defs>
<g id="reckon-bg">
<rect width="300" height="400" fill="url(#reckon-sky)"/>
<g stroke="#cdb8ff" stroke-width="1" opacity=".09">${repeat(9, (i) => `<path d="M${i * 37.5},0 V400 M0,${i * 50} H300"/>`)}</g>
<g fill="none" stroke="#e0d0ff" opacity=".12">${repeat(5, (i) => `<circle cx="150" cy="192" r="${60 + i * 42}"/>`)}</g>
${repeat(30, () => `<circle cx="${(rnd() * 300).toFixed(0)}" cy="${(rnd() * 400).toFixed(0)}" r="${(rnd() * 1.3 + 0.3).toFixed(1)}" fill="#efe6ff" opacity="${(rnd() * 0.5 + 0.1).toFixed(2)}"/>`)}
</g>
<g id="reckon-mid">
<ellipse cx="150" cy="322" rx="120" ry="15" fill="#04010f" opacity=".6"/>
${idle(92, 286, -6, 3)}${idle(208, 288, 7, 1)}
<path d="M138,190 L144,84 H156 L162,190Z" fill="url(#reckon-beam)" opacity=".8"/>
<path d="M120,190 L140,84 H160 L180,190Z" fill="url(#reckon-beam)" opacity=".22"/>
<circle cx="150" cy="192" r="118" fill="url(#reckon-flash)"/>
<circle cx="150" cy="62" r="62" fill="url(#reckon-flash)" opacity=".6"/>
</g>
<g id="reckon-hero">
<rect x="96" y="40" width="108" height="56" rx="28" fill="#12062e"/>
<rect x="96" y="34" width="108" height="56" rx="28" fill="#1d0c48" stroke="url(#reckon-gold)" stroke-width="3.5"/>
<text x="150" y="77" font-size="42" fill="url(#reckon-gold)" ${F}>24</text>
<path d="M108,52 Q112,40 128,39" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".7"/>
<ellipse cx="150" cy="214" rx="100" ry="50" fill="#07021a" opacity=".5" filter="url(#reckon-blur)"/>
${tile(88, 192, -9, "c", -1)}
<text transform="translate(88 192) rotate(-9)" y="24" font-size="68" fill="#08304f" ${F}>6</text>
${tile(212, 192, 9, "p", 1)}
<text transform="translate(212 192) rotate(9)" y="24" font-size="68" fill="#4f0730" ${F}>4</text>
<g stroke="#fff6cf" stroke-linecap="round">${repeat(14, (i) => { const a = (i * 25.7 + 8) * Math.PI / 180, r0 = 30, r1 = 44 + (i % 3) * 13; return `<path d="M${(150 + Math.cos(a) * r0).toFixed(1)},${(192 + Math.sin(a) * r0).toFixed(1)} L${(150 + Math.cos(a) * r1).toFixed(1)},${(192 + Math.sin(a) * r1).toFixed(1)}" stroke-width="${i % 3 ? 2 : 3.4}" opacity="${i % 3 ? 0.6 : 0.95}"/>`; })}</g>
<circle cx="150" cy="195" r="26" fill="#3a1500" opacity=".45"/>
<circle cx="150" cy="192" r="26" fill="url(#reckon-gold)" stroke="#fff" stroke-width="2"/>
<path d="M139,181 l22,22 M161,181 l-22,22" stroke="#3a1a5e" stroke-width="7.5" stroke-linecap="round"/>
<path d="M132,180 Q138,169 150,168" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".9"/>
${repeat(14, () => `<circle cx="${(40 + rnd() * 220).toFixed(0)}" cy="${(90 + rnd() * 200).toFixed(0)}" r="${(rnd() * 2 + 0.7).toFixed(1)}" fill="#fff3c2" opacity="${(rnd() * 0.6 + 0.3).toFixed(2)}"/>`)}
</g>`;
};
