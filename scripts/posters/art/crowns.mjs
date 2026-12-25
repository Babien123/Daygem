/** Crowns: a heavy gold crown hovering over its square on a board of coloured regions. */
export default ({ rnd, repeat }) => {
  const A = 25, B = 14.5, OX = 150, OY = 158;
  const P = (u, v, z = 0) => `${(OX + (u - v) * A).toFixed(1)},${(OY + (u + v) * B - z).toFixed(1)}`;
  const quad = (u0, v0, u1, v1) => `M${P(u0, v0)} L${P(u1, v0)} L${P(u1, v1)} L${P(u0, v1)}Z`;
  const map = ["AAAAA", "CAAAE", "CCDDE", "CDDEE", "FFFFE"];
  const col = { A: "#b7a2ff", C: "#ff9d7a", D: "#6fe0cc", E: "#ffdc6e", F: "#7fb4ff" };
  const mini = [[3, 0], [0, 1], [4, 3], [1, 4]];
  const crown = "M88,186 L74,104 L113,146 L150,74 L187,146 L226,104 L212,186 Q150,210 88,186Z";
  return `<defs>
<radialGradient id="crowns-sky" cx="50%" cy="36%" r="88%"><stop offset="0" stop-color="#1fa585"/><stop offset=".45" stop-color="#0a5a55"/><stop offset="1" stop-color="#03181f"/></radialGradient>
<radialGradient id="crowns-halo" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#fff3b0" stop-opacity=".85"/><stop offset=".45" stop-color="#ffc94d" stop-opacity=".3"/><stop offset="1" stop-color="#ffc94d" stop-opacity="0"/></radialGradient>
<linearGradient id="crowns-gold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff8cf"/><stop offset=".3" stop-color="#ffd257"/><stop offset=".7" stop-color="#f09a1e"/><stop offset="1" stop-color="#a8500c"/></linearGradient>
<linearGradient id="crowns-band" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#ffe58a"/><stop offset=".5" stop-color="#e08a18"/><stop offset="1" stop-color="#7c3606"/></linearGradient>
<linearGradient id="crowns-shade" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".3"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#06202a" stop-opacity=".5"/></linearGradient>
<linearGradient id="crowns-beam" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff3b0" stop-opacity=".0"/><stop offset="1" stop-color="#fff3b0" stop-opacity=".55"/></linearGradient>
<radialGradient id="crowns-ruby" cx="35%" cy="30%" r="80%"><stop offset="0" stop-color="#ffd0dc"/><stop offset=".4" stop-color="#ff3f6c"/><stop offset="1" stop-color="#7a0a2c"/></radialGradient>
<radialGradient id="crowns-orb" cx="35%" cy="30%" r="80%"><stop offset="0" stop-color="#ffffff"/><stop offset=".4" stop-color="#ffe27a"/><stop offset="1" stop-color="#c26a10"/></radialGradient>
<filter id="crowns-blur" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="11"/></filter>
<path id="crowns-m" d="M-9,5 L-11,-7 L-5,-2 L0,-10 L5,-2 L11,-7 L9,5 Q0,8 -9,5Z"/>
</defs>
<g id="crowns-bg">
<rect width="300" height="400" fill="url(#crowns-sky)"/>
<g fill="#eafff4">${repeat(16, (i) => { const a = (i * 22.5 + 6) * Math.PI / 180, w = 0.05 + (i % 3) * 0.02; return `<path d="M150,130 L${(150 + Math.cos(a - w) * 420).toFixed(0)},${(130 + Math.sin(a - w) * 420).toFixed(0)} L${(150 + Math.cos(a + w) * 420).toFixed(0)},${(130 + Math.sin(a + w) * 420).toFixed(0)}Z" opacity="${(0.035 + (i % 2) * 0.03).toFixed(3)}"/>`; })}</g>
${repeat(30, () => `<circle cx="${(rnd() * 300).toFixed(0)}" cy="${(rnd() * 400).toFixed(0)}" r="${(rnd() * 1.3 + 0.3).toFixed(1)}" fill="#fff6c9" opacity="${(rnd() * 0.5 + 0.1).toFixed(2)}"/>`)}
</g>
<g id="crowns-mid">
<ellipse cx="150" cy="322" rx="130" ry="24" fill="#010a0e" opacity=".7" filter="url(#crowns-blur)"/>
<path d="M${P(0, 5)} L${P(5, 5)} L${P(5, 0)} l0,18 L${P(5, 5, -18)} L${P(0, 5, -18)}Z" fill="#06262c"/>
<path d="M${P(0, 5)} L${P(5, 5)} l0,18 L${P(0, 5, -18)}Z" fill="#12525a"/>
<path d="${quad(0, 0, 5, 5)}" fill="#062a30"/>
${repeat(25, (k) => { const u = k % 5, v = (k / 5) | 0; return `<path d="${quad(u + 0.04, v + 0.04, u + 0.96, v + 0.96)}" fill="${col[map[v][u]]}"/>`; })}
<path d="${quad(0, 0, 5, 5)}" fill="url(#crowns-shade)"/>
<path d="M${P(0, 5)} L${P(0, 0)} L${P(5, 0)}" fill="none" stroke="#fff" stroke-width="1.6" opacity=".75"/>
<path d="${quad(2.04, 2.04, 2.96, 2.96)}" fill="#fff" opacity=".6"/>
${mini.map(([u, v]) => `<g transform="translate(${P(u + 0.5, v + 0.5, 4)})"><ellipse cx="2" cy="9" rx="11" ry="4" fill="#07242a" opacity=".45"/><use href="#crowns-m" fill="url(#crowns-gold)" stroke="#6a3204" stroke-width="1"/></g>`).join("")}
<circle cx="150" cy="140" r="128" fill="url(#crowns-halo)"/>
<path d="M96,196 L204,196 L${P(3, 2)} L${P(3, 3)} L${P(2, 3)} L${P(2, 2)}Z" fill="url(#crowns-beam)" opacity=".7"/>
</g>
<g id="crowns-hero">
<ellipse cx="150" cy="232" rx="34" ry="11" fill="#052026" opacity=".55"/>
<path d="M98,176 L90,112 L120,150 L150,92 L180,150 L210,112 L202,176Z" fill="#8a4208"/>
<ellipse cx="150" cy="181" rx="61" ry="13" fill="#5e2a04"/>
<path d="${crown}" fill="url(#crowns-gold)" stroke="#7a3a06" stroke-width="1.6" stroke-linejoin="round"/>
<path d="M150,74 L187,146 L226,104 L212,186 Q180,200 150,203Z" fill="#7a3204" opacity=".28"/>
<path d="M88,186 Q150,210 212,186 L215,164 Q150,190 85,164Z" fill="url(#crowns-band)" stroke="#7a3a06" stroke-width="1.2"/>
<path d="M86,166 Q150,191 214,166" fill="none" stroke="#fff6c9" stroke-width="1.4" opacity=".8"/>
<path d="M76,108 L112,147 L149,77" fill="none" stroke="#fff" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round" opacity=".85"/>
<path d="M90,180 L78,112" stroke="#fff" stroke-width="1.6" opacity=".6"/>
<ellipse cx="150" cy="190" rx="11" ry="9" fill="url(#crowns-ruby)" stroke="#fff0c0" stroke-width="1.4"/>
<ellipse cx="112" cy="183" rx="6.5" ry="6" fill="#4fd8ff" stroke="#fff0c0" stroke-width="1.2"/><ellipse cx="188" cy="183" rx="6.5" ry="6" fill="#2a8fd0" stroke="#e0b060" stroke-width="1.2"/>
<circle cx="110" cy="181" r="1.8" fill="#fff"/><circle cx="146.500" cy="186" r="2.6" fill="#fff" opacity=".9"/>
${[[74, 104, 9], [150, 74, 11], [226, 104, 9], [113, 146, 5], [187, 146, 5]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="url(#crowns-orb)" stroke="#7a3a06" stroke-width="1.2"/><circle cx="${x - r * 0.3}" cy="${y - r * 0.35}" r="${(r * 0.28).toFixed(1)}" fill="#fff"/>`).join("")}
<path d="M150,36 L154,56 L174,60 L154,64 L150,84 L146,64 L126,60 L146,56Z" fill="#fff" opacity=".0"/>
<g fill="#fff">${[[60, 84, 9], [240, 70, 6], [232, 150, 5], [52, 158, 4]].map(([x, y, s]) => `<path d="M${x},${y - s} L${x + s * 0.22},${y - s * 0.22} L${x + s},${y} L${x + s * 0.22},${y + s * 0.22} L${x},${y + s} L${x - s * 0.22},${y + s * 0.22} L${x - s},${y} L${x - s * 0.22},${y - s * 0.22}Z" opacity=".9"/>`).join("")}</g>
${repeat(14, () => `<circle cx="${(50 + rnd() * 200).toFixed(0)}" cy="${(40 + rnd() * 190).toFixed(0)}" r="${(rnd() * 1.6 + 0.6).toFixed(1)}" fill="#fff3b0" opacity="${(rnd() * 0.6 + 0.3).toFixed(2)}"/>`)}
</g>`;
};
