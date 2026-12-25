/** Leapfrog: a pale stone frozen at the top of its hop over a dark stone, the landing square ringed. */
export default ({ rnd, repeat }) => {
  const f = (n) => n.toFixed(0);
  const Y = (z) => 62 + 420 / (z + 1.2), X = (c, z) => 150 + (c * 250) / (z + 1.2);
  const sq = (c, z) => `${f(X(c, z))},${f(Y(z))} ${f(X(c + 1, z))},${f(Y(z))} ${f(X(c + 1, z + 1))},${f(Y(z + 1))} ${f(X(c, z + 1))},${f(Y(z + 1))}`;
  const stone = (x, y, r, k, rot = 0) => `<g transform="translate(${f(x)} ${f(y)}) rotate(${rot}) scale(${(r / 40).toFixed(2)})"><ellipse cy="7" rx="40" ry="24" fill="url(#leapfrog-${k}s)"/><ellipse rx="40" ry="24" fill="url(#leapfrog-${k})"/><ellipse cx="-13" cy="-10" rx="14" ry="5.5" fill="#fff" opacity="${k === "y" ? 0.9 : 0.4}" transform="rotate(-18 -13 -10)"/><path d="M-36,8 A40,24 0 0 0 30,16" fill="none" stroke="${k === "y" ? "#fff" : "#9fb0e6"}" stroke-width="1.4" opacity=".5"/></g>`;
  const arc = "M56,208 C84,52 204,36 244,208";
  return `<defs>
<radialGradient id="leapfrog-sky" cx="56%" cy="28%" r="90%"><stop offset="0" stop-color="#d0409a"/><stop offset=".4" stop-color="#5a1880"/><stop offset="1" stop-color="#0c0420"/></radialGradient>
<linearGradient id="leapfrog-floor" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c060c8"/><stop offset=".3" stop-color="#5a2a98"/><stop offset="1" stop-color="#1c0c44"/></linearGradient>
<radialGradient id="leapfrog-y" cx="34%" cy="26%" r="80%"><stop offset="0" stop-color="#fff"/><stop offset=".55" stop-color="#f6ecd4"/><stop offset="1" stop-color="#bba67e"/></radialGradient>
<linearGradient id="leapfrog-ys" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#d9c8a0"/><stop offset="1" stop-color="#6c5a3c"/></linearGradient>
<radialGradient id="leapfrog-a" cx="34%" cy="26%" r="80%"><stop offset="0" stop-color="#7c8cc0"/><stop offset=".5" stop-color="#2a3054"/><stop offset="1" stop-color="#0e1024"/></radialGradient>
<linearGradient id="leapfrog-as" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#1c2040"/><stop offset="1" stop-color="#05050e"/></linearGradient>
<radialGradient id="leapfrog-halo" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#eafff2" stop-opacity=".9"/><stop offset=".4" stop-color="#7dffc0" stop-opacity=".35"/><stop offset="1" stop-color="#7dffc0" stop-opacity="0"/></radialGradient>
<filter id="leapfrog-blur" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="7"/></filter>
</defs>
<g id="leapfrog-bg">
<rect width="300" height="400" fill="url(#leapfrog-sky)"/>
<g fill="none" stroke="#ffc0ea" stroke-width="1">${repeat(6, (i) => `<circle cx="170" cy="110" r="${50 + i * 42}" opacity="${(0.22 - i * 0.032).toFixed(2)}"/>`)}</g>
${repeat(30, () => `<circle cx="${f(rnd() * 300)}" cy="${f(rnd() * 170)}" r="${(rnd() * 1.3 + 0.3).toFixed(1)}" fill="#ffe2f6" opacity="${(rnd() * 0.5 + 0.1).toFixed(2)}"/>`)}
<polygon points="0,${f(Y(5))} 300,${f(Y(5))} 300,400 0,400" fill="url(#leapfrog-floor)"/>
<g fill="#12062e" opacity=".62">${repeat(30, (i) => { const c = (i % 5) - 2.5, z = Math.floor(i / 5) - 1; return (i + Math.floor(i / 5)) % 2 ? `<polygon points="${sq(c, z)}"/>` : ""; })}</g>
<path d="M0,${f(Y(5))} H300" stroke="#ffd0f0" stroke-width="1.5" opacity=".7"/>
</g>
<g id="leapfrog-mid">
${[[-2.6, 4.8, "a"], [2.5, 4.5, "y"], [1.7, 3.5, "a"], [-2.4, 3.6, "y"]].map(([c, z, k]) => `<ellipse cx="${f(X(c, z) + 4)}" cy="${f(Y(z) + 5)}" rx="${f(104 / (z + 1.2))}" ry="${f(52 / (z + 1.2))}" fill="#08031a" opacity=".55"/>` + stone(X(c, z), Y(z) - 4, 92 / (z + 1.2), k)).join("")}
<ellipse cx="244" cy="222" rx="74" ry="40" fill="url(#leapfrog-halo)"/>
<ellipse cx="244" cy="222" rx="36" ry="19" fill="none" stroke="#d6ffe6" stroke-width="2.6" stroke-dasharray="7 5"/>
<ellipse cx="56" cy="222" rx="36" ry="19" fill="#08031a" opacity=".4"/>
<ellipse cx="154" cy="232" rx="52" ry="22" fill="#08031a" opacity=".7" filter="url(#leapfrog-blur)"/>
</g>
<g id="leapfrog-hero">
${stone(150, 216, 40, "a")}
<ellipse cx="150" cy="218" rx="48" ry="31" fill="none" stroke="#ff6a8a" stroke-width="2" opacity=".85"/>
<g fill="none" stroke-linecap="round"><path d="${arc}" stroke="#7dffc0" stroke-width="13" opacity=".16"/><path d="${arc}" stroke="#d6ffe6" stroke-width="3" stroke-dasharray="2 9"/></g>
${stone(80, 150, 34, "y", -40).replace("<g ", '<g opacity=".16" ')}${stone(110, 122, 37, "y", -26).replace("<g ", '<g opacity=".3" ')}
<ellipse cx="170" cy="112" rx="80" ry="64" fill="url(#leapfrog-halo)"/>
<ellipse cx="170" cy="112" rx="50" ry="34" fill="#fff3d0" opacity=".5" filter="url(#leapfrog-blur)"/>
${stone(170, 108, 46, "y", -8)}
<g stroke="#fff" stroke-linecap="round" stroke-width="1.8">${repeat(6, (i) => `<path d="M${f(70 + rnd() * 30)},${98 + i * 9} l${f(18 + rnd() * 20)},-${f(3 + i)}" opacity="${(0.3 + rnd() * 0.5).toFixed(1)}"/>`)}</g>
<g fill="#eafff2">${repeat(14, () => `<circle cx="${f(40 + rnd() * 230)}" cy="${f(30 + rnd() * 190)}" r="${(rnd() * 1.6 + 0.5).toFixed(1)}" opacity="${(0.4 + rnd() * 0.5).toFixed(1)}"/>`)}</g>
</g>`;
};
