/** Pop: glossy pink and blue target bubbles drifting up, the middle one bursting under a tap into droplets and shards of film. */
export default ({ rnd, repeat }) => {
  const bub = (x, y, r, t, o = 1) => `<g transform="translate(${x} ${y})" opacity="${o}"><circle r="${r}" fill="url(#pop-${t})"/><circle r="${r}" fill="url(#pop-rim)"/>
<g fill="none" stroke="#fff"><circle r="${(r * 0.56).toFixed(1)}" stroke-width="${(r * 0.05).toFixed(1)}" opacity=".22"/><circle r="${(r * 0.3).toFixed(1)}" stroke-width="${(r * 0.05).toFixed(1)}" opacity=".3"/><circle r="${r - 0.7}" stroke-width="1.4" opacity=".65"/>
<path d="M${(-r * 0.8).toFixed(1)},${(-r * 0.26).toFixed(1)} A${(r * 0.84).toFixed(1)},${(r * 0.84).toFixed(1)} 0 0 1 ${(-r * 0.2).toFixed(1)},${(-r * 0.82).toFixed(1)}" stroke-width="${(r * 0.09).toFixed(1)}" stroke-linecap="round" opacity=".9"/>
<path d="M${(r * 0.74).toFixed(1)},${(r * 0.36).toFixed(1)} A${(r * 0.82).toFixed(1)},${(r * 0.82).toFixed(1)} 0 0 1 ${(r * 0.3).toFixed(1)},${(r * 0.76).toFixed(1)}" stroke-width="${(r * 0.05).toFixed(1)}" stroke-linecap="round" opacity=".5"/></g>
<circle r="${(r * 0.08).toFixed(1)}" fill="#fff" opacity=".5"/><ellipse cx="${(-r * 0.4).toFixed(1)}" cy="${(-r * 0.46).toFixed(1)}" rx="${(r * 0.2).toFixed(1)}" ry="${(r * 0.11).toFixed(1)}" fill="#fff" opacity=".9" transform="rotate(-38 ${(-r * 0.4).toFixed(1)} ${(-r * 0.46).toFixed(1)})"/></g>`;
  const g = (id, a, b, c) => `<radialGradient id="pop-${id}" cx="38%" cy="32%" r="72%"><stop offset="0" stop-color="${a}" stop-opacity=".2"/><stop offset=".55" stop-color="${b}" stop-opacity=".5"/><stop offset="1" stop-color="${c}" stop-opacity=".9"/></radialGradient>`;
  const C = [156, 180];
  const pol = (a, r) => `${(C[0] + Math.cos(a) * r).toFixed(1)},${(C[1] + Math.sin(a) * r).toFixed(1)}`;
  return `<defs>
<radialGradient id="pop-sky" cx="36%" cy="24%" r="95%"><stop offset="0" stop-color="#3f5ee0"/><stop offset=".45" stop-color="#1b2a96"/><stop offset="1" stop-color="#070826"/></radialGradient>
${g("a", "#ffd4ec", "#ff7fc0", "#e0338c")}${g("b", "#d6f4ff", "#6fc8ff", "#2b84f0")}
<radialGradient id="pop-rim" cx="50%" cy="50%" r="50%"><stop offset=".72" stop-color="#fff" stop-opacity="0"/><stop offset=".95" stop-color="#fff" stop-opacity=".4"/><stop offset="1" stop-color="#fff" stop-opacity=".1"/></radialGradient>
<radialGradient id="pop-flash" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#fff"/><stop offset=".3" stop-color="#ffe6f4" stop-opacity=".85"/><stop offset=".65" stop-color="#ff7fc0" stop-opacity=".3"/><stop offset="1" stop-color="#ff7fc0" stop-opacity="0"/></radialGradient>
<linearGradient id="pop-beam" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#cfe0ff" stop-opacity=".3"/><stop offset=".7" stop-color="#cfe0ff" stop-opacity="0"/></linearGradient>
<filter id="pop-blur" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="5"/></filter>
</defs>
<g id="pop-bg">
<rect width="300" height="400" fill="url(#pop-sky)"/>
<path d="M0,0 L90,0 L300,330 L300,400 L210,400Z" fill="url(#pop-beam)"/><path d="M0,40 L0,110 L170,400 L250,400Z" fill="url(#pop-beam)" opacity=".5"/>
<g filter="url(#pop-blur)">${repeat(9, (i) => `<circle cx="${(rnd() * 300).toFixed(0)}" cy="${(rnd() * 400).toFixed(0)}" r="${(10 + rnd() * 20).toFixed(0)}" fill="${i % 2 ? "#ff7fc0" : "#7fd0ff"}" opacity="${(0.1 + rnd() * 0.14).toFixed(2)}"/>`)}</g>
<g stroke="#cfe0ff" stroke-linecap="round">${repeat(14, () => `<path d="M${(rnd() * 300).toFixed(0)},${(rnd() * 380 + 20).toFixed(0)} v${(10 + rnd() * 34).toFixed(0)}" stroke-width="${(rnd() * 1.2 + 0.4).toFixed(1)}" opacity="${(rnd() * 0.16 + 0.05).toFixed(2)}"/>`)}</g>
${repeat(16, () => `<circle cx="${(rnd() * 300).toFixed(0)}" cy="${(rnd() * 400).toFixed(0)}" r="${(rnd() * 1.3 + 0.3).toFixed(1)}" fill="#e6efff" opacity="${(rnd() * 0.5 + 0.1).toFixed(2)}"/>`)}
</g>
<g id="pop-mid">
${bub(150, 50, 21, "b", 0.75)}${bub(40, 204, 18, "b", 0.7)}${bub(262, 146, 15, "a", 0.75)}${bub(264, 322, 24, "a", 0.7)}${bub(152, 318, 27, "b", 0.7)}
${bub(216, 88, 38, "b")}${bub(80, 270, 42, "a")}
</g>
<g id="pop-hero">
${bub(84, 122, 56, "a")}${bub(226, 236, 60, "b")}
<circle cx="${C[0]}" cy="${C[1]}" r="74" fill="url(#pop-flash)"/>
<circle cx="${C[0]}" cy="${C[1]}" r="50" fill="none" stroke="#fff" stroke-width="1.4" stroke-dasharray="3 9" opacity=".55"/>
<g fill="none" stroke-linecap="round">${repeat(7, (i) => { const a = i * 0.898 + 0.2, rr = 37 + (i % 3) * 5; return `<path d="M${pol(a, rr)} A${rr},${rr} 0 0 1 ${pol(a + 0.5, rr)}" stroke="${i % 2 ? "#ffd4ec" : "#fff"}" stroke-width="${i % 2 ? 4 : 2.6}" opacity="${i % 2 ? 0.9 : 0.75}"/>`; })}</g>
<g stroke="#fff" stroke-linecap="round">${repeat(12, (i) => { const a = i * 0.5236 + 0.13, l = i % 2 ? 20 : 11; return `<path d="M${pol(a, 51)} L${pol(a, 51 + l)}" stroke-width="${i % 2 ? 3.4 : 2}" opacity="${i % 2 ? 1 : 0.7}"/>`; })}</g>
<g fill="#ffe1f1">${repeat(16, (i) => { const a = i * 0.3927 + rnd() * 0.3, rr = 46 + rnd() * 44; return `<circle cx="${pol(a, rr).split(",")[0]}" cy="${pol(a, rr).split(",")[1]}" r="${(rnd() * 2.6 + 1).toFixed(1)}" opacity="${(rnd() * 0.5 + 0.5).toFixed(2)}"/>`; })}</g>
<path d="M${C[0]},${C[1] - 26} l5,21 l21,5 l-21,5 l-5,21 l-5,-21 l-21,-5 l21,-5Z" fill="#fff"/>
<circle cx="${C[0]}" cy="${C[1]}" r="15" fill="none" stroke="#fff" stroke-width="2" opacity=".8"/>
<g fill="#fff"><path d="M246,150 l2,7 l7,2 l-7,2 l-2,7 l-2,-7 l-7,-2 l7,-2Z" opacity=".85"/><path d="M52,60 l2,7 l7,2 l-7,2 l-2,7 l-2,-7 l-7,-2 l7,-2Z" opacity=".7"/></g>
</g>`;
};
