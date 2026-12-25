/** Rank It: five countries stacked biggest first, the middle one caught mid-drag on its way into place. */
export default ({ rnd, repeat }) => {
  const flags = [
    `<rect width="30" height="10" fill="#e8202a"/><rect y="10" width="30" height="10" fill="#fff"/>`, // Indonesia
    `<rect width="30" height="20" fill="#fff"/><circle cx="15" cy="10" r="6" fill="#bc002d"/>`, // Japan
    `<rect width="30" height="7" fill="#111"/><rect y="6.7" width="30" height="6.7" fill="#dd0000"/><rect y="13.3" width="30" height="6.7" fill="#ffce00"/>`, // Germany
    `<rect width="10" height="20" fill="#0055a4"/><rect x="10" width="10" height="20" fill="#fff"/><rect x="20" width="10" height="20" fill="#ef4135"/>`, // France
    `<rect width="10" height="20" fill="#009246"/><rect x="10" width="10" height="20" fill="#fff"/><rect x="20" width="10" height="20" fill="#ce2b37"/>`, // Italy
  ];
  const W = [220, 190, 160, 130, 100], H = 36;
  const slab = (i, hot) => { const w = W[i]; return `<rect width="${w}" height="${H}" rx="10" fill="#06021a" opacity=".5" transform="translate(${hot ? 8 : 4} ${hot ? 14 : 7})"/>
<rect y="5" width="${w}" height="${H}" rx="10" fill="${hot ? "#8a4a08" : "#1c1466"}"/>
<rect width="${w}" height="${H}" rx="10" fill="url(#rankit-${hot ? "hot" : "s" + (i > 2 ? 2 : i)})" stroke="${hot ? "#fff6cf" : "#b9b4ff"}" stroke-width="${hot ? 2 : 1.2}"/>
<path d="M12,2.4 h${w - 40}" stroke="#fff" stroke-width="1.4" stroke-linecap="round" opacity=".75"/>
<circle cx="19" cy="18" r="11" fill="${hot ? "#5a2c06" : "#0d0838"}" opacity=".75"/>
<g transform="translate(38 8)"><rect x="-1.5" y="-1.5" width="33" height="23" rx="4" fill="#0d0838" opacity=".6"/><g clip-path="url(#rankit-fc)">${flags[i]}</g></g>
<rect x="76" y="14" width="${w - 100}" height="7" rx="3.5" fill="${hot ? "#5a2c06" : "#e6e2ff"}" opacity="${hot ? 0.55 : 0.5}"/>
<g fill="${hot ? "#5a2c06" : "#e6e2ff"}" opacity=".6">${repeat(3, (k) => `<rect x="${w - 17}" y="${11 + k * 6}" width="9" height="2.4" rx="1.2"/>`)}</g>`; };
  const ys = [56, 100, 146, 192, 236];
  return `<defs>
<radialGradient id="rankit-sky" cx="42%" cy="36%" r="90%"><stop offset="0" stop-color="#7a35c0"/><stop offset=".45" stop-color="#33187c"/><stop offset="1" stop-color="#0a0526"/></radialGradient>
<radialGradient id="rankit-halo" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#ffd76a" stop-opacity=".7"/><stop offset=".5" stop-color="#ff9a3c" stop-opacity=".2"/><stop offset="1" stop-color="#ff9a3c" stop-opacity="0"/></radialGradient>
<linearGradient id="rankit-s0" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#9aa0ff"/><stop offset="1" stop-color="#4338c8"/></linearGradient>
<linearGradient id="rankit-s1" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#8a8af8"/><stop offset="1" stop-color="#3a2cb0"/></linearGradient>
<linearGradient id="rankit-s2" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#7a70e8"/><stop offset="1" stop-color="#2e2096"/></linearGradient>
<linearGradient id="rankit-hot" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff6c0"/><stop offset=".45" stop-color="#ffc845"/><stop offset="1" stop-color="#f08a1c"/></linearGradient>
<clipPath id="rankit-fc"><rect width="30" height="20" rx="3"/></clipPath>
<filter id="rankit-blur" x="-40%" y="-80%" width="180%" height="260%"><feGaussianBlur stdDeviation="9"/></filter>
</defs>
<g id="rankit-bg">
<rect width="300" height="400" fill="url(#rankit-sky)"/>
<g stroke="#d9c4ff" stroke-linecap="round" opacity=".13">${repeat(14, (i) => `<path d="M${(rnd() * 200 - 20).toFixed(0)},${20 + i * 27} h${(40 + rnd() * 140).toFixed(0)}" stroke-width="${(rnd() * 1.6 + 0.5).toFixed(1)}"/>`)}</g>
${repeat(28, () => `<circle cx="${(rnd() * 300).toFixed(0)}" cy="${(rnd() * 400).toFixed(0)}" r="${(rnd() * 1.2 + 0.3).toFixed(1)}" fill="#efe2ff" opacity="${(rnd() * 0.5 + 0.1).toFixed(2)}"/>`)}
<path d="M22,286 V60" stroke="#d9c4ff" stroke-width="1.4" opacity=".35"/><path d="M22,48 l-6,14 h12Z" fill="#d9c4ff" opacity=".5"/>
</g>
<g id="rankit-mid">
<ellipse cx="150" cy="312" rx="122" ry="13" fill="#04020f" opacity=".6"/>
<circle cx="170" cy="160" r="130" fill="url(#rankit-halo)"/>
${[0, 1, 3, 4].map((i) => `<g transform="translate(38 ${ys[i]})">${slab(i, false)}</g>`).join("")}
<rect x="38" y="${ys[2]}" width="${W[2]}" height="${H}" rx="10" fill="#0a0526" opacity=".45" stroke="#ffd76a" stroke-width="1.5" stroke-dasharray="6 6"/>
<text font-family="Arial, Helvetica, sans-serif" font-weight="900" font-size="15" fill="#fff" text-anchor="middle">${[0, 1, 3, 4].map((i) => `<tspan x="57" y="${ys[i] + 23.5}">${i + 1}</tspan>`).join("")}</text>
</g>
<g id="rankit-hero">
${repeat(5, (i) => `<rect x="${(150 + i * 15).toFixed(0)}" y="${(118 - i * 7).toFixed(0)}" width="${W[2] - 30}" height="${H}" rx="10" fill="#ffd76a" opacity="${(0.2 - i * 0.036).toFixed(3)}" transform="rotate(-8 200 140)"/>`)}
<g transform="translate(96 138) rotate(-8)">
<rect width="${W[2]}" height="${H}" rx="10" fill="#ffb020" opacity=".75" filter="url(#rankit-blur)"/>
${slab(2, true)}
<text x="19" y="23.5" font-family="Arial, Helvetica, sans-serif" font-weight="900" font-size="15" fill="#fff6cf" text-anchor="middle">3</text>
</g>
<g stroke="#fff6cf" stroke-linecap="round" stroke-width="2.4"><path d="M268,92 l10,-8 M274,108 l14,-2 M256,80 l4,-12"/></g>
${repeat(10, () => `<circle cx="${(180 + rnd() * 100).toFixed(0)}" cy="${(60 + rnd() * 90).toFixed(0)}" r="${(rnd() * 1.6 + 0.6).toFixed(1)}" fill="#fff3c0" opacity="${(rnd() * 0.6 + 0.3).toFixed(2)}"/>`)}
</g>`;
};
