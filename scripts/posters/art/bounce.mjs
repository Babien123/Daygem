/** Bounce: a ball of light slams off a hand-drawn crystal pad, the pad bursting into shards as the ball banks toward a gem. */
export default ({ rnd, repeat }) => {
  const gem = (x, y, s, c1, c2, c3) => `<circle cx="${x}" cy="${y}" r="${30 * s}" fill="${c2}" opacity=".28"/><g transform="translate(${x} ${y}) scale(${s})"><path d="M0,-17 L14,-5 L0,19 L-14,-5Z" fill="${c2}"/><path d="M0,-17 L-14,-5 L0,-1Z" fill="${c1}"/><path d="M0,-17 L14,-5 L0,-1Z" fill="${c2}"/><path d="M-14,-5 L0,-1 L0,19Z" fill="${c2}" opacity=".7"/><path d="M14,-5 L0,-1 L0,19Z" fill="${c3}"/><path d="M0,-17 L14,-5 L0,19 L-14,-5Z" fill="none" stroke="#fff" stroke-width="1" opacity=".7"/><circle cx="-5" cy="-8" r="2" fill="#fff"/></g>`;
  const inP = "M34,-6 C70,70 100,140 128,214", outP = "M128,214 C150,150 180,104 214,84";
  return `<defs>
<radialGradient id="bounce-sky" cx="46%" cy="52%" r="85%"><stop offset="0" stop-color="#17956f"/><stop offset=".5" stop-color="#0a4a46"/><stop offset="1" stop-color="#03131c"/></radialGradient>
<radialGradient id="bounce-halo" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#fffbe0" stop-opacity=".95"/><stop offset=".3" stop-color="#ffe27a" stop-opacity=".5"/><stop offset="1" stop-color="#ffd166" stop-opacity="0"/></radialGradient>
<radialGradient id="bounce-orb" cx="36%" cy="30%" r="75%"><stop offset="0" stop-color="#fff"/><stop offset=".55" stop-color="#fff1a8"/><stop offset="1" stop-color="#ffb62e"/></radialGradient>
<linearGradient id="bounce-pad" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f2ffff"/><stop offset=".4" stop-color="#7fe9ff"/><stop offset="1" stop-color="#1f7fc4"/></linearGradient>
<linearGradient id="bounce-in" x1="34" y1="0" x2="128" y2="214" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#ffe27a" stop-opacity="0"/><stop offset="1" stop-color="#fff3b8"/></linearGradient>
<radialGradient id="bounce-hit" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#fff" stop-opacity=".95"/><stop offset=".35" stop-color="#9ff2ff" stop-opacity=".5"/><stop offset="1" stop-color="#58d8ff" stop-opacity="0"/></radialGradient>
<filter id="bounce-blur" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="7"/></filter>
</defs>
<g id="bounce-bg">
<rect width="300" height="400" fill="url(#bounce-sky)"/>
<g fill="none" stroke="#9dffe0" opacity=".09">${repeat(7, (i) => `<circle cx="128" cy="222" r="${40 + i * 34}"/>`)}</g>
<g stroke="#c8fff0" stroke-linecap="round">${repeat(20, () => `<path d="M${(rnd() * 300).toFixed(0)},${(rnd() * 400).toFixed(0)} v${(rnd() * 40 + 10).toFixed(0)}" stroke-width="${(rnd() * 1.4 + 0.4).toFixed(1)}" opacity="${(rnd() * 0.16 + 0.04).toFixed(2)}"/>`)}</g>
${repeat(30, () => `<circle cx="${(rnd() * 300).toFixed(0)}" cy="${(rnd() * 400).toFixed(0)}" r="${(rnd() * 1.3 + 0.3).toFixed(1)}" fill="#e2fff6" opacity="${(rnd() * 0.5 + 0.1).toFixed(2)}"/>`)}
<path d="M-10,372 C60,352 110,384 170,366 S270,350 310,370 V400 H-10Z" fill="#02080f" opacity=".7"/>
</g>
<g id="bounce-mid">
${gem(246, 58, 1.25, "#ffd9f0", "#ff5fb0", "#a3175f")}${gem(56, 138, 0.9, "#fff3c2", "#ffb62e", "#a85a00")}${gem(262, 206, 0.8, "#e5dcff", "#9a7bff", "#4a2fb0")}
<g fill="none" stroke-linecap="round"><path d="${inP}" stroke="url(#bounce-in)" stroke-width="16" opacity=".4"/><path d="${inP}" stroke="url(#bounce-in)" stroke-width="4"/></g>
<circle cx="128" cy="222" r="82" fill="url(#bounce-hit)"/>
</g>
<g id="bounce-hero">
<g transform="rotate(-14 128 232)">
<rect x="44" y="232" width="168" height="18" rx="9" fill="#021016" opacity=".5" transform="translate(4 9)"/>
<path d="M44,241 L58,228 H118 L124,240 L112,254 H56Z" fill="url(#bounce-pad)"/>
<path d="M134,240 L142,228 H198 L212,241 L200,254 H146Z" fill="url(#bounce-pad)" transform="translate(6 3) rotate(5 170 240)"/>
<path d="M58,228 H118 M142,228 H198" stroke="#fff" stroke-width="2" stroke-linecap="round" transform="translate(0 2)"/>
<path d="M72,228 L64,254 M96,228 L104,254 M160,231 L170,256 M184,231 L180,256" stroke="#fff" stroke-width="1" opacity=".5"/>
</g>
<g fill="url(#bounce-pad)" stroke="#fff" stroke-width=".8">${repeat(11, (i) => { const a = 0.25 + i * 0.26 + rnd() * 0.2, d = 30 + rnd() * 52, x = 130 + Math.cos(a) * d, y = 236 + Math.sin(a) * d * 0.8, s = 4 + rnd() * 7; return `<path d="M${x.toFixed(1)},${(y - s).toFixed(1)} l${s.toFixed(1)},${(s * 0.7).toFixed(1)} l${(-s * 0.6).toFixed(1)},${s.toFixed(1)}Z" opacity="${(0.55 + rnd() * 0.45).toFixed(2)}" transform="rotate(${(rnd() * 360).toFixed(0)} ${x.toFixed(0)} ${y.toFixed(0)})"/>`; })}</g>
<g stroke="#eaffff" stroke-linecap="round" stroke-width="2.2">${repeat(9, (i) => { const a = Math.PI * (1.06 + i * 0.11); return `<path d="M${(128 + Math.cos(a) * 24).toFixed(1)},${(226 + Math.sin(a) * 24).toFixed(1)} L${(128 + Math.cos(a) * (36 + (i % 2) * 12)).toFixed(1)},${(226 + Math.sin(a) * (36 + (i % 2) * 12)).toFixed(1)}" opacity="${i % 2 ? 0.95 : 0.55}"/>`; })}</g>
<g fill="none" stroke-linecap="round"><path d="${outP}" stroke="#ffd166" stroke-width="34" opacity=".3" filter="url(#bounce-blur)"/><path d="${outP}" stroke="#ffe27a" stroke-width="22" opacity=".45"/><path d="${outP}" stroke="#fff6c9" stroke-width="10" opacity=".8"/><path d="${outP}" stroke="#fff" stroke-width="3"/></g>
<circle cx="204" cy="92" r="72" fill="url(#bounce-halo)"/>
<circle cx="204" cy="92" r="25" fill="url(#bounce-orb)"/>
<path d="M186,84 A20,20 0 0 1 206,72" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/>
<circle cx="196" cy="83" r="5" fill="#fff"/>
</g>`;
};
