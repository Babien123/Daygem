/** Codebreak: a peg board, the last guess scoring four greens as the lid slides off the hidden code. */
export default ({ rnd, repeat }) => {
  const C = { r: "#ff4f5e", o: "#ff9a2e", y: "#ffd83a", g: "#3ddc84", b: "#3f9bff", p: "#b06bff" };
  const ball = (x, y, r, c) => `<circle cx="${x + r * 0.12}" cy="${y + r * 0.28}" r="${r}" fill="#090308" opacity=".55"/><circle cx="${x}" cy="${y}" r="${r}" fill="${C[c]}"/><circle cx="${x}" cy="${y}" r="${r}" fill="url(#codebreak-shade)"/><ellipse cx="${(x - r * 0.34).toFixed(1)}" cy="${(y - r * 0.42).toFixed(1)}" rx="${(r * 0.36).toFixed(1)}" ry="${(r * 0.22).toFixed(1)}" fill="#fff" opacity=".85" transform="rotate(-32 ${(x - r * 0.34).toFixed(1)} ${(y - r * 0.42).toFixed(1)})"/>`;
  const fb = (x, y, ex, nr) => repeat(4, (j) => { const cx = x + (j % 2) * 17, cy = y + ((j / 2) | 0) * 17; return j < ex ? `<circle cx="${cx}" cy="${cy}" r="10" fill="#3ddc84" opacity=".28"/><circle cx="${cx}" cy="${cy}" r="6" fill="#7dffb4" stroke="#eafff2" stroke-width="1.2"/>` : j < ex + nr ? `<circle cx="${cx}" cy="${cy}" r="5.4" fill="none" stroke="#fff" stroke-width="2.2"/>` : `<circle cx="${cx}" cy="${cy}" r="5" fill="#12060e" stroke="#5a3348" stroke-width="1"/>`; });
  const xs = [62, 104, 146, 188];
  return `<defs>
<radialGradient id="codebreak-sky" cx="40%" cy="34%" r="95%"><stop offset="0" stop-color="#a8324a"/><stop offset=".45" stop-color="#4a1030"/><stop offset="1" stop-color="#0e030f"/></radialGradient>
<radialGradient id="codebreak-shade" cx="34%" cy="28%" r="78%"><stop offset="0" stop-color="#fff" stop-opacity=".55"/><stop offset=".45" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#1a0420" stop-opacity=".6"/></radialGradient>
<linearGradient id="codebreak-board" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#4a2440"/><stop offset=".5" stop-color="#2a1228"/><stop offset="1" stop-color="#140612"/></linearGradient>
<linearGradient id="codebreak-lid" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff0c0"/><stop offset=".3" stop-color="#f2b24a"/><stop offset="1" stop-color="#8a4410"/></linearGradient>
<radialGradient id="codebreak-halo" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#fff6c0" stop-opacity=".9"/><stop offset=".45" stop-color="#ffb84d" stop-opacity=".3"/><stop offset="1" stop-color="#ffb84d" stop-opacity="0"/></radialGradient>
<filter id="codebreak-blur" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="11"/></filter>
</defs>
<g id="codebreak-bg">
<rect width="300" height="400" fill="url(#codebreak-sky)"/>
<g fill="none" stroke="#ffc0c8" stroke-width="1">${repeat(7, (i) => `<circle cx="118" cy="96" r="${40 + i * 44}" opacity="${(0.13 - i * 0.015).toFixed(3)}"/>`)}</g>
${repeat(34, () => `<circle cx="${(rnd() * 300).toFixed(0)}" cy="${(rnd() * 400).toFixed(0)}" r="${(rnd() * 1.3 + 0.3).toFixed(1)}" fill="#ffe3da" opacity="${(rnd() * 0.45 + 0.08).toFixed(2)}"/>`)}
</g>
<g id="codebreak-mid" transform="rotate(-8 150 180)">
<rect x="30" y="52" width="246" height="268" rx="26" fill="#060108" opacity=".7" filter="url(#codebreak-blur)"/>
<rect x="26" y="34" width="248" height="268" rx="24" fill="#0c040c"/>
<rect x="26" y="28" width="248" height="268" rx="24" fill="url(#codebreak-board)" stroke="#8a5a7a" stroke-width="1.4"/>
<path d="M27,60 v-8 a23,23 0 0 1 23,-23 h170" fill="none" stroke="#ffd9e6" stroke-width="1.6" stroke-linecap="round" opacity=".7"/>
<rect x="38" y="42" width="224" height="72" rx="18" fill="#0a030a" stroke="#f2b24a" stroke-opacity=".6" stroke-width="1.4"/>
${[136, 196, 256].map((y, i) => `<rect x="38" y="${y - 25}" width="224" height="50" rx="16" fill="#1a0a1a" opacity="${i === 2 ? 0.5 : 0.9}" stroke="#fff" stroke-opacity=".08"/>`).join("")}
${repeat(4, (i) => `<circle cx="${xs[i]}" cy="256" r="14" fill="#0c040c" stroke="#5a3348" stroke-width="1.2" opacity=".8"/>`)}
<circle cx="88" cy="78" r="78" fill="url(#codebreak-halo)"/>
</g>
<g id="codebreak-hero" transform="rotate(-8 150 180)">
${ball(70, 78, 23, "b")}${ball(122, 78, 23, "g")}${ball(174, 78, 23, "r")}
${["p", "y", "b", "r"].map((c, i) => ball(xs[i], 136, 17, c)).join("")}${fb(222, 127.5, 1, 1)}
<rect x="40" y="172" width="220" height="48" rx="15" fill="#3ddc84" opacity=".16"/><rect x="40" y="172" width="220" height="48" rx="15" fill="none" stroke="#7dffb4" stroke-width="1.6" opacity=".8"/>
${["b", "g", "r", "o"].map((c, i) => ball(xs[i], 196, 17, c)).join("")}${fb(222, 187.5, 4, 0)}
<g stroke="#ffe9b0" stroke-linecap="round" opacity=".6">${repeat(5, (i) => `<path d="M${112 + i * 9},${50 + i * 14} h${26 - (i % 2) * 8}" stroke-width="${i % 2 ? 1.4 : 2.4}"/>`)}</g>
<g transform="rotate(5 220 78)"><rect x="152" y="46" width="130" height="72" rx="18" fill="#0a030a" opacity=".5"/>
<rect x="148" y="40" width="130" height="72" rx="18" fill="url(#codebreak-lid)" stroke="#fff3cf" stroke-width="1.6"/>
<rect x="156" y="48" width="114" height="56" rx="12" fill="none" stroke="#7a3a0c" stroke-width="1.4" opacity=".6"/>
<circle cx="213" cy="70" r="9" fill="#3a1606"/><path d="M209,74 h8 l3,18 h-14Z" fill="#3a1606"/>
<path d="M152,62 a18,18 0 0 1 14,-20 h70" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".8"/></g>
${repeat(12, () => `<circle cx="${(30 + rnd() * 150).toFixed(0)}" cy="${(20 + rnd() * 110).toFixed(0)}" r="${(rnd() * 1.7 + 0.6).toFixed(1)}" fill="#fff3c0" opacity="${(rnd() * 0.6 + 0.35).toFixed(2)}"/>`)}
</g>`;
};
