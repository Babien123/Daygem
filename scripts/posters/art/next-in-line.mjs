/** Next in Line: number tiles marching out of the distance, the next one still a glowing question with the clock running. */
export default ({ rnd, repeat }) => {
  const id = "next-in-line";
  const tile = (x, y, s, rot, n) => `<g transform="translate(${x} ${y}) rotate(${rot})"><rect x="${-s / 2 + s * 0.06}" y="${-s / 2 + s * 0.16}" width="${s}" height="${s}" rx="${s * 0.22}" fill="#1a0414" opacity=".5"/><rect x="${-s / 2}" y="${-s / 2 + s * 0.09}" width="${s}" height="${s}" rx="${s * 0.22}" fill="#b88a6a"/><rect x="${-s / 2}" y="${-s / 2}" width="${s}" height="${s}" rx="${s * 0.22}" fill="url(#${id}-tile)"/><rect x="${-s / 2 + 1.2}" y="${-s / 2 + 1.2}" width="${s - 2.4}" height="${s - 2.4}" rx="${s * 0.2}" fill="none" stroke="#fff" stroke-width="1.4" opacity=".9"/><text y="${(s * 0.21).toFixed(1)}" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-weight="900" font-size="${(s * 0.6).toFixed(0)}" fill="#4a0c3a">${n}</text></g>`;
  const QX = 190, QY = 204, R = 72;
  const arcTo = (deg, rad) => `${(QX + Math.cos((deg * Math.PI) / 180) * rad).toFixed(1)},${(QY + Math.sin((deg * Math.PI) / 180) * rad).toFixed(1)}`;
  return `<defs>
<radialGradient id="${id}-sky" cx="60%" cy="46%" r="95%"><stop offset="0" stop-color="#e0408a"/><stop offset=".45" stop-color="#7a1560"/><stop offset="1" stop-color="#16041c"/></radialGradient>
<linearGradient id="${id}-tile" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".6" stop-color="#ffe9d0"/><stop offset="1" stop-color="#f2c2a0"/></linearGradient>
<linearGradient id="${id}-gold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fffbd6"/><stop offset=".45" stop-color="#ffd23f"/><stop offset="1" stop-color="#ff8a1c"/></linearGradient>
<radialGradient id="${id}-halo" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#fff3a8" stop-opacity=".9"/><stop offset=".45" stop-color="#ffc03f" stop-opacity=".32"/><stop offset="1" stop-color="#ffc03f" stop-opacity="0"/></radialGradient>
<linearGradient id="${id}-path" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#ffe9a8" stop-opacity=".5"/></linearGradient>
<filter id="${id}-blur" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="11"/></filter>
</defs>
<g id="${id}-bg">
<rect width="300" height="400" fill="url(#${id}-sky)"/>
<g fill="none" stroke="#ffc0e0" stroke-width="1">${repeat(7, (i) => `<circle cx="${QX}" cy="${QY}" r="${96 + i * 40}" opacity="${(0.15 - i * 0.018).toFixed(3)}"/>`)}</g>
<path d="M-10,-6 L30,-20 L268,250 L120,300Z" fill="url(#${id}-path)" opacity=".5"/>
${repeat(34, () => `<circle cx="${(rnd() * 300).toFixed(0)}" cy="${(rnd() * 400).toFixed(0)}" r="${(rnd() * 1.3 + 0.3).toFixed(1)}" fill="#ffe3f0" opacity="${(rnd() * 0.45 + 0.08).toFixed(2)}"/>`)}
</g>
<g id="${id}-mid">
<ellipse cx="${QX + 4}" cy="304" rx="96" ry="16" fill="#0c0210" opacity=".6" filter="url(#${id}-blur)"/>
<circle cx="${QX}" cy="${QY}" r="140" fill="url(#${id}-halo)"/>
<g stroke="#fff" stroke-linecap="round" opacity=".5">${repeat(5, (i) => `<path d="M${14 + i * 9},${96 + i * 22} l${26 - i * 3},${22 - i * 2}" stroke-width="${i % 2 ? 1.2 : 2.2}"/>`)}</g>
${tile(38, 44, 36, -14, "2")}${tile(72, 84, 50, 9, "4")}${tile(112, 134, 68, -8, "8")}
</g>
<g id="${id}-hero">
<circle cx="${QX}" cy="${QY}" r="${R}" fill="none" stroke="#3a0830" stroke-width="13" opacity=".75"/>
<path d="M${arcTo(-90, R)} A${R},${R} 0 1 1 ${arcTo(150, R)}" fill="none" stroke="#ffc03f" stroke-width="20" opacity=".25" stroke-linecap="round"/>
<path d="M${arcTo(-90, R)} A${R},${R} 0 1 1 ${arcTo(150, R)}" fill="none" stroke="url(#${id}-gold)" stroke-width="9" stroke-linecap="round"/>
<path d="M${arcTo(-88, R + 2.5)} A${R + 2.5},${R + 2.5} 0 0 1 ${arcTo(20, R + 2.5)}" fill="none" stroke="#fff" stroke-width="1.6" stroke-linecap="round" opacity=".85"/>
<circle cx="${arcTo(150, R).split(",")[0]}" cy="${arcTo(150, R).split(",")[1]}" r="8" fill="#fff"/>
<g stroke="#fff3c0" stroke-linecap="round" stroke-width="2">${repeat(5, (i) => `<path d="M${arcTo(160 + i * 9, R - 12 + (i % 2) * 24)} L${arcTo(166 + i * 9, R - 16 + (i % 2) * 32)}" opacity="${(0.9 - i * 0.15).toFixed(2)}"/>`)}</g>
<g transform="translate(${QX} ${QY}) rotate(7)">
<rect x="-46" y="-36" width="104" height="104" rx="24" fill="#1a0414" opacity=".5"/>
<rect x="-52" y="-43" width="104" height="104" rx="24" fill="#b8501c"/>
<rect x="-52" y="-52" width="104" height="104" rx="24" fill="url(#${id}-gold)"/>
<rect x="-50.500" y="-50.500" width="101" height="101" rx="22.500" fill="none" stroke="#fff" stroke-width="1.8" opacity=".95"/>
<rect x="-42" y="-42" width="84" height="84" rx="16" fill="none" stroke="#b8501c" stroke-width="1.6" stroke-dasharray="6 6" opacity=".55"/>
<path d="M-52,-20 a24,24 0 0 1 24,-32 h56 a24,24 0 0 1 24,24 v8 Q0,-34 -52,4Z" fill="#fff" opacity=".28"/>
<path d="M-15,-14 q0,-17 15,-17 q16,0 16,15 q0,9 -9,14 q-7,4 -7,13" fill="none" stroke="#4a0c3a" stroke-width="11" stroke-linecap="round" stroke-linejoin="round"/><circle cy="29" r="6.5" fill="#4a0c3a"/></g>
${repeat(14, () => `<circle cx="${(70 + rnd() * 210).toFixed(0)}" cy="${(70 + rnd() * 210).toFixed(0)}" r="${(rnd() * 1.7 + 0.6).toFixed(1)}" fill="#fff6c9" opacity="${(rnd() * 0.6 + 0.35).toFixed(2)}"/>`)}
</g>`;
};
