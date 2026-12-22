/** Imposter: four cards, three alike; a spotlight catches the masked one that does not belong. */
export default ({ rnd, repeat }) => {
  const W = 92, H = 104;
  const card = (x, y, rot, grad, edge, stroke, inner) => `<g transform="translate(${x} ${y}) rotate(${rot})">
<rect x="${-W / 2}" y="${-H / 2}" width="${W}" height="${H}" rx="14" fill="#03020c" opacity=".5" transform="translate(6 10)"/>
<rect x="${-W / 2}" y="${-H / 2 + 6}" width="${W}" height="${H}" rx="14" fill="${edge}"/>
<rect x="${-W / 2}" y="${-H / 2}" width="${W}" height="${H}" rx="14" fill="url(#${grad})" stroke="${stroke}" stroke-width="1.6"/>
<path d="M${-W / 2 + 14},${-H / 2 + 2.5} h${W - 40}" stroke="#fff" stroke-width="1.6" stroke-linecap="round" opacity=".8"/>
<rect x="${-W / 2 + 7}" y="${-H / 2 + 7}" width="${W - 14}" height="${H - 14}" rx="9" fill="none" stroke="#fff" stroke-width="1" opacity=".22"/>
${inner}</g>`;
  const ring = `<circle r="24" fill="none" stroke="#06343f" stroke-width="9" opacity=".35" transform="translate(2 3)"/><circle r="24" fill="none" stroke="#eafffb" stroke-width="9"/><circle r="8" fill="#eafffb"/><rect x="-22" y="36" width="44" height="5" rx="2.5" fill="#eafffb" opacity=".45"/>`;
  const mask = `<path d="M-34,-10 C-22,-22 -8,-16 0,-12 C8,-16 22,-22 34,-10 C36,6 26,18 14,16 C8,15 4,8 0,8 C-4,8 -8,15 -14,16 C-26,18 -36,6 -34,-10Z" fill="#4a061e" opacity=".5" transform="translate(2 4)"/>
<path d="M-34,-10 C-22,-22 -8,-16 0,-12 C8,-16 22,-22 34,-10 C36,6 26,18 14,16 C8,15 4,8 0,8 C-4,8 -8,15 -14,16 C-26,18 -36,6 -34,-10Z" fill="#fff6ea"/>
<path d="M-25,-3 C-20,-9 -10,-8 -7,-1 C-10,5 -20,6 -25,-3Z M25,-3 C20,-9 10,-8 7,-1 C10,5 20,6 25,-3Z" fill="#7a0c30"/>
<path d="M-30,-9 C-22,-17 -10,-14 -3,-10" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round"/><rect x="-22" y="36" width="44" height="5" rx="2.5" fill="#fff6ea" opacity=".5"/>`;
  return `<defs>
<radialGradient id="imposter-sky" cx="64%" cy="30%" r="90%"><stop offset="0" stop-color="#6a1f7a"/><stop offset=".4" stop-color="#2a1458"/><stop offset="1" stop-color="#07061c"/></radialGradient>
<linearGradient id="imposter-teal" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#6ff0e0"/><stop offset=".5" stop-color="#1fb0b8"/><stop offset="1" stop-color="#0c5f7c"/></linearGradient>
<linearGradient id="imposter-hot" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffb0a0"/><stop offset=".4" stop-color="#ff4f7e"/><stop offset="1" stop-color="#b0124a"/></linearGradient>
<linearGradient id="imposter-beam" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff0d0" stop-opacity=".6"/><stop offset="1" stop-color="#ff9ab0" stop-opacity="0"/></linearGradient>
<radialGradient id="imposter-halo" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#ff7aa0" stop-opacity=".85"/><stop offset=".5" stop-color="#ff4f7e" stop-opacity=".28"/><stop offset="1" stop-color="#ff4f7e" stop-opacity="0"/></radialGradient>
<filter id="imposter-blur" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="9"/></filter>
</defs>
<g id="imposter-bg">
<rect width="300" height="400" fill="url(#imposter-sky)"/>
<g stroke="#c8a8ff" stroke-width=".7" opacity=".13">${repeat(9, (i) => `<path d="M${i * 38 - 4},0 L${i * 38 - 4},400"/>`)}${repeat(11, (i) => `<path d="M0,${i * 38 + 6} L300,${i * 38 + 6}"/>`)}</g>
${repeat(30, () => `<circle cx="${(rnd() * 300).toFixed(0)}" cy="${(rnd() * 400).toFixed(0)}" r="${(rnd() * 1.2 + 0.3).toFixed(1)}" fill="#ffd6e8" opacity="${(rnd() * 0.5 + 0.1).toFixed(2)}"/>`)}
<path d="M232,-10 L286,-10 L282,210 L132,180Z" fill="url(#imposter-beam)" opacity=".55"/>
<path d="M246,-10 L270,-10 L262,190 L164,176Z" fill="url(#imposter-beam)" opacity=".5"/>
</g>
<g id="imposter-mid">
<ellipse cx="150" cy="306" rx="120" ry="14" fill="#03020c" opacity=".6"/>
<circle cx="208" cy="108" r="112" fill="url(#imposter-halo)"/>
${card(94, 116, -3, "imposter-teal", "#07405a", "#c9fff6", ring)}
${card(96, 232, 2, "imposter-teal", "#07405a", "#c9fff6", ring)}
${card(204, 236, -2, "imposter-teal", "#07405a", "#c9fff6", ring)}
<rect x="160" y="72" width="92" height="104" rx="14" fill="none" stroke="#ffb0c4" stroke-width="1.4" stroke-dasharray="5 6" opacity=".55"/>
</g>
<g id="imposter-hero">
<rect x="166" y="52" width="92" height="104" rx="14" fill="#ff4f7e" opacity=".6" filter="url(#imposter-blur)" transform="rotate(9 212 104)"/>
${card(212, 102, 9, "imposter-hot", "#6e0a30", "#ffe0e6", mask)}
<g stroke="#fff3e0" stroke-linecap="round" stroke-width="2.6">${repeat(7, (i) => { const a = ((-150 + i * 26) * Math.PI) / 180, x = 212 + Math.cos(a) * 74, y = 102 + Math.sin(a) * 78, l = 9 + (i % 2) * 7; return `<path d="M${x.toFixed(1)},${y.toFixed(1)} l${(Math.cos(a) * l).toFixed(1)},${(Math.sin(a) * l).toFixed(1)}" opacity="${i % 2 ? 0.9 : 0.55}"/>`; })}</g>
${repeat(12, () => `<circle cx="${(150 + rnd() * 130).toFixed(0)}" cy="${(30 + rnd() * 150).toFixed(0)}" r="${(rnd() * 1.6 + 0.6).toFixed(1)}" fill="#fff0d8" opacity="${(rnd() * 0.6 + 0.3).toFixed(2)}"/>`)}
</g>`;
};
