/** Spin: a board of face-down tiles caught mid-turn, one gold star still showing, the purple corner marking which way it went. */
export default ({ rnd, repeat }) => {
  const cx = 150, cy = 168, S = 50, G = 8, B = 3 * S + 2 * G + 24, x0 = cx - B / 2, y0 = cy - B / 2;
  const pt = (deg, rad) => `${(cx + Math.cos((deg * Math.PI) / 180) * rad).toFixed(1)},${(cy + Math.sin((deg * Math.PI) / 180) * rad).toFixed(1)}`;
  const arc = (a0, a1, rad) => `M${pt(a0, rad)} A${rad},${rad} 0 0 1 ${pt(a1, rad)}`;
  const star = (x, y, Rr) => { let d = ""; for (let i = 0; i < 10; i++) { const a = (-90 + i * 36) * Math.PI / 180, r = i % 2 ? Rr * 0.46 : Rr; d += `${i ? "L" : "M"}${(x + Math.cos(a) * r).toFixed(1)},${(y + Math.sin(a) * r).toFixed(1)}`; } return d + "Z"; };
  const tx = (k) => x0 + 12 + k * (S + G);
  const ty = (r) => y0 + 12 + r * (S + G);
  const ghost = (rot, o) => `<rect x="${x0}" y="${y0}" width="${B}" height="${B}" rx="22" fill="#8fa8ff" opacity="${o}" transform="rotate(${rot} ${cx} ${cy})"/>`;
  return `<defs>
<radialGradient id="spin-sky" cx="50%" cy="38%" r="95%"><stop offset="0" stop-color="#3a52e0"/><stop offset=".45" stop-color="#1a1f8a"/><stop offset="1" stop-color="#060726"/></radialGradient>
<radialGradient id="spin-halo" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#ffe680" stop-opacity=".85"/><stop offset=".5" stop-color="#ffc233" stop-opacity=".25"/><stop offset="1" stop-color="#ffc233" stop-opacity="0"/></radialGradient>
<linearGradient id="spin-rim" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".3" stop-color="#9db4ff"/><stop offset="1" stop-color="#1c2470"/></linearGradient>
<linearGradient id="spin-board" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#27308f"/><stop offset="1" stop-color="#0b0e3c"/></linearGradient>
<linearGradient id="spin-tile" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#7388f5"/><stop offset=".5" stop-color="#4455cf"/><stop offset="1" stop-color="#262f8f"/></linearGradient>
<linearGradient id="spin-up" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#ffe7b8"/></linearGradient>
<linearGradient id="spin-star" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff2a0"/><stop offset=".5" stop-color="#ffc21f"/><stop offset="1" stop-color="#f08a00"/></linearGradient>
<filter id="spin-blur" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="9"/></filter>
</defs>
<g id="spin-bg">
<rect width="300" height="400" fill="url(#spin-sky)"/>
<g fill="none" stroke="#bdc8ff" opacity=".13">${repeat(9, (i) => `<circle cx="${cx}" cy="${cy}" r="${30 + i * 30}" stroke-dasharray="${i % 2 ? "3 9" : "none"}"/>`)}</g>
${repeat(30, () => `<circle cx="${(rnd() * 300).toFixed(0)}" cy="${(rnd() * 400).toFixed(0)}" r="${(rnd() * 1.4 + 0.3).toFixed(1)}" fill="#e6eaff" opacity="${(rnd() * 0.5 + 0.1).toFixed(2)}"/>`)}
</g>
<g id="spin-mid">
<ellipse cx="150" cy="338" rx="120" ry="14" fill="#02030f" opacity=".6"/>
${ghost(-30, 0.07)}${ghost(-18, 0.1)}${ghost(-6, 0.14)}
<g fill="none" stroke="#dfe6ff" stroke-linecap="round">${repeat(4, (i) => `<path d="${arc(i * 90 - 62, i * 90 - 22, 134)}" stroke-width="3.5" opacity=".75"/><path d="${arc(i * 90 - 74, i * 90 - 22, 143)}" stroke-width="1.5" opacity=".4"/>`)}</g>
</g>
<g id="spin-hero">
<g transform="rotate(14 ${cx} ${cy})">
<rect x="${x0 + 5}" y="${y0 + 10}" width="${B}" height="${B}" rx="22" fill="#02030f" opacity=".6" filter="url(#spin-blur)"/>
<rect x="${x0}" y="${y0}" width="${B}" height="${B}" rx="22" fill="url(#spin-rim)"/>
<rect x="${x0 + 3}" y="${y0 + 3}" width="${B - 6}" height="${B - 6}" rx="19" fill="url(#spin-board)"/>
<path d="M${x0 + 3},${y0 + 50} V${y0 + 22} a19,19 0 0 1 19,-19 H${x0 + 50}" fill="none" stroke="#d07aff" stroke-width="7" stroke-linecap="round"/>
<path d="M${x0 + 3},${y0 + 50} V${y0 + 22} a19,19 0 0 1 19,-19 H${x0 + 50}" fill="none" stroke="#f6dcff" stroke-width="2" stroke-linecap="round"/>
${repeat(9, (i) => { const k = i % 3, r = Math.floor(i / 3), x = tx(k), y = ty(r); if (k === 2 && r === 0) return ""; return `<rect x="${x + 2}" y="${y + 4}" width="${S}" height="${S}" rx="11" fill="#04051c" opacity=".6"/><rect x="${x}" y="${y}" width="${S}" height="${S}" rx="11" fill="url(#spin-tile)"/><path d="M${x + 7},${y + 15} a8,8 0 0 1 8,-9 h20" fill="none" stroke="#fff" stroke-width="1.4" stroke-linecap="round" opacity=".55"/><circle cx="${x + S / 2}" cy="${y + S / 2}" r="5" fill="#1c2470" opacity=".6"/>`; })}
<circle cx="${tx(2) + S / 2}" cy="${ty(0) + S / 2}" r="64" fill="url(#spin-halo)"/>
<rect x="${tx(2) + 1}" y="${ty(0) + 3}" width="${S + 6}" height="${S + 6}" rx="12" fill="#04051c" opacity=".6"/>
<rect x="${tx(2) - 4}" y="${ty(0) - 4}" width="${S + 8}" height="${S + 8}" rx="13" fill="#ffd257"/>
<rect x="${tx(2) - 1}" y="${ty(0) - 1}" width="${S + 2}" height="${S + 2}" rx="10" fill="url(#spin-up)"/>
<path d="${star(tx(2) + S / 2, ty(0) + S / 2 + 2, 21)}" fill="url(#spin-star)" stroke="#c96a00" stroke-width="1.2" stroke-linejoin="round" transform="rotate(-14 ${tx(2) + S / 2} ${ty(0) + S / 2})"/>
</g>
<path d="M${pt(-22, 126)} L${pt(-13, 138)} L${pt(-25, 148)}" fill="none" stroke="#ffffff" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
<path d="M${pt(158, 126)} L${pt(167, 138)} L${pt(155, 148)}" fill="none" stroke="#ffffff" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" opacity=".8"/>
<g stroke="#fff7d1" stroke-linecap="round" stroke-width="2.4"><path d="M247,66 l9,-9 M258,92 l12,-3 M226,52 l3,-12" opacity=".9"/></g>
</g>`;
};
