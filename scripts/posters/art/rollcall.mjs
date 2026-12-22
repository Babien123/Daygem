/** Roll Call: the planets answer in order, each ticked present, and one glowing empty place where Mars should be. */
export default ({ rnd, repeat }) => {
  const G = { me: ["#e8e0d8", "#8a8088", "#3a3440"], ve: ["#fff0c0", "#e8a850", "#7a4418"], ea: ["#9adcff", "#2a7ae0", "#0c2a70"], ju: ["#ffe6c0", "#d89a60", "#6a3418"], sa: ["#fff3c0", "#e0b860", "#7a5418"], ur: ["#d8fffb", "#5ad8d8", "#146a80"], ne: ["#a8c0ff", "#3a5ae8", "#141c80"] };
  const P = { me: [46, 98, 13], ve: [102, 112, 20], ea: [168, 102, 24], ju: [70, 216, 39], sa: [160, 230, 25], ur: [226, 204, 17], ne: [262, 240, 14] };
  const tick = (k) => { const [x, y, r] = P[k], tx = x + r * 0.72, ty = y + r * 0.72; return `<circle cx="${tx.toFixed(0)}" cy="${ty.toFixed(0)}" r="8.500" fill="#064a2c" opacity=".5" transform="translate(1 2)"/><circle cx="${tx.toFixed(0)}" cy="${ty.toFixed(0)}" r="8.500" fill="#2fd98a" stroke="#eafff3" stroke-width="1.300"/><path d="M${(tx - 4).toFixed(0)},${ty.toFixed(0)} l3,3.500 5,-6.500" fill="none" stroke="#fff" stroke-width="2.400" stroke-linecap="round" stroke-linejoin="round"/>`; };
  const ball = (k) => { const [x, y, r] = P[k]; return `<circle cx="${x}" cy="${y}" r="${r}" fill="url(#rollcall-${k})"/>`; };
  const shine = (k) => { const [x, y, r] = P[k]; return `<circle cx="${x}" cy="${y}" r="${r}" fill="url(#rollcall-shade)"/><path d="M${(x - r * 0.72).toFixed(1)},${(y - r * 0.3).toFixed(1)} a${(r * 0.8).toFixed(1)},${(r * 0.8).toFixed(1)} 0 0 1 ${(r * 0.5).toFixed(1)},${(-r * 0.46).toFixed(1)}" fill="none" stroke="#fff" stroke-width="${(r * 0.13 + 1).toFixed(1)}" stroke-linecap="round" opacity=".7"/>`; };
  const mx = 238, my = 124;
  return `<defs>
<radialGradient id="rollcall-sky" cx="10%" cy="4%" r="120%"><stop offset="0" stop-color="#8a3ab0"/><stop offset=".35" stop-color="#3a1a78"/><stop offset=".7" stop-color="#140a3c"/><stop offset="1" stop-color="#05030f"/></radialGradient>
<radialGradient id="rollcall-sun" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#fff3c0" stop-opacity=".9"/><stop offset=".4" stop-color="#ffb04a" stop-opacity=".35"/><stop offset="1" stop-color="#ffb04a" stop-opacity="0"/></radialGradient>
<radialGradient id="rollcall-halo" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#ffd76a" stop-opacity=".9"/><stop offset=".5" stop-color="#ff7a3c" stop-opacity=".25"/><stop offset="1" stop-color="#ff7a3c" stop-opacity="0"/></radialGradient>
<radialGradient id="rollcall-shade" cx="30%" cy="26%" r="85%"><stop offset=".45" stop-color="#05030f" stop-opacity="0"/><stop offset="1" stop-color="#05030f" stop-opacity=".6"/></radialGradient>
${Object.entries(G).map(([k, c]) => `<radialGradient id="rollcall-${k}" cx="32%" cy="28%" r="80%"><stop offset="0" stop-color="${c[0]}"/><stop offset=".55" stop-color="${c[1]}"/><stop offset="1" stop-color="${c[2]}"/></radialGradient>`).join("")}
<linearGradient id="rollcall-ring" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff3c0"/><stop offset=".5" stop-color="#e0b860"/><stop offset="1" stop-color="#8a6420"/></linearGradient>
<clipPath id="rollcall-cj"><circle cx="70" cy="216" r="39"/></clipPath><clipPath id="rollcall-ce"><circle cx="168" cy="102" r="24"/></clipPath>
<filter id="rollcall-blur" x="-80%" y="-80%" width="260%" height="260%"><feGaussianBlur stdDeviation="7"/></filter>
</defs>
<g id="rollcall-bg">
<rect width="300" height="400" fill="url(#rollcall-sky)"/>
<circle cx="-10" cy="-10" r="120" fill="url(#rollcall-sun)"/>
<g fill="none" stroke="#d8c0ff" stroke-width=".8" opacity=".2">${repeat(8, (i) => `<circle cx="-40" cy="-60" r="${130 + i * 44}"/>`)}</g>
${repeat(48, () => `<circle cx="${(rnd() * 300).toFixed(0)}" cy="${(rnd() * 400).toFixed(0)}" r="${(rnd() * 1.2 + 0.3).toFixed(1)}" fill="#f0e6ff" opacity="${(rnd() * 0.6 + 0.12).toFixed(2)}"/>`)}
</g>
<g id="rollcall-mid">
<path d="M46,98 L102,112 L168,102 L${mx},${my} M70,216 L160,230 L226,204 L262,240" fill="none" stroke="#fff" stroke-width="1.200" stroke-dasharray="2 6" stroke-linecap="round" opacity=".4"/>
${ball("me")}${shine("me")}${ball("ve")}<path d="M84,108 q18,-6 36,2 M86,118 q16,5 34,-1" fill="none" stroke="#fff6d8" stroke-width="2.400" opacity=".4"/>${shine("ve")}
${ball("ur")}${shine("ur")}${ball("ne")}<path d="M250,236 q12,-4 24,1" fill="none" stroke="#d8e4ff" stroke-width="2" opacity=".5"/>${shine("ne")}
${tick("me")}${tick("ve")}${tick("ur")}${tick("ne")}
</g>
<g id="rollcall-hero">
${ball("ea")}<g clip-path="url(#rollcall-ce)" fill="#4fd88a"><path d="M148,90 q10,-8 18,-2 q4,8 -4,12 q-2,10 -10,6 q-8,-6 -4,-16Z M172,104 q12,-4 18,6 q-2,12 -12,14 q-8,-6 -6,-20Z"/><path d="M150,84 q14,-8 30,-4" fill="none" stroke="#fff" stroke-width="3" opacity=".7"/></g>${shine("ea")}
${ball("ju")}<g clip-path="url(#rollcall-cj)"><g fill="#a85a2c" opacity=".6"><rect x="30" y="192" width="80" height="9"/><rect x="30" y="222" width="80" height="11"/><rect x="30" y="242" width="80" height="5"/></g><rect x="30" y="206" width="80" height="6" fill="#fff3d8" opacity=".5"/><ellipse cx="86" cy="227" rx="10" ry="6" fill="#d8482c"/></g>${shine("ju")}
<g transform="rotate(-18 160 230)"><path d="M112,230 a48,13 0 0 1 96,0" fill="none" stroke="#8a6420" stroke-width="7" opacity=".8"/></g>
${ball("sa")}<path d="M138,224 q22,-5 44,2" fill="none" stroke="#fff6d8" stroke-width="3" opacity=".4"/>${shine("sa")}
<g transform="rotate(-18 160 230)" fill="none"><path d="M112,230 a48,13 0 0 0 96,0" stroke="url(#rollcall-ring)" stroke-width="7"/><path d="M106,230 a54,16 0 0 0 108,0" stroke="#fff3c0" stroke-width="1.400" opacity=".8"/></g>
${tick("ea")}${tick("ju")}${tick("sa")}
<circle cx="${mx}" cy="${my}" r="74" fill="url(#rollcall-halo)"/>
<circle cx="${mx}" cy="${my}" r="24" fill="#ff7a3c" opacity=".6" filter="url(#rollcall-blur)"/>
<circle cx="${mx}" cy="${my}" r="24" fill="#3a0f1c" opacity=".7"/>
<circle cx="${mx}" cy="${my}" r="24" fill="none" stroke="#ffe08a" stroke-width="3.200" stroke-dasharray="7 5.560" stroke-linecap="round"/>
<circle cx="${mx}" cy="${my}" r="30" fill="none" stroke="#ffe08a" stroke-width="1" opacity=".6"/>
<g stroke="#fff3c9" stroke-linecap="round" stroke-width="2.600">${repeat(10, (i) => { const a = (i * Math.PI) / 5 + 0.3, l = 7 + (i % 2) * 7; return `<path d="M${(mx + Math.cos(a) * 36).toFixed(1)},${(my + Math.sin(a) * 36).toFixed(1)} l${(Math.cos(a) * l).toFixed(1)},${(Math.sin(a) * l).toFixed(1)}" opacity="${i % 2 ? 0.9 : 0.5}"/>`; })}</g>
${repeat(10, () => `<circle cx="${(190 + rnd() * 100).toFixed(0)}" cy="${(70 + rnd() * 110).toFixed(0)}" r="${(rnd() * 1.6 + 0.6).toFixed(1)}" fill="#fff3c0" opacity="${(rnd() * 0.6 + 0.3).toFixed(2)}"/>`)}
</g>`;
};
