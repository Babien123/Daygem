/** Twist: four jade corner boards of marbles; one corner lifts and swings a quarter turn, about to line up five pale marbles. */
export default ({ rnd, repeat }) => {
  const cx = 142, cy = 112, a = 20.5, b = 12.4;
  const f = (n) => n.toFixed(0);
  const Q = (x, y, z = 0) => [cx + (x - y) * a, cy + (x + y) * b - z];
  const P = (x, y, z = 0) => { const q = Q(x, y, z); return `${f(q[0])},${f(q[1])}`; };
  const marbles = { "0,1": "y", "1,1": "y", "2,1": "y", "0,2": "a", "2,0": "a", "1,3": "a", "2,4": "a", "1,4": "y", "0,5": "y", "4,4": "a", "3,5": "y", "5,3": "a", "4,3": "y", "3,1": "y", "4,1": "y", "5,2": "a", "4,0": "a" };
  const quad = (qx, qy, rot = 0, z = 0) => {
    const ox = qx * 3 + 1.5 + (qx ? 0.12 : -0.12), oy = qy * 3 + 1.5 + (qy ? 0.12 : -0.12), c = Math.cos(rot), s = Math.sin(rot);
    const T = (lx, ly, zz = z) => P(ox + lx * c - ly * s, oy + lx * s + ly * c, zz), TQ = (lx, ly) => Q(ox + lx * c - ly * s, oy + lx * s + ly * c, z);
    const top = (zz) => `${T(-1.5, -1.5, zz)} ${T(1.5, -1.5, zz)} ${T(1.5, 1.5, zz)} ${T(-1.5, 1.5, zz)}`;
    let o = `<polygon points="${top(z - 10)}" fill="#062c2c"/><polygon points="${top(z - 5)}" fill="#0a4440"/><polygon points="${top(z)}" fill="url(#twist-jade)" stroke="#d6fff0" stroke-width="1.2" stroke-opacity=".8"/>`;
    const cells = []; for (let i = 0; i < 9; i++) { const lx = (i % 3) - 1, ly = ((i / 3) | 0) - 1, [X, Y] = TQ(lx, ly); cells.push([X, Y, marbles[`${qx * 3 + lx + 1},${qy * 3 + ly + 1}`]]); }
    cells.sort((p, q) => p[1] - q[1]);
    o += `<g fill="#052220">${cells.map(([X, Y]) => `<ellipse cx="${f(X)}" cy="${f(Y)}" rx="8.8" ry="5.2"/>`).join("")}</g>`;
    o += cells.map(([X, Y, k]) => (k ? `<circle cx="${f(X)}" cy="${f(Y - 5)}" r="8.6" fill="url(#twist-${k})"/><circle cx="${f(X - 3)}" cy="${f(Y - 8.4)}" r="2.3" fill="#fff" opacity="${k === "y" ? 0.95 : 0.5}"/>` : "")).join("");
    return o;
  };
  const [rx, ry] = Q(4.62, 1.38, 24);
  const pt = (deg, k = 1) => [rx + Math.cos((deg * Math.PI) / 180) * 70 * k, ry + Math.sin((deg * Math.PI) / 180) * 43 * k];
  const arc = (d0, d1) => { const p0 = pt(d0), p1 = pt(d1); return `M${f(p0[0])},${f(p0[1])} A70,43 0 0 1 ${f(p1[0])},${f(p1[1])}`; };
  const tip = pt(38), tA = pt(24, 0.9), tB = pt(24, 1.12);
  return `<defs>
<radialGradient id="twist-sky" cx="56%" cy="40%" r="90%"><stop offset="0" stop-color="#8a2a7a"/><stop offset=".45" stop-color="#3a0f48"/><stop offset="1" stop-color="#0a0312"/></radialGradient>
<linearGradient id="twist-jade" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#7ff0c8"/><stop offset=".45" stop-color="#1fa88c"/><stop offset="1" stop-color="#0c5a58"/></linearGradient>
<radialGradient id="twist-y" cx="34%" cy="28%" r="78%"><stop offset="0" stop-color="#fff"/><stop offset=".55" stop-color="#f6ecd2"/><stop offset="1" stop-color="#a8946a"/></radialGradient>
<radialGradient id="twist-a" cx="34%" cy="28%" r="78%"><stop offset="0" stop-color="#8090c0"/><stop offset=".5" stop-color="#2a3054"/><stop offset="1" stop-color="#0a0c1c"/></radialGradient>
<linearGradient id="twist-gold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff6c0"/><stop offset=".5" stop-color="#ffc84a"/><stop offset="1" stop-color="#e08a1a"/></linearGradient>
<radialGradient id="twist-halo" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#fff0b0" stop-opacity=".85"/><stop offset=".45" stop-color="#ffb84a" stop-opacity=".3"/><stop offset="1" stop-color="#ffb84a" stop-opacity="0"/></radialGradient>
<filter id="twist-blur" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="9"/></filter>
</defs>
<g id="twist-bg">
<rect width="300" height="400" fill="url(#twist-sky)"/>
<g fill="none" stroke="#ffc0f0" stroke-width="1">${repeat(7, (i) => `<ellipse cx="${f(rx)}" cy="${f(ry + 10)}" rx="${50 + i * 40}" ry="${f((50 + i * 40) * 0.6)}" opacity="${(0.2 - i * 0.026).toFixed(2)}" stroke-dasharray="${i % 2 ? "3 9" : "none"}"/>`)}</g>
${repeat(32, () => `<circle cx="${f(rnd() * 300)}" cy="${f(rnd() * 400)}" r="${(rnd() * 1.3 + 0.3).toFixed(1)}" fill="#ffe6fa" opacity="${(rnd() * 0.5 + 0.1).toFixed(2)}"/>`)}
</g>
<g id="twist-mid">
<ellipse cx="150" cy="300" rx="140" ry="30" fill="#040108" opacity=".8" filter="url(#twist-blur)"/>
<polygon points="${P(-0.4, 6.4)} ${P(6.4, 6.4)} ${P(6.4, -0.4)} ${P(6.4, -0.4, -20)} ${P(6.4, 6.4, -20)} ${P(-0.4, 6.4, -20)}" fill="#12061c"/>
<polygon points="${P(-0.4, -0.4)} ${P(6.4, -0.4)} ${P(6.4, 6.4)} ${P(-0.4, 6.4)}" fill="#2a1038" stroke="#e0a8f0" stroke-width="1.2" stroke-opacity=".7"/>
<polygon points="${P(3.12, 0)} ${P(6.12, 0)} ${P(6.12, 3)} ${P(3.12, 3)}" fill="#0a0312" opacity=".7"/>
<circle cx="${f(rx)}" cy="${f(ry + 10)}" r="104" fill="url(#twist-halo)"/>
</g>
<g id="twist-hero">
${quad(0, 0)}${quad(0, 1)}${quad(1, 1)}
<g opacity=".3">${quad(1, 0, -0.95, 24).split("<g fill")[0]}</g>
<g opacity=".5">${quad(1, 0, -0.75, 24).split("<g fill")[0]}</g>
${quad(1, 0, -0.5, 24)}
<path d="${arc(-150, 30)}" fill="none" stroke="#ffb84a" stroke-width="14" stroke-linecap="round" opacity=".18"/>
<path d="${arc(-150, 30)}" fill="none" stroke="url(#twist-gold)" stroke-width="5.5" stroke-linecap="round"/>
<path d="${arc(-146, 20)}" fill="none" stroke="#fff" stroke-width="1.2" stroke-linecap="round" opacity=".8" transform="translate(-.5 -1.6)"/>
<polygon points="${f(tip[0])},${f(tip[1])} ${f(tA[0])},${f(tA[1])} ${f(tB[0])},${f(tB[1])}" fill="url(#twist-gold)" stroke="#fff6c0" stroke-width="1.2" stroke-linejoin="round" transform="translate(0 4)"/>
<g fill="#fff3c9">${repeat(16, () => { const p = pt(-170 + rnd() * 220, 0.8 + rnd() * 0.5); return `<circle cx="${f(p[0])}" cy="${f(p[1])}" r="${(rnd() * 1.6 + 0.5).toFixed(1)}" opacity="${(0.4 + rnd() * 0.5).toFixed(1)}"/>`; })}</g>
</g>`;
};
