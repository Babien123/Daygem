/** Ballpark: two city pins on a glass globe, a bright crow-flies arc leaping between them. */
export default ({ rnd, repeat }) => {
  const cx = 150, cy = 192, R = 104, tilt = 0.44, rot = -0.1, rad = Math.PI / 180;
  const V = (lat, lon) => [Math.cos(lat * rad) * Math.sin(lon * rad + rot), Math.sin(lat * rad), Math.cos(lat * rad) * Math.cos(lon * rad + rot)];
  const proj = ([x, y, z], k = 1) => [cx + x * R * k, cy - (y * Math.cos(tilt) - z * Math.sin(tilt)) * R * k, y * Math.sin(tilt) + z * Math.cos(tilt)];
  const line = (f, n) => { let d = "", pen = false; for (let i = 0; i <= n; i++) { const [x, y, z] = proj(f(i / n)); if (z > 0.03) { d += (pen ? "L" : "M") + x.toFixed(0) + "," + y.toFixed(0); pen = true; } else pen = false; } return d; };
  const mer = repeat(12, (i) => line((t) => V(-90 + t * 180, i * 30 - 180), 14));
  const par = repeat(7, (i) => line((t) => V(-40 + i * 20, t * 360 - 180), 28));
  const A = V(-8, -50), B = V(22, 56);
  const om = Math.acos(A[0] * B[0] + A[1] * B[1] + A[2] * B[2]);
  const sl = (t) => A.map((a, i) => (Math.sin((1 - t) * om) * a + Math.sin(t * om) * B[i]) / Math.sin(om));
  const [ax, ay] = proj(A), [bx, by] = proj(B);
  const arcPts = Array.from({ length: 25 }, (_, i) => { const t = i / 24, u = 1 - t; return [u * u * ax + 2 * u * t * 146 + t * t * bx, u * u * ay + 2 * u * t * 44 + t * t * by]; });
  const arc = arcPts.map(([x, y], i) => (i ? "L" : "M") + x.toFixed(1) + "," + y.toFixed(1)).join("");
  const track = line(sl, 24);
  const pin = (x, y, g, s) => `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${s})">
<ellipse cx="2" cy="1" rx="11" ry="4" fill="#01060f" opacity=".55"/>
<circle r="20" fill="url(#ballpark-${g}h)"/>
<path d="M0,0 C-4,-11 -15,-18 -15,-31 A15,15 0 1 1 15,-31 C15,-18 4,-11 0,0Z" fill="#020812" opacity=".45" transform="translate(3 3)"/>
<path d="M0,0 C-4,-11 -15,-18 -15,-31 A15,15 0 1 1 15,-31 C15,-18 4,-11 0,0Z" fill="url(#ballpark-${g})"/>
<path d="M-11.5,-36 A12,12 0 0 1 2,-43" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".85"/>
<circle cy="-31" r="6" fill="#0a1830"/><circle cx="-1.5" cy="-32.5" r="2" fill="#fff" opacity=".7"/></g>`;
  const [mx, my] = arcPts[12];
  return `<defs>
<radialGradient id="ballpark-sky" cx="46%" cy="40%" r="90%"><stop offset="0" stop-color="#1f5fa8"/><stop offset=".45" stop-color="#0c2a5c"/><stop offset="1" stop-color="#030a1c"/></radialGradient>
<radialGradient id="ballpark-halo"><stop offset=".55" stop-color="#6fd8ff" stop-opacity=".5"/><stop offset=".72" stop-color="#3aa0ff" stop-opacity=".16"/><stop offset="1" stop-color="#3aa0ff" stop-opacity="0"/></radialGradient>
<radialGradient id="ballpark-globe" cx="32%" cy="24%" r="92%"><stop offset="0" stop-color="#54d6e8"/><stop offset=".35" stop-color="#1784b4"/><stop offset=".75" stop-color="#0a3a70"/><stop offset="1" stop-color="#041232"/></radialGradient>
<radialGradient id="ballpark-shade" cx="30%" cy="22%" r="85%"><stop offset=".5" stop-color="#020818" stop-opacity="0"/><stop offset="1" stop-color="#020818" stop-opacity=".7"/></radialGradient>
<linearGradient id="ballpark-a" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e9e2ff"/><stop offset=".4" stop-color="#a58cff"/><stop offset="1" stop-color="#4a2cc0"/></linearGradient>
<linearGradient id="ballpark-b" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff6d0"/><stop offset=".4" stop-color="#ffc24a"/><stop offset="1" stop-color="#c8641a"/></linearGradient>
<radialGradient id="ballpark-ah"><stop offset="0" stop-color="#b9a4ff" stop-opacity=".8"/><stop offset="1" stop-color="#b9a4ff" stop-opacity="0"/></radialGradient>
<radialGradient id="ballpark-bh"><stop offset="0" stop-color="#ffd884" stop-opacity=".8"/><stop offset="1" stop-color="#ffd884" stop-opacity="0"/></radialGradient>
<linearGradient id="ballpark-arc" gradientUnits="userSpaceOnUse" x1="${ax.toFixed(0)}" y1="0" x2="${bx.toFixed(0)}" y2="0"><stop offset="0" stop-color="#cdbfff"/><stop offset=".5" stop-color="#ffffff"/><stop offset="1" stop-color="#ffd36e"/></linearGradient>
<filter id="ballpark-blur" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="7"/></filter>
</defs>
<g id="ballpark-bg">
<rect width="300" height="400" fill="url(#ballpark-sky)"/>
<g fill="none" stroke="#9fd0ff" stroke-width=".7" opacity=".13">${repeat(6, (i) => `<circle cx="150" cy="192" r="${130 + i * 26}"/>`)}</g>
${repeat(32, () => `<circle cx="${(rnd() * 300).toFixed(0)}" cy="${(rnd() * 400).toFixed(0)}" r="${(rnd() * 1.1 + 0.3).toFixed(1)}" fill="#dff1ff" opacity="${(rnd() * 0.6 + 0.1).toFixed(2)}"/>`)}
</g>
<g id="ballpark-mid">
<ellipse cx="150" cy="338" rx="96" ry="12" fill="#01040c" opacity=".55"/>
<circle cx="${cx}" cy="${cy}" r="${R + 62}" fill="url(#ballpark-halo)"/>
<circle cx="${cx}" cy="${cy}" r="${R}" fill="url(#ballpark-globe)"/>
<path d="${mer}" fill="none" stroke="#bff3ff" stroke-width=".9" opacity=".34"/>
<path d="${par}" fill="none" stroke="#bff3ff" stroke-width=".9" opacity=".3"/>
<circle cx="${cx}" cy="${cy}" r="${R}" fill="url(#ballpark-shade)"/>
<ellipse cx="112" cy="128" rx="44" ry="24" fill="#fff" opacity=".13" transform="rotate(-38 112 128)"/>
<path d="M${cx - R * 0.985},${cy - R * 0.17} A${R},${R} 0 0 1 ${cx + R * 0.17},${cy - R * 0.985}" fill="none" stroke="#e8fbff" stroke-width="2" stroke-linecap="round" opacity=".75"/>
<circle cx="${cx}" cy="${cy}" r="${R}" fill="none" stroke="#7fdcff" stroke-width="1.2" opacity=".5"/>
</g>
<g id="ballpark-hero">
<path d="${track}" fill="none" stroke="#02101f" stroke-width="5" opacity=".4" stroke-linecap="round"/>
<path d="${track}" fill="none" stroke="#ffe9b0" stroke-width="1.5" stroke-dasharray="2 5" stroke-linecap="round" opacity=".7"/>
<path d="${arc}" fill="none" stroke="#ffd36e" stroke-width="14" stroke-linecap="round" opacity=".55" filter="url(#ballpark-blur)"/>
<path d="${arc}" fill="none" stroke="#fff3c9" stroke-width="9" stroke-linecap="round" opacity=".22"/>
<path d="${arc}" fill="none" stroke="url(#ballpark-arc)" stroke-width="4.5" stroke-linecap="round"/>
<path d="${arc}" fill="none" stroke="#fff" stroke-width="1.4" stroke-linecap="round" opacity=".9"/>
${repeat(9, (i) => { const [x, y] = arcPts[2 + i * 2.5 | 0]; return `<circle cx="${(x + rnd() * 16 - 8).toFixed(0)}" cy="${(y - 6 - rnd() * 16).toFixed(0)}" r="${(rnd() * 1.4 + 0.6).toFixed(1)}" fill="#fff1c2" opacity="${(rnd() * 0.5 + 0.4).toFixed(2)}"/>`; })}
${pin(ax, ay, "a", 1.15)}
${pin(bx, by, "b", 1.05)}
<g transform="translate(${mx.toFixed(0)} ${(my - 30).toFixed(0)})"><rect x="-34" y="-14" width="68" height="26" rx="13" fill="#061024" stroke="#ffd36e" stroke-width="1.5"/><rect x="-30" y="-11.5" width="60" height="9" rx="4.5" fill="#fff" opacity=".08"/>
<text x="0" y="5.5" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-weight="900" font-size="15" fill="#fff1c9">? km</text></g>
</g>`;
};
