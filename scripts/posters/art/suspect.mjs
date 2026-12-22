/** Suspect: a dim crowd of lookalikes, and the one in the red coat and top hat caught in the spotlight. */
export default ({ rnd, repeat }) => {
  const COAT = { blue: ["#5b9cf0", "#3b74c4"], green: ["#4fc283", "#2f9862"], yellow: ["#f2c94c", "#c99f2a"], white: ["#ecebf3", "#b9b8c6"], red: ["#e5675f", "#b9463f"] };
  const SKIN = ["#f1c9a5", "#c98f62", "#8a5a3b"];
  const hat = (h, hero) => h === "cap" ? `<path d="M12.6 16.2 Q12.8 9.6 20 9.6 Q27.2 9.6 27.4 16.2 Z M25 15.6 L33.5 16.4 Q33 17.8 25 17.4 Z" fill="#30303a"/>`
    : h === "beanie" ? `<path d="M12.4 16.4 Q12.4 8.4 20 8.4 Q27.6 8.4 27.6 16.4 Z" fill="#d6618f"/><circle cx="20" cy="7.6" r="2.4" fill="#f3b2cb"/>`
    : h === "tophat" ? `<rect x="14" y="1.5" width="12" height="11" rx="1" fill="${hero ? "url(#suspect-hat)" : "#1b1b22"}"/><rect x="14" y="9.2" width="12" height="2.2" fill="${hero ? "#ffd05a" : "#7d6ce8"}"/><rect x="10.5" y="12" width="19" height="2.8" rx="1.4" fill="${hero ? "url(#suspect-hat)" : "#1b1b22"}"/>`
    : `<path d="M12.9 17.8 Q13 10.6 20 10.6 Q27 10.6 27.1 17.8 Q24.5 13.6 20 14.2 Q15.4 13.6 12.9 17.8 Z" fill="#2a1f1a"/>`;
  const fig = (x, y, s, coat, h, glasses, skin) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M9 54 L9 37 Q9 28.5 20 28.5 Q31 28.5 31 37 L31 54 Z" fill="${COAT[coat][0]}"/><path d="M20 29 V54 M16 29.2 L20 33.5 L24 29.2" fill="none" stroke="${COAT[coat][1]}" stroke-width="1.2"/><rect x="17.5" y="24" width="5" height="5" fill="${SKIN[skin]}"/><circle cx="20" cy="18.5" r="7.2" fill="${SKIN[skin]}"/>${hat(h)}${glasses ? `<path d="M14.3 19.2 a2.5 2.5 0 1 0 5 0 a2.5 2.5 0 1 0 -5 0 M20.7 19.2 a2.5 2.5 0 1 0 5 0 a2.5 2.5 0 1 0 -5 0" fill="none" stroke="#111116" stroke-width="1.3"/>` : ""}</g>`;
  const coats = ["blue", "green", "yellow", "white", "blue", "red", "green", "white", "yellow", "blue"], hats = ["cap", "beanie", "none", "tophat", "none", "cap", "tophat", "beanie", "cap", "none"];
  const row = (n, y, s, x0, dx, k) => repeat(n, (i) => fig(x0 + i * dx, y, s, coats[(i + k) % 10], hats[(i * 3 + k) % 10], (i + k) % 3 === 0, (i + k) % 3));
  return `<defs>
<radialGradient id="suspect-sky" cx="50%" cy="40%" r="90%"><stop offset="0" stop-color="#3c5a8c"/><stop offset=".45" stop-color="#1c2b55"/><stop offset="1" stop-color="#070a1c"/></radialGradient>
<linearGradient id="suspect-cone" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff3c2" stop-opacity=".5"/><stop offset="1" stop-color="#fff3c2" stop-opacity=".03"/></linearGradient>
<radialGradient id="suspect-pool" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#ffe9a0" stop-opacity=".9"/><stop offset=".6" stop-color="#ffcf52" stop-opacity=".3"/><stop offset="1" stop-color="#ffcf52" stop-opacity="0"/></radialGradient>
<linearGradient id="suspect-coat" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ff9a80"/><stop offset=".4" stop-color="#ef4444"/><stop offset="1" stop-color="#8f1626"/></linearGradient>
<linearGradient id="suspect-hat" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#4a4a66"/><stop offset=".4" stop-color="#1e1e2c"/><stop offset="1" stop-color="#0a0a12"/></linearGradient>
<radialGradient id="suspect-skin" cx="35%" cy="30%" r="80%"><stop offset="0" stop-color="#ffe2c4"/><stop offset="1" stop-color="#d99a6c"/></radialGradient>
<filter id="suspect-blur" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="7"/></filter>
</defs>
<g id="suspect-bg">
<rect width="300" height="400" fill="url(#suspect-sky)"/>
${repeat(14, () => `<circle cx="${(rnd() * 300).toFixed(0)}" cy="${(rnd() * 400).toFixed(0)}" r="${(rnd() * 1.2 + 0.3).toFixed(1)}" fill="#dfe8ff" opacity="${(rnd() * 0.4 + 0.1).toFixed(2)}"/>`)}
<g opacity=".8">${row(5, 18, 1.6, -6, 62, 0)}</g>
<rect width="300" height="400" fill="#0c1430" opacity=".5"/>
</g>
<g id="suspect-mid">
${row(5, 70, 1.9, -30, 74, 3)}
<rect width="300" height="400" fill="#0c1430" opacity=".42"/>
${fig(-42, 158, 3.2, "blue", "cap", true, 1)}${fig(218, 150, 3.2, "green", "beanie", false, 2)}
<rect width="300" height="400" fill="#0c1430" opacity=".3"/>
<path d="M112,-10 L188,-10 L268,286 L32,286 Z" fill="url(#suspect-cone)" opacity=".5"/><path d="M126,-10 L174,-10 L236,286 L64,286 Z" fill="url(#suspect-cone)" opacity=".7"/><circle cx="150" cy="170" r="130" fill="url(#suspect-pool)" opacity=".45"/>
<ellipse cx="150" cy="286" rx="112" ry="20" fill="url(#suspect-pool)"/>
</g>
<g id="suspect-hero">
<ellipse cx="152" cy="287" rx="62" ry="9" fill="#060818" opacity=".7"/>
<g transform="translate(74 62) scale(3.8)">
<path d="M9 60 L9 37 Q9 28.5 20 28.5 Q31 28.5 31 37 L31 60 Z" fill="#060818" opacity=".5" filter="url(#suspect-blur)" transform="translate(2 1)"/>
<path d="M9 60 L9 37 Q9 28.5 20 28.5 Q31 28.5 31 37 L31 60 Z" fill="url(#suspect-coat)"/>
<path d="M20 34 V60" stroke="#7a1020" stroke-width=".9"/>
<path d="M15.5 29.3 L20 34.5 L24.5 29.3 L22 28.6 L20 31 L18 28.6 Z" fill="#7a1020"/>
<path d="M9 38 Q9 33 12 31.5 L13.6 56 Q11 57 9 56 Z M31 38 Q31 33 28 31.5 L26.4 56 Q29 57 31 56 Z" fill="#a81c2c"/><circle cx="11.2" cy="57.6" r="2.1" fill="#c98f62"/><circle cx="28.8" cy="57.6" r="2.1" fill="#a8744c"/>
<circle cx="22" cy="39" r=".9" fill="#ffd05a"/><circle cx="22" cy="44" r=".9" fill="#ffd05a"/><circle cx="22" cy="49" r=".9" fill="#ffd05a"/>
<path d="M10 52 V37.5 Q10 30.6 16 29.6" fill="none" stroke="#fff" stroke-width=".7" stroke-linecap="round" opacity=".75"/>
<rect x="17.5" y="24" width="5" height="5.4" fill="#c98f62"/>
<circle cx="20" cy="18.5" r="7.2" fill="url(#suspect-skin)"/>
${hat("tophat", true)}
<path d="M14.6 2.2 V8.6" stroke="#fff" stroke-width=".6" stroke-linecap="round" opacity=".7"/><path d="M11.6 12.7 h8" stroke="#fff" stroke-width=".5" stroke-linecap="round" opacity=".7"/>
</g>
<g fill="none" stroke="#7dffb8" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M84,78 V58 H104 M196,58 H216 V78 M216,246 V266 H196 M104,266 H84 V246"/></g>
<g fill="none" stroke="#eafff2" stroke-width="1" stroke-linecap="round" stroke-linejoin="round" opacity=".9"><path d="M84,78 V58 H104 M196,58 H216 V78 M216,246 V266 H196 M104,266 H84 V246"/></g>
${repeat(10, () => `<circle cx="${(70 + rnd() * 160).toFixed(0)}" cy="${(20 + rnd() * 240).toFixed(0)}" r="${(rnd() * 1.6 + 0.6).toFixed(1)}" fill="#fff6d6" opacity="${(rnd() * 0.5 + 0.3).toFixed(2)}"/>`)}
</g>`;
};
