/** Sum Up: a board of number tiles; 8, 5 and 4 light up gold and lift off, hitting the target 17. */
export default ({ rnd, repeat }) => {
  const F = `font-family="Arial, Helvetica, sans-serif" font-weight="900" text-anchor="middle"`;
  const DG = ["", "M2,4 L6,0 V16", "M1,4 C1,-1 9,-1 9,4 C9,8 1,12 1,16 H9", "M1,2 C4,-1 9,0 9,4 C9,7 6,8 4,8 C7,8 10,9 10,12 C10,17 3,17 1,14", "M7,16 V0 L0,11 H10", "M9,0 H2 L1,7 C4,5 10,6 10,11 C10,17 3,17 1,14", "M8,0 C3,2 1,7 1,11 C1,17 9,17 9,11 C9,6 2,6 1,11", "M1,0 H9 L4,16", "M5,0 C0,0 0,7 5,7 C10,7 10,0 5,0 M5,7 C-1,7 -1,16 5,16 C11,16 11,7 5,7", "M9,5 C9,-1 1,-1 1,5 C1,10 8,10 9,5 C9,9 7,14 2,16"];
  const nums = [8, 3, 6, 2, 5, 9, 7, 1, 4], sel = [0, 4, 8];
  const S = 60, G = 9, x0 = 150 - (3 * S + 2 * G) / 2, y0 = 98;
  const pos = (k) => [x0 + (k % 3) * (S + G), y0 + ((k / 3) | 0) * (S + G)];
  const dig = (k, x, y, col, w) => `<path d="${DG[nums[k]]}" transform="translate(${x + S / 2 - 10} ${y + S / 2 - 16}) scale(2)" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const c = (k) => { const [x, y] = pos(k); return [x + S / 2, y + S / 2 - 8]; };
  return `<defs>
<radialGradient id="sumup-sky" cx="50%" cy="42%" r="86%"><stop offset="0" stop-color="#2f6be0"/><stop offset=".45" stop-color="#102a80"/><stop offset="1" stop-color="#030824"/></radialGradient>
<radialGradient id="sumup-halo" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#ffe98a" stop-opacity=".9"/><stop offset=".5" stop-color="#ffc23d" stop-opacity=".28"/><stop offset="1" stop-color="#ffc23d" stop-opacity="0"/></radialGradient>
<linearGradient id="sumup-t" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#4f7df0"/><stop offset="1" stop-color="#1c3aa8"/></linearGradient>
<linearGradient id="sumup-g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fffbd6"/><stop offset=".5" stop-color="#ffd04a"/><stop offset="1" stop-color="#f08a1a"/></linearGradient>
<linearGradient id="sumup-gd" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b8610c"/><stop offset="1" stop-color="#5a2a04"/></linearGradient>
<filter id="sumup-blur" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="8"/></filter>
</defs>
<g id="sumup-bg">
<rect width="300" height="400" fill="url(#sumup-sky)"/>
<g stroke="#b9d0ff" stroke-width="1" opacity=".08">${repeat(11, (i) => `<path d="M${i * 30},0 V400 M0,${i * 40} H300"/>`)}</g>
<g fill="none" stroke="#cfe0ff" opacity=".1">${repeat(5, (i) => `<circle cx="150" cy="190" r="${80 + i * 40}"/>`)}</g>
${repeat(30, () => `<circle cx="${(rnd() * 300).toFixed(0)}" cy="${(rnd() * 400).toFixed(0)}" r="${(rnd() * 1.3 + 0.3).toFixed(1)}" fill="#e6efff" opacity="${(rnd() * 0.5 + 0.1).toFixed(2)}"/>`)}
</g>
<g id="sumup-mid" transform="rotate(-5 150 190)">
<rect x="${x0 - 6}" y="${y0 + 12}" width="${3 * S + 2 * G + 12}" height="${3 * S + 2 * G + 12}" rx="20" fill="#020617" opacity=".55" filter="url(#sumup-blur)"/>
<rect x="${x0 - 12}" y="${y0 - 12}" width="${3 * S + 2 * G + 24}" height="${3 * S + 2 * G + 30}" rx="22" fill="#081545"/>
<rect x="${x0 - 12}" y="${y0 - 12}" width="${3 * S + 2 * G + 24}" height="${3 * S + 2 * G + 24}" rx="22" fill="#0e2068" stroke="#7fa2ff" stroke-opacity=".5" stroke-width="1.4"/>
${repeat(9, (k) => { const [x, y] = pos(k); if (sel.includes(k)) return `<rect x="${x}" y="${y}" width="${S}" height="${S}" rx="13" fill="#050d33"/>`; return `<rect x="${x}" y="${y + 5}" width="${S}" height="${S}" rx="13" fill="#0a1a5c"/><rect x="${x}" y="${y}" width="${S}" height="${S}" rx="13" fill="url(#sumup-t)"/><path d="M${x + 2},${y + 34} V${y + 14} Q${x + 2},${y + 2} ${x + 14},${y + 2} H${x + 40}" fill="none" stroke="#fff" stroke-width="1.4" opacity=".4"/>${dig(k, x, y, "#d5e2ff", 2.6)}`; })}
${sel.map((k) => { const [cx, cy] = c(k); return `<circle cx="${cx}" cy="${cy + 6}" r="62" fill="url(#sumup-halo)"/>`; }).join("")}
</g>
<g id="sumup-hero">
<g transform="rotate(-5 150 190)">
<path d="M${c(0)} L${c(4)} L${c(8)}" fill="none" stroke="#fff3b0" stroke-width="16" stroke-linecap="round" opacity=".3"/>
<path d="M${c(0)} L${c(4)} L${c(8)}" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".9"/>
${sel.map((k) => { const [x, yy] = pos(k); const y = yy - 9; return `<rect x="${x}" y="${y + 8}" width="${S}" height="${S}" rx="13" fill="url(#sumup-gd)"/><rect x="${x}" y="${y}" width="${S}" height="${S}" rx="13" fill="url(#sumup-g)"/><rect x="${x + 1.2}" y="${y + 1.2}" width="${S - 2.4}" height="${S - 2.4}" rx="12" fill="none" stroke="#fff" stroke-width="2" opacity=".85"/>${dig(k, x, y, "#5a2a04", 3.2)}`; }).join("")}
<g fill="none" stroke="#fff6cf" stroke-linecap="round">${[1, 2, 3].map((i) => `<circle cx="${c(8)[0]}" cy="${c(8)[1]}" r="${36 + i * 11}" stroke-width="${3 - i * 0.7}" opacity="${(0.75 - i * 0.2).toFixed(2)}"/>`).join("")}</g>
</g>
<rect x="100" y="34" width="100" height="52" rx="26" fill="#040a2c"/>
<rect x="100" y="28" width="100" height="52" rx="26" fill="#0b1b5e" stroke="url(#sumup-g)" stroke-width="3.5"/>
<text x="150" y="69" font-size="40" fill="url(#sumup-g)" ${F}>17</text>
<path d="M111,45 Q115,34 130,33" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".7"/>
${repeat(14, () => `<circle cx="${(40 + rnd() * 220).toFixed(0)}" cy="${(40 + rnd() * 250).toFixed(0)}" r="${(rnd() * 2 + 0.7).toFixed(1)}" fill="#fff3c2" opacity="${(rnd() * 0.6 + 0.3).toFixed(2)}"/>`)}
</g>`;
};
