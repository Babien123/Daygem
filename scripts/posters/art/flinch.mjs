/** Flinch: the red "wait" card snapping over to a glowing green card that reads 212 ms, split by a lightning bolt. */
export default ({ rnd, repeat }) => {
  const bolt = "M186,22 L112,160 L150,160 L118,262 L222,116 L176,116 L214,22Z";
  const card = (w, h, rx, face, edge, hi) => `<rect x="${-w / 2 + 7}" y="${-h / 2 + 10}" width="${w}" height="${h}" rx="${rx}" fill="${edge}"/>
<rect x="${-w / 2}" y="${-h / 2}" width="${w}" height="${h}" rx="${rx}" fill="url(#flinch-${face})"/>
<rect x="${-w / 2}" y="${-h / 2}" width="${w}" height="${h}" rx="${rx}" fill="url(#flinch-sheen)"/>
<rect x="${-w / 2 + 1.2}" y="${-h / 2 + 1.2}" width="${w - 2.4}" height="${h - 2.4}" rx="${rx - 1.2}" fill="none" stroke="#fff" stroke-opacity="${hi}" stroke-width="1.8"/>`;
  return `<defs>
<linearGradient id="flinch-sky" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#a3182c"/><stop offset=".34" stop-color="#4a0d1b"/><stop offset=".55" stop-color="#14090f"/><stop offset=".8" stop-color="#083b2a"/><stop offset="1" stop-color="#0c7a52"/></linearGradient>
<radialGradient id="flinch-halo" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#7dffc4" stop-opacity=".75"/><stop offset=".5" stop-color="#1fd68c" stop-opacity=".22"/><stop offset="1" stop-color="#1fd68c" stop-opacity="0"/></radialGradient>
<radialGradient id="flinch-hot" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#fff6c2" stop-opacity=".9"/><stop offset=".4" stop-color="#ffd24a" stop-opacity=".3"/><stop offset="1" stop-color="#ffb020" stop-opacity="0"/></radialGradient>
<linearGradient id="flinch-r" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ff9a8a"/><stop offset=".45" stop-color="#ee4a52"/><stop offset="1" stop-color="#8f1226"/></linearGradient>
<linearGradient id="flinch-g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#b4ffdb"/><stop offset=".4" stop-color="#3fe8a0"/><stop offset="1" stop-color="#0a8f5a"/></linearGradient>
<linearGradient id="flinch-sheen" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".45"/><stop offset=".32" stop-color="#fff" stop-opacity=".06"/><stop offset=".33" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#001a10" stop-opacity=".25"/></linearGradient>
<linearGradient id="flinch-bolt" x1="0" y1="0" x2=".5" y2="1"><stop offset="0" stop-color="#fff"/><stop offset=".35" stop-color="#fff3a8"/><stop offset=".75" stop-color="#ffc928"/><stop offset="1" stop-color="#ff8a1c"/></linearGradient>
<filter id="flinch-blur" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="10"/></filter>
</defs>
<g id="flinch-bg">
<rect width="300" height="400" fill="url(#flinch-sky)"/>
<g stroke="#ffb3a8" stroke-linecap="round">${repeat(13, (i) => `<path d="M${(-20 + rnd() * 60).toFixed(0)},${(40 + i * 19 + rnd() * 8).toFixed(0)} h${(30 + rnd() * 80).toFixed(0)}" stroke-width="${(rnd() * 2 + 0.6).toFixed(1)}" opacity="${(rnd() * 0.2 + 0.07).toFixed(2)}"/>`)}</g>
<g stroke="#a8ffd8" stroke-linecap="round">${repeat(12, (i) => `<path d="M${(250 + rnd() * 70).toFixed(0)},${(110 + i * 22 + rnd() * 8).toFixed(0)} h-${(20 + rnd() * 60).toFixed(0)}" stroke-width="${(rnd() * 2 + 0.6).toFixed(1)}" opacity="${(rnd() * 0.18 + 0.06).toFixed(2)}"/>`)}</g>
<g stroke="#fff2b0" opacity=".1">${repeat(18, (i) => `<path d="M166,140 L${(166 + Math.cos(i * 0.349 + 0.1) * 330).toFixed(0)},${(140 + Math.sin(i * 0.349 + 0.1) * 330).toFixed(0)}" stroke-width="${(1 + (i % 3)).toFixed(0)}"/>`)}</g>
${repeat(30, () => `<circle cx="${(rnd() * 300).toFixed(0)}" cy="${(rnd() * 400).toFixed(0)}" r="${(rnd() * 1.3 + 0.3).toFixed(1)}" fill="#fff1e0" opacity="${(rnd() * 0.45 + 0.1).toFixed(2)}"/>`)}
</g>
<g id="flinch-mid">
<ellipse cx="156" cy="330" rx="124" ry="17" fill="#020806" opacity=".7"/>
<circle cx="196" cy="196" r="150" fill="url(#flinch-halo)"/>
<g transform="translate(92 178) rotate(-13)">
${card(118, 172, 22, "r", "#4a0714", 0.38)}
<path d="M-17,-32 v62 M17,-32 v62" stroke="#5d0a18" stroke-width="15" stroke-linecap="round" opacity=".7"/>
<path d="M-20,-34 v62 M14,-34 v62" stroke="#ffb9ae" stroke-width="2" stroke-linecap="round" opacity=".5"/>
</g>
<g fill="none" stroke="#9dffd2" stroke-linecap="round">${repeat(4, (i) => `<rect x="${-66 + i}" y="-98" width="132" height="196" rx="24" transform="translate(${128 + i * 16} ${192 + i * 3}) rotate(${-9 + i * 4}) scale(${(0.42 + i * 0.14).toFixed(2)} 1)" stroke-width="1.6" opacity="${(0.1 + i * 0.07).toFixed(2)}"/>`)}</g>
</g>
<g id="flinch-hero">
<g transform="translate(203 204) rotate(8)">
<rect x="-70" y="-100" width="140" height="204" rx="26" fill="#34f0a0" opacity=".6" filter="url(#flinch-blur)"/>
${card(140, 204, 26, "g", "#04422b", 0.7)}
<path d="M-52,-88 h58" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".85"/>
<text x="13" y="24" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-weight="900" font-size="54" letter-spacing="-2" fill="#b9ffe0" opacity=".55">212</text>
<text x="12" y="22" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-weight="900" font-size="54" letter-spacing="-2" fill="#03301e">212</text>
<text x="14" y="58" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-weight="900" font-size="25" fill="#03301e" opacity=".8">ms</text>
<rect x="-20" y="72" width="68" height="7" rx="3.5" fill="#03301e" opacity=".28"/><rect x="-20" y="72" width="52" height="7" rx="3.5" fill="#eafff5" opacity=".85"/>
</g>
<g transform="translate(-26 -4)">
<circle cx="160" cy="130" r="96" fill="url(#flinch-hot)"/>
<path d="${bolt}" fill="#ffd84a" opacity=".85" filter="url(#flinch-blur)"/>
<path d="${bolt}" fill="#7a3a05" transform="translate(5 6)" opacity=".75"/>
<path d="${bolt}" fill="url(#flinch-bolt)" stroke="#fffbe0" stroke-width="1.6" stroke-linejoin="round"/>
<path d="M188,27 L119,156 M178,120 L128,238" stroke="#fff" stroke-width="2.4" stroke-linecap="round" opacity=".9"/>
<g stroke="#fff6c9" stroke-linecap="round">${repeat(9, (i) => { const a = 0.5 + i * 0.7, r0 = 16 + (i % 3) * 5, r1 = r0 + 9 + (i % 2) * 9; return `<path d="M${(118 + Math.cos(a) * r0).toFixed(0)},${(262 + Math.sin(a) * r0 * 0.8).toFixed(0)} L${(118 + Math.cos(a) * r1).toFixed(0)},${(262 + Math.sin(a) * r1 * 0.8).toFixed(0)}" stroke-width="${i % 2 ? 2.4 : 1.4}" opacity="${i % 2 ? 0.95 : 0.6}"/>`; })}</g>
<circle cx="118" cy="262" r="6" fill="#fff"/>
</g>
<g fill="#fff"><path d="M236,62 l3,10 l10,3 l-10,3 l-3,10 l-3,-10 l-10,-3 l10,-3Z"/><path d="M70,74 l2,6 l6,2 l-6,2 l-2,6 l-2,-6 l-6,-2 l6,-2Z" opacity=".8"/></g>
${repeat(12, () => `<circle cx="${(60 + rnd() * 190).toFixed(0)}" cy="${(40 + rnd() * 230).toFixed(0)}" r="${(rnd() * 1.8 + 0.6).toFixed(1)}" fill="#fff8d0" opacity="${(rnd() * 0.6 + 0.3).toFixed(2)}"/>`)}
</g>`;
};
