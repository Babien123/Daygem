/** Landlocked: Switzerland glowing in the heart of a terraced landmass, the sea far away on every side, and a padlock on it. */
const CH = "M393 297l2 1 5 4 0 8-6 13-3 10 0 8 0 4 7 0 3 0 9 2 7 2 1 4 1 4 8 5 10 3 3-1 12-13 5 2 3 7 0 3-3 14 0 7 3 5 0 4-1 3-4 1-7-2-5-6-5 1-3 2-2 5-1 7 0 4 3 2 2 6 2 8 1 4-1 1-4 1-2-1-6-9-3-4-3 0-7 2-10 6-5 0-4-1-3-4-3-9-1-5-2 0-7-2-3 3 0 8-1 11-3 7-9 13-4 5-1 4-1 3 2 6 2 5-1 4-5 1-4-3-1-6-8-8 3-7-1-2-12-3-5-5-8-9-2-4 1-13-1-2-1-2-4 0-5 4-5 7-9 8-1 1 3 7 0 3-8 11-2 4-10 7-5 3-14-5-3-2-7 4-9 3-14 3-5-2-3-2-1-4-3-6-5-3-3-5-3-4-3-3 4-12-2-4-2-6 1-4-1-1-13-2-11 0-8 4-6 6-1 2 1 1 3 6-5 6-9 4-6 0-2 0 0-7 5-2 4-4 2-7 0-4-4-5 1-3 3-6 1-5 3-5 9-7 9-7 1-8 1-10 2-3 12-5 3-2 1-3 10-11 9-11 2-3 2-3 0-1-1-1-5-2-1-3 4-6 7-4 5 0 3 2 0 2 2 2 5 1 5-1 5-2 4-5 2-5 8-4 6 3 16 0 12-1 7-4 9 0 6 2 3 0 2-2 5-1 1-2 0-1-1-1-7 1-3-1-1-3 3-5 5-3 4-1 3 1 8 7 2 0 1-1 1-1 3 1 3 5 18-2 4 0 12 8 12 8z";
export default ({ rnd, repeat }) => {
  const ring = (w, c, o = 1, extra = "") => `<use href="#landlocked-ch" fill="${c}" stroke="${c}" stroke-width="${w}" stroke-linejoin="round" opacity="${o}"${extra}/>`;
  return `<defs>
<path id="landlocked-ch" d="${CH}" transform="scale(.5)"/>
<clipPath id="landlocked-clip"><use href="#landlocked-ch"/></clipPath>
<radialGradient id="landlocked-sea" cx="50%" cy="46%" r="80%"><stop offset="0" stop-color="#2aa3c9"/><stop offset=".5" stop-color="#0d4f8a"/><stop offset="1" stop-color="#04143a"/></radialGradient>
<linearGradient id="landlocked-s1" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffe7b0"/><stop offset="1" stop-color="#c98f4a"/></linearGradient>
<linearGradient id="landlocked-s2" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#d9a85c"/><stop offset="1" stop-color="#8a5526"/></linearGradient>
<linearGradient id="landlocked-s3" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#8a5a2c"/><stop offset="1" stop-color="#3f2110"/></linearGradient>
<linearGradient id="landlocked-red" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffe1c4"/><stop offset=".35" stop-color="#ff6a4d"/><stop offset="1" stop-color="#c2162e"/></linearGradient>
<radialGradient id="landlocked-halo" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#ff8a5c" stop-opacity=".8"/><stop offset=".55" stop-color="#ff5a3c" stop-opacity=".2"/><stop offset="1" stop-color="#ff5a3c" stop-opacity="0"/></radialGradient>
<linearGradient id="landlocked-gold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fffbe0"/><stop offset=".4" stop-color="#ffd25a"/><stop offset="1" stop-color="#b86a14"/></linearGradient>
<linearGradient id="landlocked-steel" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff"/><stop offset=".5" stop-color="#b9c6d6"/><stop offset="1" stop-color="#5d6b80"/></linearGradient>
<filter id="landlocked-blur" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="9"/></filter>
</defs>
<g id="landlocked-bg">
<rect width="300" height="400" fill="url(#landlocked-sea)"/>
<g fill="none" stroke="#c9f4ff" stroke-linecap="round" stroke-width="1.3">${repeat(40, () => { const x = (rnd() * 300).toFixed(0), y = (rnd() * 400).toFixed(0), w = (6 + rnd() * 8).toFixed(0); return `<path d="M${x},${y} q${w / 2},-4 ${w},0 q${w / 2},4 ${w},0" opacity="${(rnd() * 0.28 + 0.08).toFixed(2)}"/>`; })}</g>
${repeat(20, () => `<circle cx="${(rnd() * 300).toFixed(0)}" cy="${(rnd() * 400).toFixed(0)}" r="${(rnd() * 1.1 + 0.3).toFixed(1)}" fill="#e6fbff" opacity="${(rnd() * 0.5 + 0.1).toFixed(2)}"/>`)}
</g>
<g id="landlocked-mid">
${ring(300, "#bff2ff", 0.1)}${ring(276, "#e9fbff", 0.22)}
${ring(250, "#031030", 0.5, ' transform="translate(5 12)"')}
${ring(250, "#6b3d18", 1, ' transform="translate(0 6)"')}
${ring(250, "url(#landlocked-s1)")}
${ring(186, "#7a4a1e", 1, ' transform="translate(0 4)"')}
${ring(186, "url(#landlocked-s2)")}
${ring(116, "#2e170b", 1, ' transform="translate(0 4)"')}
${ring(116, "url(#landlocked-s3)")}
<g fill="none" stroke="#fff3d6" stroke-linejoin="round"><use href="#landlocked-ch" stroke-width="218" opacity=".3" stroke-dasharray="2 16" stroke-linecap="round"/></g>
<ellipse cx="150" cy="186" rx="92" ry="66" fill="url(#landlocked-halo)"/>
</g>
<g id="landlocked-hero">
<use href="#landlocked-ch" fill="#ff5a3c" opacity=".6" filter="url(#landlocked-blur)"/>
<use href="#landlocked-ch" fill="#140508" opacity=".55" transform="translate(5 13)"/>
<use href="#landlocked-ch" fill="#6e0c1c" stroke="#6e0c1c" stroke-width="5" stroke-linejoin="round" transform="translate(0 7)"/>
<use href="#landlocked-ch" fill="#8f1224" stroke="#8f1224" stroke-width="5" stroke-linejoin="round" transform="translate(0 3.5)"/>
<use href="#landlocked-ch" fill="url(#landlocked-red)" stroke="url(#landlocked-red)" stroke-width="5" stroke-linejoin="round"/>
<g clip-path="url(#landlocked-clip)"><g stroke="#fff" stroke-width="1" opacity=".2">${repeat(14, (i) => `<path d="M${20 + i * 16},260 L${110 + i * 16},110"/>`)}</g><path d="M60,120 H240 L60,210Z" fill="#fff" opacity=".14"/></g>
<use href="#landlocked-ch" fill="none" stroke="#fff3e0" stroke-width="2.6" stroke-linejoin="round" opacity=".9"/>
<g transform="translate(150 188) scale(.8)">
<ellipse cx="4" cy="32" rx="30" ry="7" fill="#1a0408" opacity=".5"/>
<path d="M-15,-8 V-24 A15,15 0 0 1 15,-24 V-8" fill="none" stroke="#3a4250" stroke-width="9.5" stroke-linecap="round" transform="translate(2 2)"/>
<path d="M-15,-8 V-24 A15,15 0 0 1 15,-24 V-8" fill="none" stroke="url(#landlocked-steel)" stroke-width="8" stroke-linecap="round"/>
<path d="M-17.5,-20 A16,16 0 0 1 -6,-38" fill="none" stroke="#fff" stroke-width="1.6" stroke-linecap="round" opacity=".9"/>
<rect x="-25" y="-7" width="50" height="40" rx="9" fill="#6b3a0a"/>
<rect x="-25" y="-10" width="50" height="40" rx="9" fill="url(#landlocked-gold)" stroke="#fff6cf" stroke-width="1.3"/>
<circle cy="6" r="6.5" fill="#4a2606"/><path d="M-3,8 h6 l2.5,13 h-11z" fill="#4a2606"/>
<path d="M-18,-4 h22" stroke="#fff" stroke-width="2.4" stroke-linecap="round" opacity=".75"/>
</g>
<g stroke="#fff6cf" stroke-linecap="round" stroke-width="2.4">${repeat(7, (i) => { const a = (-165 + i * 25) * Math.PI / 180; return `<path d="M${(152 + Math.cos(a) * 34).toFixed(1)},${(176 + Math.sin(a) * 40).toFixed(1)} L${(152 + Math.cos(a) * (40 + (i % 2) * 5)).toFixed(1)},${(176 + Math.sin(a) * (47 + (i % 2) * 6)).toFixed(1)}" opacity="${i % 2 ? 0.5 : 0.9}"/>`; })}</g>
</g>`;
};
