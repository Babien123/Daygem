/** Magic: a 3 × 3 number square on velvet with two holes; the golden 5 drops into the middle, the 1 flies in. */
export default ({ rnd, repeat }) => {
  const F = `font-family="Arial, Helvetica, sans-serif" font-weight="900" text-anchor="middle"`;
  const DG = ["", "M2,4 L6,0 V16", "M1,4 C1,-1 9,-1 9,4 C9,8 1,12 1,16 H9", "M1,2 C4,-1 9,0 9,4 C9,7 6,8 4,8 C7,8 10,9 10,12 C10,17 3,17 1,14", "M7,16 V0 L0,11 H10", "M9,0 H2 L1,7 C4,5 10,6 10,11 C10,17 3,17 1,14", "M8,0 C3,2 1,7 1,11 C1,17 9,17 9,11 C9,6 2,6 1,11", "M1,0 H9 L4,16", "M5,0 C0,0 0,7 5,7 C10,7 10,0 5,0 M5,7 C-1,7 -1,16 5,16 C11,16 11,7 5,7", "M9,5 C9,-1 1,-1 1,5 C1,10 8,10 9,5 C9,9 7,14 2,16"];
  const nums = [2, 7, 6, 9, 5, 1, 4, 3, 8], holes = [4, 5];
  const S = 56, G = 8, x0 = 34, y0 = 76;
  const pos = (k) => [x0 + (k % 3) * (S + G), y0 + ((k / 3) | 0) * (S + G)];
  const sum = (x, y) => `<rect x="${x - 15}" y="${y - 12}" width="30" height="24" rx="12" fill="#2a0613" stroke="#ffd166" stroke-opacity=".7" stroke-width="1.2"/><g transform="translate(${x - 9.5} ${y - 6.4}) scale(.8)" fill="none" stroke="#ffd98a" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="${DG[1]}"/><path d="${DG[5]}" transform="translate(12 0)"/></g>`;
  const loose = (x, y, rot, s, label) => `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${s})">
<rect x="-28" y="-20" width="56" height="56" rx="12" fill="url(#magic-gd)"/>
<rect x="-28" y="-28" width="56" height="56" rx="12" fill="url(#magic-g)"/>
<rect x="-26.8" y="-26.8" width="53.6" height="53.6" rx="11" fill="none" stroke="#fff" stroke-width="1.8" opacity=".85"/>
<path d="M-28,6 V-16 Q-28,-28 -16,-28 H18Z" fill="#fff" opacity=".35"/>
<text y="15" font-size="42" fill="#4a1d04" ${F}>${label}</text></g>`;
  return `<defs>
<radialGradient id="magic-sky" cx="50%" cy="42%" r="86%"><stop offset="0" stop-color="#b01e48"/><stop offset=".42" stop-color="#5a0c2c"/><stop offset="1" stop-color="#140309"/></radialGradient>
<radialGradient id="magic-halo" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#fff2b0" stop-opacity=".95"/><stop offset=".45" stop-color="#ffc64a" stop-opacity=".35"/><stop offset="1" stop-color="#ffc64a" stop-opacity="0"/></radialGradient>
<linearGradient id="magic-t" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fffaf0"/><stop offset="1" stop-color="#ecc9a8"/></linearGradient>
<linearGradient id="magic-g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fffbd6"/><stop offset=".5" stop-color="#ffd04a"/><stop offset="1" stop-color="#f08a1a"/></linearGradient>
<linearGradient id="magic-gd" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b8610c"/><stop offset="1" stop-color="#5a2a04"/></linearGradient>
<linearGradient id="magic-beam" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff2b0" stop-opacity="0"/><stop offset="1" stop-color="#fff2b0" stop-opacity=".75"/></linearGradient>
<filter id="magic-blur" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="8"/></filter>
</defs>
<g id="magic-bg">
<rect width="300" height="400" fill="url(#magic-sky)"/>
<g fill="none" stroke="#ffb3c4" opacity=".1">${repeat(8, (i) => `<path d="M${-20 + i * 46},0 Q${10 + i * 46},200 ${-30 + i * 46},400" stroke-width="${1 + (i % 2)}"/>`)}</g>
${repeat(24, () => `<circle cx="${(rnd() * 300).toFixed(0)}" cy="${(rnd() * 400).toFixed(0)}" r="${(rnd() * 1.2 + 0.3).toFixed(1)}" fill="#ffe9ee" opacity="${(rnd() * 0.45 + 0.1).toFixed(2)}"/>`)}
</g>
<g id="magic-mid" transform="rotate(4 150 180)">
<rect x="${x0 - 8}" y="${y0 + 6}" width="${3 * S + 2 * G + 16}" height="${3 * S + 2 * G + 24}" rx="20" fill="#0c0105" opacity=".6" filter="url(#magic-blur)"/>
<rect x="${x0 - 12}" y="${y0 - 12}" width="${3 * S + 2 * G + 24}" height="${3 * S + 2 * G + 31}" rx="20" fill="#24040f"/>
<rect x="${x0 - 12}" y="${y0 - 12}" width="${3 * S + 2 * G + 24}" height="${3 * S + 2 * G + 24}" rx="20" fill="#3d0a1e" stroke="#ffd166" stroke-opacity=".75" stroke-width="1.6"/>
${repeat(9, (k) => { const [x, y] = pos(k); if (holes.includes(k)) return `<rect x="${x}" y="${y}" width="${S}" height="${S}" rx="12" fill="#18030a"/><rect x="${x + 3}" y="${y + 3}" width="${S - 6}" height="${S - 6}" rx="9" fill="none" stroke="#ffd166" stroke-width="1.4" stroke-dasharray="4 5" opacity=".6"/>`; return `<rect x="${x}" y="${y + 5}" width="${S}" height="${S}" rx="12" fill="#8a5a48"/><rect x="${x}" y="${y}" width="${S}" height="${S}" rx="12" fill="url(#magic-t)"/><path d="M${x + 2},${y + 32} V${y + 13} Q${x + 2},${y + 2} ${x + 13},${y + 2} H${x + 38}" fill="none" stroke="#fff" stroke-width="1.6" opacity=".9"/><path d="${DG[nums[k]]}" transform="translate(${x + S / 2 - 10} ${y + S / 2 - 16}) scale(2)" fill="none" stroke="#4a1024" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>`; })}
${[0, 1, 2].map((i) => sum(x0 + 3 * S + 2 * G + 34, y0 + i * (S + G) + S / 2) + sum(x0 + i * (S + G) + S / 2, y0 + 3 * S + 2 * G + 36)).join("")}
<circle cx="${x0 + S + G + S / 2}" cy="${y0 + S + G + S / 2}" r="58" fill="url(#magic-halo)"/>
</g>
<g id="magic-hero">
<path d="M92,82 L148,74 L158,194 L98,198Z" fill="url(#magic-beam)" opacity=".55"/>
<ellipse cx="130" cy="176" rx="30" ry="16" fill="#18030a" opacity=".55" filter="url(#magic-blur)"/>
${repeat(3, (i) => `<rect x="-28" y="-28" width="56" height="56" rx="12" transform="translate(${122 - (i + 1) * 3} ${140 - (i + 1) * 15}) rotate(-9) scale(1.24)" fill="#ffe9a0" opacity="${(0.2 - i * 0.055).toFixed(3)}"/>`)}
${loose(122, 140, -9, 1.24, 5)}
<g fill="none" stroke="#fff3b8" stroke-linecap="round">${repeat(4, (i) => `<path d="M${296 - i * 4},${10 + i * 9} Q${272 - i * 2},${42 + i * 6} ${264 - i * 2},${80 + i * 4}" stroke-width="${3.4 - i * 0.6}" opacity="${(0.4 - i * 0.08).toFixed(2)}"/>`)}</g>
${loose(254, 104, 16, 0.86, 1)}
<path d="M64,60 l4,11 l11,4 l-11,4 l-4,11 l-4,-11 l-11,-4 l11,-4Z" fill="#fff"/>
<path d="M216,60 l2.6,7 l7,2.6 l-7,2.6 l-2.6,7 l-2.6,-7 l-7,-2.6 l7,-2.6Z" fill="#fff" opacity=".9"/>
${repeat(12, () => `<circle cx="${(40 + rnd() * 220).toFixed(0)}" cy="${(40 + rnd() * 240).toFixed(0)}" r="${(rnd() * 1.8 + 0.6).toFixed(1)}" fill="#fff3c2" opacity="${(rnd() * 0.6 + 0.3).toFixed(2)}"/>`)}
</g>`;
};
