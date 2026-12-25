/** Stack: an isometric tower of glowing blocks, the next block sliding in, a sliced overhang tumbling away. */
export default ({ rnd, repeat }) => {
  const Y0 = 338, H = 22;
  const P = (u, v, z) => `${+(150 + u - v).toFixed(1)},${+(Y0 + (u + v) / 2 - z).toFixed(1)}`;
  const top = (u0, u1, v0, v1, z) => `M${P(u0, v0, z)} L${P(u1, v0, z)} L${P(u1, v1, z)} L${P(u0, v1, z)}Z`;
  const box = (u0, u1, v0, v1, z, h, hue, k = 1) => {
    const zt = z + h;
    return `<path d="M${P(u0, v1, zt)} L${P(u1, v1, zt)} L${P(u1, v1, z)} L${P(u0, v1, z)}Z" fill="hsl(${hue},78%,${(50 * k).toFixed(0)}%)"/>
<path d="M${P(u1, v1, zt)} L${P(u1, v0, zt)} L${P(u1, v0, z)} L${P(u1, v1, z)}Z" fill="hsl(${hue},70%,${(30 * k).toFixed(0)}%)"/>
<path d="M${P(u0, v1, zt)} L${P(u1, v1, zt)} L${P(u1, v0, zt)} L${P(u1, v0, z)} L${P(u1, v1, z)} L${P(u0, v1, z)}Z" fill="url(#stack-side)"/>
<path d="${top(u0, u1, v0, v1, zt)}" fill="hsl(${hue},95%,${(70 * k).toFixed(0)}%)"/>
<path d="${top(u0, u1, v0, v1, zt)}" fill="url(#stack-sheen)"/>
<path d="M${P(u0, v1, zt)} L${P(u1, v1, zt)} L${P(u1, v0, zt)}" fill="none" stroke="#fff" stroke-width="1.1" opacity=".55"/>`;
  };
  const L = [[-44, 44, -44, 44], [-44, 40, -44, 44], [-40, 40, -40, 44], [-40, 36, -40, 40], [-34, 36, -40, 38], [-34, 34, -36, 38], [-30, 34, -36, 34], [-30, 30, -32, 34]];
  const zs = 8 * H + 12, s = [-58, 2, -32, 34];
  return `<defs>
<radialGradient id="stack-sky" cx="50%" cy="40%" r="80%"><stop offset="0" stop-color="#1c7f9c"/><stop offset=".5" stop-color="#0b3358"/><stop offset="1" stop-color="#040a1e"/></radialGradient>
<radialGradient id="stack-halo" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#ffd98a" stop-opacity=".8"/><stop offset=".45" stop-color="#ff7a59" stop-opacity=".25"/><stop offset="1" stop-color="#ff7a59" stop-opacity="0"/></radialGradient>
<linearGradient id="stack-side" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".22"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#05061c" stop-opacity=".35"/></linearGradient>
<linearGradient id="stack-sheen" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".6"/><stop offset=".6" stop-color="#fff" stop-opacity="0"/></linearGradient>
<linearGradient id="stack-beam" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#bff3ff" stop-opacity="0"/><stop offset="1" stop-color="#bff3ff" stop-opacity=".2"/></linearGradient>
<filter id="stack-blur" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="8"/></filter>
</defs>
<g id="stack-bg">
<rect width="300" height="400" fill="url(#stack-sky)"/>
<path d="M96,0 L204,0 L246,180 L54,180Z" fill="url(#stack-beam)"/>
<g stroke="#9fe8ff" fill="none" opacity=".13">${repeat(9, (i) => `<path d="M-10,${250 + i * 22} L150,${330 + i * 22} L310,${250 + i * 22}" stroke-width="1"/>`)}</g>
<g stroke="#c9f4ff" stroke-linecap="round">${repeat(16, () => { const x = rnd() * 150 - 20, y = rnd() * 200 + 10, l = rnd() * 50 + 14; return `<path d="M${x.toFixed(0)},${y.toFixed(0)} l${l.toFixed(0)},${(l / 2).toFixed(0)}" stroke-width="${(rnd() * 1.6 + 0.5).toFixed(1)}" opacity="${(rnd() * 0.2 + 0.06).toFixed(2)}"/>`; })}</g>
${repeat(34, () => `<circle cx="${(rnd() * 300).toFixed(0)}" cy="${(rnd() * 400).toFixed(0)}" r="${(rnd() * 1.3 + 0.3).toFixed(1)}" fill="#d9f8ff" opacity="${(rnd() * 0.5 + 0.1).toFixed(2)}"/>`)}
</g>
<g id="stack-mid">
<circle cx="150" cy="170" r="150" fill="url(#stack-halo)"/>
<ellipse cx="150" cy="352" rx="130" ry="26" fill="#02040f" opacity=".7" filter="url(#stack-blur)"/>
${repeat(5, (i) => `<path d="${top(s[0] - 16 - i * 15, s[1] - 16 - i * 15, s[2], s[3], zs + H)}" fill="#ffe7a3" opacity="${(0.2 - i * 0.036).toFixed(3)}"/>`)}
</g>
<g id="stack-hero">
${L.map((b, i) => box(b[0], b[1], b[2], b[3], i * H, H, 282 + i * 11, 0.62 + i * 0.05)).join("")}
<path d="${top(-30, 2, -32, 34, 8 * H)}" fill="#1a0418" opacity=".4"/>
<g transform="rotate(17 222 232)">${box(60, 70, -32, 34, 5.5 * H, H, 359, 0.95)}</g>
<g stroke="#ffd0c8" stroke-linecap="round"><path d="M236,150 v38" stroke-width="2" opacity=".7"/><path d="M222,160 v26" stroke-width="1.4" opacity=".45"/><path d="M250,166 v30" stroke-width="1.4" opacity=".5"/><path d="M196,196 v14" stroke-width="1.2" opacity=".4"/></g>
<path d="${top(s[0], s[1], s[2], s[3], zs + H)}" fill="#ffd166" opacity=".55" filter="url(#stack-blur)"/>
${box(s[0], s[1], s[2], s[3], zs, H, 40, 1.02)}
<g stroke="#fff" stroke-linecap="round" opacity=".85"><path d="M${P(s[0] - 8, s[3], zs + H)} L${P(s[0] - 34, s[3], zs + H)}" stroke-width="2"/><path d="M${P(s[0] - 8, s[3], zs + 8)} L${P(s[0] - 26, s[3], zs + 8)}" stroke-width="1.4" opacity=".6"/><path d="M${P(s[0] - 8, s[2], zs + H)} L${P(s[0] - 40, s[2], zs + H)}" stroke-width="1.4" opacity=".6"/></g>
<circle cx="${P(s[0], s[3], zs + H).split(",")[0]}" cy="${P(s[0], s[3], zs + H).split(",")[1]}" r="2.6" fill="#fff"/>
</g>`;
};
