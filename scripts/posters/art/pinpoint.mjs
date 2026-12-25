/** Pinpoint: a big golden map pin has just dropped onto a tilted map of Australia (real outline), target rings and sparks at the tip. */
const AU = "M112 -173l1 7 3 8 0 8 2 8 7 -1 7 6 4 4 1 9 0 7 4 9 3 7 -1 7 2 7 1 6 5 4 6 3 5 5 7 5 6 6 1 6 3 7 1 7 2 6 6 0 6 3 -1 8 4 8 5 4 4 7 4 4 1 6 3 6 0 8 0 9 -1 6 2 8 0 7 -2 6 -2 6 -3 8 -3 5 -1 7 -4 8 -3 6 -6 4 -5 5 -4 5 -5 8 -4 7 -6 10 -3 6 -2 6 -2 6 -2 6 -6 3 -11 -1 -6 2 -9 7 -7 0 -7 -3 -7 -3 3 -5 -6 4 -6 4 -8 -1 -7 -4 -6 -2 -7 -3 -6 -2 -5 -7 -1 -6 0 -7 -4 -7 -2 -6 -6 3 0 -8 -2 -7 -6 9 -7 1 4 -6 1 -8 3 -6 3 -8 -2 -6 -3 6 -4 7 -5 3 -7 7 -1 7 -6 -3 -1 -7 -3 -5 -4 -7 -5 -4 -3 -7 -8 -3 -5 -3 -11 -3 -7 -2 -11 1 -6 1 -6 1 -5 3 -9 4 -6 2 -11 0 -5 4 -9 5 -8 8 -5 6 -7 1 -6 2 -8 -1 -6 1 -7 1 -5 3 -4 5 -7 5 -6 5 -7 0 -7 1 -6 -2 -5 -4 -6 -1 -2 -6 5 -4 1 -7 -1 -8 -1 -6 -4 -7 -3 -5 -4 -9 -2 -6 -2 -7 -4 -6 -6 -6 -2 -7 -6 -8 -5 -5 6 -2 -5 -5 6 4 3 -5 -4 -5 -5 -6 -4 -7 0 -7 2 -7 -1 -7 0 -7 3 -7 1 9 4 -8 6 -5 5 -4 11 -10 6 -2 6 -1 5 -3 8 -3 7 -4 9 -2 8 -4 5 -5 3 -6 3 -6 4 -4 -1 -6 0 -7 4 -4 5 -6 4 7 3 6 1 -6 -2 -7 7 -3 6 1 0 -6 -1 -6 5 -5 4 -6 3 -5 6 3 3 -5 6 -3 6 0 5 3 7 6 -1 8 4 -6 8 0 6 2 2 -7 -2 -6 3 -5 5 -5 2 -8 6 -4 7 -1 6 -1 6 1 3 -7 -5 -4 8 -1 6 5 7 1 6 2 6 1 6 1 7 -4 2 6 5 -4 5 3 -4 7 -1 6 -7 1 1 6 -3 6 -4 6 5 5 5 4 5 3 5 4 6 3 4 4 5 3 7 2 5 6 5 3 6 2 8 -3 5 -10 3 -7 1 -6 2 -9 0 -9 0 -8 1 -8 3 -11 3 -5 2 -9 7 1 1 6 3 6zM105 197l6 2 6 4 6 -2 6 0 7 1 -1 8 -1 6 -4 6 -1 8 -3 -5 -4 4 -6 5 -6 -3 -3 -5 -3 -7 1 -6 -3 -5 -1 -6 4 -5z";
export default ({ rnd, repeat, fitPath }) => {
  const tx = 150, ty = 258, f = (v) => v.toFixed(1), rad = Math.PI / 180;
  const tilt = `translate(${tx} ${ty + 8}) scale(1 .5) rotate(-12)`;
  const pin = "M0,0 C-23,-42 -57,-68 -57,-108 A57,57 0 1 1 57,-108 C57,-68 23,-42 0,0Z";
  return `<defs>
<radialGradient id="pinpoint-sky" cx="50%" cy="60%" r="90%"><stop offset="0" stop-color="#d9662f"/><stop offset=".45" stop-color="#7e2a18"/><stop offset="1" stop-color="#1a0705"/></radialGradient>
<linearGradient id="pinpoint-land" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffe6b0"/><stop offset=".5" stop-color="#f6a85a"/><stop offset="1" stop-color="#d9652f"/></linearGradient>
<linearGradient id="pinpoint-pin" x1=".15" y1="0" x2=".85" y2="1"><stop offset="0" stop-color="#fffbe0"/><stop offset=".3" stop-color="#ffd764"/><stop offset=".7" stop-color="#ffab1f"/><stop offset="1" stop-color="#c45a0a"/></linearGradient>
<linearGradient id="pinpoint-side" x1="0" y1="0" x2="1" y2="0"><stop offset=".45" stop-color="#7a2a00" stop-opacity="0"/><stop offset="1" stop-color="#7a2a00" stop-opacity=".55"/></linearGradient>
<radialGradient id="pinpoint-hole" cx="42%" cy="36%" r="70%"><stop offset="0" stop-color="#3a0f08"/><stop offset="1" stop-color="#8a3013"/></radialGradient>
<radialGradient id="pinpoint-gem" cx="36%" cy="30%" r="75%"><stop offset="0" stop-color="#fff"/><stop offset=".4" stop-color="#ffe27a"/><stop offset="1" stop-color="#e0780f"/></radialGradient>
<radialGradient id="pinpoint-halo" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#fff2c0" stop-opacity=".95"/><stop offset=".3" stop-color="#ffc35a" stop-opacity=".45"/><stop offset="1" stop-color="#ff9a3c" stop-opacity="0"/></radialGradient>
<linearGradient id="pinpoint-trail" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe9b0" stop-opacity="0"/><stop offset="1" stop-color="#ffe9b0" stop-opacity=".5"/></linearGradient>
<path id="pinpoint-au" d="${fitPath(AU, [-140, -116, 140, 116])}"/>
<filter id="pinpoint-blur" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="7"/></filter>
</defs>
<g id="pinpoint-bg">
<rect width="300" height="400" fill="url(#pinpoint-sky)"/>
<g transform="${tilt}" fill="none" stroke="#ffd9a8">${repeat(7, (i) => `<circle r="${150 + i * 46}" opacity="${(0.2 - i * 0.022).toFixed(2)}"/>`)}
<g opacity=".13">${repeat(12, (i) => `<path d="M${f(Math.cos(i * 15 * rad) * 460)},${f(Math.sin(i * 15 * rad) * 460)} L${f(-Math.cos(i * 15 * rad) * 460)},${f(-Math.sin(i * 15 * rad) * 460)}"/>`)}</g></g>
${repeat(26, () => `<circle cx="${(rnd() * 300).toFixed(0)}" cy="${(rnd() * 400).toFixed(0)}" r="${(rnd() * 1.2 + 0.3).toFixed(1)}" fill="#ffe9c8" opacity="${(rnd() * 0.45 + 0.1).toFixed(2)}"/>`)}
</g>
<g id="pinpoint-mid">
<g transform="translate(6 20)"><g transform="${tilt}"><use href="#pinpoint-au" fill="#140403" opacity=".55" filter="url(#pinpoint-blur)"/></g></g>
<g transform="translate(0 9)"><g transform="${tilt}"><use href="#pinpoint-au" fill="#6e2210" stroke="#6e2210" stroke-width="2" stroke-linejoin="round"/></g></g>
<g transform="translate(0 5)"><g transform="${tilt}"><use href="#pinpoint-au" fill="#9a3a18" stroke="#9a3a18" stroke-width="2" stroke-linejoin="round"/></g></g>
<g transform="${tilt}"><use href="#pinpoint-au" fill="url(#pinpoint-land)" stroke="#fff3d0" stroke-width="1.6" stroke-linejoin="round"/>
<g fill="none" stroke="#fff6dc">${repeat(5, (i) => `<circle cy="-12" r="${18 + i * 27}" stroke-width="${i ? 2 : 3.4}" opacity="${(0.95 - i * 0.17).toFixed(2)}"${i % 2 ? ' stroke-dasharray="5 7"' : ""}/>`)}</g>
<path d="M-150,-12 H150 M0,-162 V138" stroke="#fff6dc" stroke-width="1.6" stroke-dasharray="3 6" opacity=".55"/></g>
<circle cx="${tx}" cy="${ty}" r="62" fill="url(#pinpoint-halo)"/>
<path d="M${tx - 46},30 L${tx - 54},150 M${tx + 46},22 L${tx + 54},150 M${tx - 70},70 V140 M${tx + 72},64 V136" stroke="url(#pinpoint-trail)" stroke-width="2.4" stroke-linecap="round" fill="none"/>
</g>
<g id="pinpoint-hero">
<ellipse cx="${tx + 20}" cy="${ty + 7}" rx="34" ry="9" fill="#1a0503" opacity=".55" transform="rotate(14 ${tx} ${ty})"/>
<g stroke="#fff6dc" stroke-linecap="round">${repeat(11, (i) => { const a = (188 + i * 16.5 + rnd() * 6) * rad, l0 = 12 + rnd() * 5, l1 = l0 + 8 + rnd() * 14; return `<path d="M${f(tx + Math.cos(a) * l0 * 1.5)},${f(ty + Math.sin(a) * l0 * 0.55)} L${f(tx + Math.cos(a) * l1 * 1.5)},${f(ty + Math.sin(a) * l1 * 0.7)}" stroke-width="${f(1.1 + rnd() * 1.2)}" opacity="${f(0.5 + rnd() * 0.5)}"/>`; })}</g>
<g transform="translate(${tx} ${ty})">
<path d="${pin}" fill="#7a2a00" transform="translate(5 3)"/>
<path d="${pin}" fill="url(#pinpoint-pin)" stroke="#fff6d0" stroke-width="1.6"/>
<path d="${pin}" fill="url(#pinpoint-side)"/>
<path d="M-12,-30 C-28,-52 -45,-74 -45,-104" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".35"/>
<circle cy="-108" r="26" fill="#7a2a00"/><circle cx="1.5" cy="-106.5" r="23.5" fill="url(#pinpoint-hole)"/>
<circle cy="-107" r="11.5" fill="url(#pinpoint-gem)"/><circle cx="-3.5" cy="-111" r="3" fill="#fff" opacity=".9"/>
<path d="M-42,-128 A48,48 0 0 1 -6,-155" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".75"/>
<circle cx="10" cy="-155" r="3" fill="#fff" opacity=".8"/>
</g>
<circle cx="${tx}" cy="${ty}" r="4.5" fill="#fff"/>
${repeat(10, () => `<circle cx="${(30 + rnd() * 240).toFixed(0)}" cy="${(150 + rnd() * 140).toFixed(0)}" r="${(rnd() * 1.6 + 0.6).toFixed(1)}" fill="#fff0c4" opacity="${(rnd() * 0.5 + 0.35).toFixed(2)}"/>`)}
</g>`;
};
