/** Tether: a restless golden orb that just darted away, its ring and the player's crosshair still locked on by a taut line. */
export default ({ rnd, repeat }) => {
  const ox = 172, oy = 152, R = 80, px = 140, py = 186;
  const ghosts = [[44, 268, 0.1], [76, 214, 0.16], [118, 236, 0.24]];
  return `<defs>
<radialGradient id="tether-sky" cx="56%" cy="38%" r="90%"><stop offset="0" stop-color="#0f8f8a"/><stop offset=".5" stop-color="#083f4f"/><stop offset="1" stop-color="#020d16"/></radialGradient>
<radialGradient id="tether-halo" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#fff2a8" stop-opacity=".9"/><stop offset=".4" stop-color="#ffc24d" stop-opacity=".3"/><stop offset="1" stop-color="#ffc24d" stop-opacity="0"/></radialGradient>
<radialGradient id="tether-ring" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#5cfff0" stop-opacity=".05"/><stop offset=".8" stop-color="#5cfff0" stop-opacity=".22"/><stop offset="1" stop-color="#b8fff8" stop-opacity=".5"/></radialGradient>
<radialGradient id="tether-orb" cx="34%" cy="28%" r="80%"><stop offset="0" stop-color="#ffffff"/><stop offset=".35" stop-color="#ffe98a"/><stop offset=".8" stop-color="#ff9a2c"/><stop offset="1" stop-color="#c2500c"/></radialGradient>
<linearGradient id="tether-rim" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".5" stop-color="#5cfff0"/><stop offset="1" stop-color="#0a8f9a"/></linearGradient>
<linearGradient id="tether-dash" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#ffe98a" stop-opacity="0"/><stop offset="1" stop-color="#ffe98a" stop-opacity=".7"/></linearGradient>
<filter id="tether-blur" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="9"/></filter>
</defs>
<g id="tether-bg">
<rect width="300" height="400" fill="url(#tether-sky)"/>
<g stroke="#8ffff0" stroke-width="1" opacity=".08">${repeat(11, (i) => `<path d="M${i * 30},0 v400 M0,${i * 40} h300"/>`)}</g>
<g fill="none" stroke="#8ffff0" stroke-width="1">${repeat(4, (i) => `<circle cx="${ox}" cy="${oy}" r="${120 + i * 40}" opacity="${(0.13 - i * 0.025).toFixed(3)}"/>`)}</g>
${repeat(28, () => `<circle cx="${(rnd() * 300).toFixed(0)}" cy="${(rnd() * 400).toFixed(0)}" r="${(rnd() * 1.2 + 0.3).toFixed(1)}" fill="#d9fffa" opacity="${(rnd() * 0.45 + 0.1).toFixed(2)}"/>`)}
</g>
<g id="tether-mid">
<ellipse cx="160" cy="322" rx="104" ry="13" fill="#010609" opacity=".65"/>
<path d="M-6,318 C50,300 20,216 76,214 S128,262 ${ox},${oy}" fill="none" stroke="#5cfff0" stroke-width="10" stroke-linecap="round" opacity=".12"/>
<path d="M-6,318 C50,300 20,216 76,214 S128,262 ${ox},${oy}" fill="none" stroke="#b8fff8" stroke-width="3" stroke-linecap="round" stroke-dasharray="1 9" opacity=".8"/>
${ghosts.map(([x, y, o], i) => `<circle cx="${x}" cy="${y}" r="${26 + i * 9}" fill="#5cfff0" fill-opacity="${(o * 0.4).toFixed(2)}" stroke="#b8fff8" stroke-width="1.4" stroke-opacity="${(o * 2).toFixed(2)}"/><circle cx="${x}" cy="${y}" r="${9 + i * 3}" fill="#ffe98a" opacity="${o}"/>`).join("")}
<circle cx="${ox}" cy="${oy}" r="150" fill="url(#tether-halo)" opacity=".8"/>
<g fill="url(#tether-dash)" transform="rotate(-38 ${ox} ${oy})"><rect x="${ox - 150}" y="${oy - 30}" width="90" height="7"/><rect x="${ox - 170}" y="${oy - 4}" width="100" height="10"/><rect x="${ox - 150}" y="${oy + 24}" width="86" height="6"/></g>
</g>
<g id="tether-hero">
<circle cx="${ox + 5}" cy="${oy + 9}" r="${R}" fill="#010609" opacity=".45" filter="url(#tether-blur)"/>
<circle cx="${ox}" cy="${oy}" r="${R}" fill="url(#tether-ring)"/>
<circle cx="${ox}" cy="${oy}" r="${R}" fill="none" stroke="#5cfff0" stroke-width="12" opacity=".2"/>
<circle cx="${ox}" cy="${oy}" r="${R}" fill="none" stroke="url(#tether-rim)" stroke-width="5"/>
<circle cx="${ox}" cy="${oy}" r="${R - 9}" fill="none" stroke="#b8fff8" stroke-width="1" stroke-dasharray="2 7" opacity=".7"/>
<path d="M${ox - 66},${oy - 40} A${R - 3},${R - 3} 0 0 1 ${ox + 10},${oy - R + 3}" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".9"/>
<path d="M${px},${py} L${ox},${oy}" stroke="#fff" stroke-width="2.4" stroke-linecap="round" opacity=".9"/>
<path d="M${px},${py} L${ox},${oy}" stroke="#ffe98a" stroke-width="7" stroke-linecap="round" opacity=".3"/>
<circle cx="${ox}" cy="${oy}" r="52" fill="#ffc24d" opacity=".6" filter="url(#tether-blur)"/>
<circle cx="${ox}" cy="${oy}" r="36" fill="url(#tether-orb)"/>
<circle cx="${ox}" cy="${oy}" r="35" fill="none" stroke="#fff6d0" stroke-width="1.4" opacity=".8"/>
<ellipse cx="${ox - 12}" cy="${oy - 14}" rx="11" ry="6" fill="#fff" opacity=".95" transform="rotate(-36 ${ox - 12} ${oy - 14})"/>
<g transform="translate(${px} ${py})"><g stroke="#02141c" stroke-width="7" stroke-linecap="round" opacity=".6" fill="none"><circle r="15"/><path d="M0,-27 V-9 M0,9 V27 M-27,0 H-9 M9,0 H27"/></g><g stroke="#ffffff" stroke-width="3.6" stroke-linecap="round" fill="none"><circle r="15"/><path d="M0,-27 V-9 M0,9 V27 M-27,0 H-9 M9,0 H27"/></g><circle r="3.4" fill="#fff"/></g>
<g stroke="#fff2a8" stroke-linecap="round" stroke-width="2.6">${repeat(6, (i) => { const a = (-80 + i * 22) * Math.PI / 180, r0 = R + 10, r1 = r0 + 9 + (i % 2) * 8; return `<path d="M${(ox + Math.cos(a) * r0).toFixed(1)},${(oy + Math.sin(a) * r0).toFixed(1)} L${(ox + Math.cos(a) * r1).toFixed(1)},${(oy + Math.sin(a) * r1).toFixed(1)}" opacity="${i % 2 ? 0.9 : 0.55}"/>`; })}</g>
${repeat(12, () => `<circle cx="${(50 + rnd() * 230).toFixed(0)}" cy="${(40 + rnd() * 240).toFixed(0)}" r="${(rnd() * 1.9 + 0.6).toFixed(1)}" fill="#fff6d0" opacity="${(rnd() * 0.55 + 0.3).toFixed(2)}"/>`)}
</g>`;
};
