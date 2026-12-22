/** Fulcrum: a heavy crescent hung from a pin, mid-swing, its balance point glowing in the hollow. */
export default ({ rnd, repeat }) => {
  const px = 100, py = 80, sc = 1.12, ang = 38, rest = 55.3, rad = Math.PI / 180;
  const D = "M93.4,128.6 A88,88 0 1 0 206.6,128.6 A74,74 0 1 1 93.4,128.6Z";
  const T = (a) => `translate(${px} ${py}) rotate(${a}) scale(${sc}) translate(-72 -190)`;
  const com = (a) => { const q = 94.9 * sc, t = (34.7 + a) * rad; return [px + Math.cos(t) * q, py + Math.sin(t) * q]; };
  const [gx, gy] = com(ang), [rx, ry] = com(rest), q = 94.9 * sc;
  const pt = (a, k) => `${(px + Math.cos((34.7 + a) * rad) * k).toFixed(1)},${(py + Math.sin((34.7 + a) * rad) * k).toFixed(1)}`;
  return `<defs>
<radialGradient id="fulcrum-sky" cx="42%" cy="36%" r="95%"><stop offset="0" stop-color="#2f8f96"/><stop offset=".42" stop-color="#12474f"/><stop offset="1" stop-color="#030f14"/></radialGradient>
<linearGradient id="fulcrum-body" gradientUnits="userSpaceOnUse" x1="70" y1="120" x2="230" y2="280"><stop offset="0" stop-color="#fff8e4"/><stop offset=".35" stop-color="#ffcf7a"/><stop offset=".7" stop-color="#e58a2e"/><stop offset="1" stop-color="#8a3d10"/></linearGradient>
<radialGradient id="fulcrum-halo"><stop offset="0" stop-color="#ffe9a0" stop-opacity=".95"/><stop offset=".3" stop-color="#ffd25a" stop-opacity=".45"/><stop offset="1" stop-color="#ffd25a" stop-opacity="0"/></radialGradient>
<radialGradient id="fulcrum-back"><stop offset="0" stop-color="#7df0e0" stop-opacity=".4"/><stop offset="1" stop-color="#7df0e0" stop-opacity="0"/></radialGradient>
<radialGradient id="fulcrum-pin" cx="34%" cy="28%" r="80%"><stop offset="0" stop-color="#ffffff"/><stop offset=".45" stop-color="#ff7a8a"/><stop offset="1" stop-color="#8a1230"/></radialGradient>
<filter id="fulcrum-blur" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="8"/></filter>
</defs>
<g id="fulcrum-bg">
<rect width="300" height="400" fill="url(#fulcrum-sky)"/>
<g fill="none" stroke="#aef5ec" stroke-width=".8" opacity=".13">${repeat(8, (i) => `<circle cx="${px}" cy="${py}" r="${60 + i * 44}"/>`)}</g>
<g stroke="#aef5ec" stroke-width=".7" opacity=".1">${repeat(8, (i) => `<path d="M${i * 40 + 10},0 V400"/>`)}${repeat(10, (i) => `<path d="M0,${i * 40 + 20} H300"/>`)}</g>
${repeat(30, () => `<circle cx="${(rnd() * 300).toFixed(0)}" cy="${(rnd() * 400).toFixed(0)}" r="${(rnd() * 1.2 + 0.3).toFixed(1)}" fill="#dffdf8" opacity="${(rnd() * 0.4 + 0.08).toFixed(2)}"/>`)}
</g>
<g id="fulcrum-mid">
<ellipse cx="160" cy="334" rx="104" ry="12" fill="#010809" opacity=".55"/>
<circle cx="168" cy="176" r="160" fill="url(#fulcrum-back)"/>
${repeat(3, (i) => `<path d="${D}" transform="${T(ang - 9 - i * 9)}" fill="#ffd9a0" opacity="${(0.13 - i * 0.035).toFixed(3)}"/>`)}
<path d="M${px},${py} V306" stroke="#ffe9a0" stroke-width="1.6" stroke-dasharray="2 6" stroke-linecap="round" opacity=".8"/>
<path d="M${pt(ang - 30, q)} A${q.toFixed(1)},${q.toFixed(1)} 0 0 1 ${pt(rest + 16, q)}" fill="none" stroke="#ffe9a0" stroke-width="1.2" opacity=".4"/>
</g>
<g id="fulcrum-hero">
<path d="${D}" transform="translate(7 10) ${T(ang)}" fill="#010809" opacity=".6" filter="url(#fulcrum-blur)"/>
<g transform="${T(ang)}">
<path d="${D}" fill="#5a2408" stroke="#5a2408" stroke-width="5" stroke-linejoin="round" transform="translate(5 3)"/>
<path d="${D}" fill="url(#fulcrum-body)" stroke="url(#fulcrum-body)" stroke-width="5" stroke-linejoin="round"/>
<path d="M150,284 A88,88 0 0 1 80,142" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round" opacity=".85" transform="rotate(-24 150 196)"/>
<path d="M96,226 A74,74 0 0 0 204,226" fill="none" stroke="#fff3d0" stroke-width="1.4" stroke-linecap="round" opacity=".55"/>
</g>
<circle cx="${rx.toFixed(1)}" cy="${ry.toFixed(1)}" r="9" fill="none" stroke="#fff3c8" stroke-width="1.6" stroke-dasharray="3 3" opacity=".9"/>
<path d="M${pt(ang + 4, q)} A${q.toFixed(1)},${q.toFixed(1)} 0 0 1 ${pt(rest - 5, q)}" fill="none" stroke="#fff3c8" stroke-width="2.4" stroke-linecap="round" stroke-dasharray="1 6"/>
<circle cx="${gx.toFixed(1)}" cy="${gy.toFixed(1)}" r="38" fill="url(#fulcrum-halo)"/>
<circle cx="${gx.toFixed(1)}" cy="${gy.toFixed(1)}" r="15" fill="none" stroke="#ffe9a0" stroke-width="1.4" opacity=".7"/>
<circle cx="${gx.toFixed(1)}" cy="${gy.toFixed(1)}" r="7.5" fill="#fff7d6" stroke="#ffc03a" stroke-width="2.5"/>
<path d="M${px},${py} L${gx.toFixed(1)},${gy.toFixed(1)}" stroke="#fff3c8" stroke-width="1" opacity=".45"/>
<circle cx="${px + 3}" cy="${py + 5}" r="11" fill="#2a0a02" opacity=".5"/>
<circle cx="${px}" cy="${py}" r="11" fill="url(#fulcrum-pin)"/><circle cx="${px - 3.5}" cy="${py - 4}" r="3" fill="#fff" opacity=".9"/>
</g>`;
};
