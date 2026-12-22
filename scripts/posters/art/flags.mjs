/** Flags: the French tricolour snapping in the wind on a brass pole, in front of a sea of silk in flag colours. */
export default ({ rnd, repeat }) => {
  const W = 198, H = 132, f = (v) => v.toFixed(1), N = 12;
  const wv = (x) => (3 + 15 * (x / W)) * Math.sin((x / W) * 10.4 - 0.4) - x * 0.08;
  const band = (xa, xb, grow = 0) => { let top = "", bot = ""; for (let i = 0; i <= N; i++) { const x = xa + ((xb - xa) * i) / N, y = wv(x); if (x < 0.5 && grow) continue; top += `${top ? "L" : "M"}${f(x)},${f(y - grow)}`; bot = `L${f(x)},${f(y + H + grow)}` + bot; } return top + bot + "Z"; };
  const slope = (x) => wv(x + 4) - wv(x - 4);
  const shade = repeat(17, (i) => { const x = (W * i) / 16, s = slope(x), o = Math.min(0.55, Math.abs(s) * 0.075); return `<stop offset="${(i / 16).toFixed(3)}" stop-color="${s > 0 ? "#00061c" : "#fff"}" stop-opacity="${o.toFixed(2)}"/>`; });
  const c = ["#d62839", "#e8b06a", "#1d3f8f", "#f2b632", "#2a9d5c", "#1b8a9a", "#d62839", "#123072", "#f2b632"];
  const edge = (dy) => { let d = ""; for (let i = 0; i <= N; i++) { const x = (W * i) / N; d += `${i ? "L" : "M"}${f(x)},${f(wv(x) + dy)}`; } return d; };
  return `<defs>
<linearGradient id="flags-silk" x1="0" y1="0" x2="1" y2="0">${repeat(9, (i) => `<stop offset="${(i / 8).toFixed(3)}" stop-color="${i % 2 ? "#fff" : "#00041a"}" stop-opacity="${i % 2 ? 0.06 : 0.55}"/>`)}</linearGradient>
<radialGradient id="flags-dusk" cx="52%" cy="42%" r="80%"><stop offset="0" stop-color="#1a2a6c" stop-opacity=".4"/><stop offset=".5" stop-color="#0a1238" stop-opacity=".6"/><stop offset="1" stop-color="#03061a" stop-opacity=".92"/></radialGradient>
<radialGradient id="flags-halo" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#ffe9b0" stop-opacity=".3"/><stop offset=".5" stop-color="#ffcf70" stop-opacity=".1"/><stop offset="1" stop-color="#ffcf70" stop-opacity="0"/></radialGradient>
<linearGradient id="flags-fold" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="${W}" y2="0">${shade}</linearGradient>
<linearGradient id="flags-top" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="${H}"><stop offset="0" stop-color="#fff" stop-opacity=".2"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000a2a" stop-opacity=".3"/></linearGradient>
<linearGradient id="flags-brass" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#8a5a1c"/><stop offset=".3" stop-color="#fff2c0"/><stop offset=".55" stop-color="#e0a83e"/><stop offset="1" stop-color="#5a3410"/></linearGradient>
<radialGradient id="flags-ball" cx="34%" cy="30%" r="75%"><stop offset="0" stop-color="#fffbe0"/><stop offset=".45" stop-color="#f3c04e"/><stop offset="1" stop-color="#7a4a12"/></radialGradient>
<filter id="flags-blur" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="9"/></filter>
</defs>
<g id="flags-bg">
<rect width="300" height="400" fill="#101c44"/>
<g transform="rotate(-24 150 200)">${repeat(9, (i) => { const y = -60 + i * 60; return `<path d="M-140,${y} C-40,${y - 40} 60,${y + 40} 160,${y} S360,${y - 40} 460,${y} V${y + 70} C360,${y + 30} 260,${y + 110} 160,${y + 70} S-40,${y + 30} -140,${y + 70}Z" fill="${c[i]}"/>`; })}
<rect x="-140" y="-120" width="600" height="640" fill="url(#flags-silk)"/>
<g fill="none" stroke="#fff" stroke-width="1.2" opacity=".22">${repeat(9, (i) => { const y = -59 + i * 60; return `<path d="M-140,${y} C-40,${y - 40} 60,${y + 40} 160,${y} S360,${y - 40} 460,${y}"/>`; })}</g></g>
<rect width="300" height="400" fill="url(#flags-dusk)"/>
${repeat(24, () => `<circle cx="${(rnd() * 300).toFixed(0)}" cy="${(rnd() * 400).toFixed(0)}" r="${(rnd() * 1.2 + 0.3).toFixed(1)}" fill="#fff6dc" opacity="${(rnd() * 0.45 + 0.12).toFixed(2)}"/>`)}
</g>
<g id="flags-mid">
<circle cx="158" cy="170" r="150" fill="url(#flags-halo)"/>
<g stroke="#fff" stroke-linecap="round" opacity=".3">${repeat(9, (i) => { const y = 52 + i * 27 + rnd() * 10, x = -10 + rnd() * 60, l = 40 + rnd() * 70; return `<path d="M${f(x)},${f(y)} q${f(l / 2)},${f(-6 + rnd() * 4)} ${f(l)},${f(-14 + rnd() * 6)}" fill="none" stroke-width="${f(0.8 + rnd() * 1.2)}" opacity="${f(0.3 + rnd() * 0.6)}"/>`; })}</g>
<g transform="translate(70 118) rotate(-7)"><path d="${band(0, W)}" fill="#020516" opacity=".6" filter="url(#flags-blur)" transform="translate(12 22)"/></g>
</g>
<g id="flags-hero">
<g transform="rotate(3 62 200)"><rect x="56" y="62" width="9" height="350" rx="4" fill="url(#flags-brass)"/><path d="M53,76 h15 v6 h-15Z M53,246 h15 v6 h-15Z" fill="url(#flags-brass)" stroke="#4a2a0c" stroke-width=".8"/>
<circle cx="60.5" cy="52" r="12" fill="url(#flags-ball)" stroke="#5a3410" stroke-width="1"/><circle cx="56.5" cy="47.5" r="3.2" fill="#fff" opacity=".9"/></g>
<g transform="translate(62 100) rotate(-7)">
<path d="${band(0, W, 1.6)}" fill="#fff" opacity=".35"/>
<path d="${band(0, W / 3)}" fill="#002395"/><path d="${band(W / 3, (W * 2) / 3)}" fill="#fff"/><path d="${band((W * 2) / 3, W)}" fill="#ED2939"/>
<path d="${band(0, W)}" fill="url(#flags-fold)"/><path d="${band(0, W)}" fill="url(#flags-top)"/>
<path d="${edge(1.2)}" fill="none" stroke="#fff" stroke-width="1.6" stroke-linecap="round" opacity=".7"/>
<path d="${edge(H - 1)}" fill="none" stroke="#00061c" stroke-width="2" opacity=".35"/>
<path d="M-1,4 v${H - 8}" stroke="#fff8dc" stroke-width="3" stroke-linecap="round" opacity=".8"/>
</g>
${repeat(7, (i) => { const x = 232 + rnd() * 50, y = 70 + i * 26 + rnd() * 12, l = 8 + rnd() * 14; return `<path d="M${f(x)},${f(y)} l${f(l)},${f(-l * 0.22)}" stroke="#fff" stroke-width="${f(1 + rnd() * 1.4)}" stroke-linecap="round" opacity="${f(0.35 + rnd() * 0.5)}"/>`; })}
${repeat(9, (i) => { const x = 30 + rnd() * 250, y = 36 + rnd() * 250, r = 1.6 + rnd() * 2.6; return `<rect x="${f(x)}" y="${f(y)}" width="${f(r * 2)}" height="${f(r)}" rx=".6" fill="${["#ffd76a", "#fff", "#ff6b7a", "#7fb0ff"][i % 4]}" opacity="${f(0.5 + rnd() * 0.5)}" transform="rotate(${(rnd() * 180).toFixed(0)} ${f(x)} ${f(y)})"/>`; })}
<g fill="#fff"><path d="M250,58 l2.5,7 7,2.5 -7,2.5 -2.5,7 -2.5,-7 -7,-2.5 7,-2.5Z" opacity=".9"/><path d="M36,150 l1.800,5 5,1.800 -5,1.800 -1.800,5 -1.800,-5 -5,-1.800 5,-1.800Z" opacity=".7"/></g>
</g>`;
};
