/** Seen It: a card with a blue moon flying past, and the ghost of the same card from earlier trailing behind it. */
export default ({ rnd, repeat }) => {
  const moon = "M46 14 A36 36 0 1 0 79.23 63.84 A30 30 0 0 1 46 14 Z";
  const card = (o, lit) => `<rect x="-58" y="-78" width="116" height="156" rx="18" fill="${lit ? "url(#seenit-rim)" : "#7ff0dc"}" opacity="${o}"/><rect x="-54" y="-74" width="108" height="148" rx="15" fill="${lit ? "url(#seenit-card)" : "#0a3a40"}" opacity="${o}"/>`;
  return `<defs>
<radialGradient id="seenit-sky" cx="58%" cy="36%" r="95%"><stop offset="0" stop-color="#15a39a"/><stop offset=".45" stop-color="#0a4f5c"/><stop offset="1" stop-color="#021219"/></radialGradient>
<radialGradient id="seenit-halo" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#9dfff0" stop-opacity=".7"/><stop offset=".55" stop-color="#3fe0d0" stop-opacity=".2"/><stop offset="1" stop-color="#3fe0d0" stop-opacity="0"/></radialGradient>
<linearGradient id="seenit-rim" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".4" stop-color="#7ff0dc"/><stop offset="1" stop-color="#0c5a66"/></linearGradient>
<linearGradient id="seenit-card" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#2b3350"/><stop offset=".55" stop-color="#161b30"/><stop offset="1" stop-color="#090b18"/></linearGradient>
<linearGradient id="seenit-moon" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e6f6ff"/><stop offset=".45" stop-color="#4dabf7"/><stop offset="1" stop-color="#1b5fd0"/></linearGradient>
<filter id="seenit-blur" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="9"/></filter>
</defs>
<g id="seenit-bg">
<rect width="300" height="400" fill="url(#seenit-sky)"/>
<g stroke="#b6fff2" stroke-linecap="round" opacity=".16">${repeat(20, (i) => `<path d="M${(-30 + rnd() * 200).toFixed(0)},${10 + i * 20} h${(40 + rnd() * 140).toFixed(0)}" stroke-width="${(rnd() * 1.8 + 0.5).toFixed(1)}"/>`)}</g>
${repeat(26, () => `<circle cx="${(rnd() * 300).toFixed(0)}" cy="${(rnd() * 400).toFixed(0)}" r="${(rnd() * 1.3 + 0.3).toFixed(1)}" fill="#e4fffb" opacity="${(rnd() * 0.5 + 0.1).toFixed(2)}"/>`)}
</g>
<g id="seenit-mid">
<ellipse cx="160" cy="336" rx="110" ry="14" fill="#01080c" opacity=".6"/>
<circle cx="168" cy="166" r="150" fill="url(#seenit-halo)"/>
<g transform="translate(62 196) rotate(-22)">${card(0.16, false)}<g transform="translate(-42 -44) scale(.84)" opacity=".2"><path d="${moon}" fill="#4dabf7"/></g></g>
<g transform="translate(92 182) rotate(-13)">${card(0.3, false)}<g transform="translate(-42 -44) scale(.84)" opacity=".35"><path d="${moon}" fill="#4dabf7"/></g></g>
<g transform="translate(124 172) rotate(-5)">${card(0.5, false)}<g transform="translate(-42 -44) scale(.84)" opacity=".5"><path d="${moon}" fill="#4dabf7"/></g></g>
</g>
<g id="seenit-hero">
<g transform="translate(172 164) rotate(8)">
<rect x="-58" y="-78" width="116" height="156" rx="18" fill="#3fe0d0" opacity=".55" filter="url(#seenit-blur)"/>
<rect x="-50" y="-66" width="116" height="156" rx="18" fill="#01080c" opacity=".55"/>
${card(1, true)}
<path d="M-46,-52 a14,14 0 0 1 13,-16 h56" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".7"/>
<circle cx="0" cy="0" r="50" fill="#4dabf7" opacity=".22"/>
<g transform="translate(-47 -50) scale(.96)"><path d="${moon}" fill="#0a1030" opacity=".6" transform="translate(3 5)"/><path d="${moon}" fill="url(#seenit-moon)" stroke="#e6f6ff" stroke-width="1.5" stroke-linejoin="round"/><path d="M26,34 A30,30 0 0 1 40,19" fill="none" stroke="#fff" stroke-width="3.5" stroke-linecap="round" opacity=".85"/></g>
<circle cx="34" cy="-48" r="2.2" fill="#fff"/><circle cx="24" cy="-30" r="1.4" fill="#fff" opacity=".8"/><circle cx="38" cy="40" r="1.6" fill="#fff" opacity=".6"/>
</g>
<g stroke="#eafffb" stroke-linecap="round" stroke-width="2.6"><path d="M244,84 l12,-8 M254,112 l14,-2 M226,64 l6,-12" opacity=".85"/></g>
<g transform="translate(246 252)"><circle r="19" fill="#06323a" stroke="#6dffc4" stroke-width="2"/><path d="M-8,0 h15 m-6,-6 l6,6 -6,6" fill="none" stroke="#6dffc4" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></g>
<g transform="translate(44 272)" opacity=".7"><circle r="15" fill="#06323a" stroke="#d6a8ff" stroke-width="1.6"/><path d="M6,0 h-12 m5,-5 l-5,5 5,5" fill="none" stroke="#d6a8ff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></g>
</g>`;
};
