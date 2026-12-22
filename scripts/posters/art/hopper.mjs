/** Hopper: the little green square runner at the top of a hop between glowing pads, coins ahead, a saw and spikes waiting. */
export default ({ rnd, repeat }) => {
  const pad = (x, y, r, hot, k = 1) => { const ry = r * 0.36, t = r * 0.26; return `<ellipse cx="${x}" cy="${(y + t + ry * 0.9).toFixed(0)}" rx="${(r * 1.1).toFixed(0)}" ry="${(ry * 0.9).toFixed(0)}" fill="#010d0c" opacity=".55"/>
<path d="M${x - r},${y} v${t.toFixed(1)} a${r},${ry.toFixed(1)} 0 0 0 ${2 * r},0 v${(-t).toFixed(1)}Z" fill="url(#hopper-side)"/>
<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${ry.toFixed(1)}" fill="url(#hopper-${hot ? "hot" : "top"})"/>
<ellipse cx="${x}" cy="${y}" rx="${r - 1}" ry="${(ry - 0.6).toFixed(1)}" fill="none" stroke="#d6fff4" stroke-width="${(1.6 * k).toFixed(1)}" opacity=".8"/>
<ellipse cx="${x}" cy="${y}" rx="${(r * 0.6).toFixed(1)}" ry="${(ry * 0.6).toFixed(1)}" fill="none" stroke="#eafffa" stroke-width="1" opacity=".35"/>
<path d="M${x - r},${y + t * 0.5} a${r},${ry.toFixed(1)} 0 0 0 ${2 * r},0" fill="none" stroke="#7dffe0" stroke-width="1" opacity=".4"/>`; };
  const coin = (x, y, r) => `<ellipse cx="${x + 1.5}" cy="${y + 2}" rx="${r * 0.8}" ry="${r}" fill="#8a5a06"/><ellipse cx="${x}" cy="${y}" rx="${r * 0.8}" ry="${r}" fill="url(#hopper-coin)"/><ellipse cx="${x}" cy="${y}" rx="${r * 0.48}" ry="${r * 0.64}" fill="none" stroke="#fff6c2" stroke-width="1.2" opacity=".8"/>`;
  const sq = (s, rx) => `x="${-s / 2}" y="${-s / 2}" width="${s}" height="${s}" rx="${rx}"`;
  return `<defs>
<radialGradient id="hopper-sky" cx="46%" cy="36%" r="88%"><stop offset="0" stop-color="#17908a"/><stop offset=".5" stop-color="#0a4a50"/><stop offset="1" stop-color="#021318"/></radialGradient>
<radialGradient id="hopper-halo" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#e6ff8a" stop-opacity=".7"/><stop offset=".5" stop-color="#8fe83a" stop-opacity=".2"/><stop offset="1" stop-color="#8fe83a" stop-opacity="0"/></radialGradient>
<linearGradient id="hopper-c" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f4ffb8"/><stop offset=".45" stop-color="#b4f03c"/><stop offset="1" stop-color="#4fae12"/></linearGradient>
<linearGradient id="hopper-sheen" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".6"/><stop offset=".4" stop-color="#fff" stop-opacity="0"/></linearGradient>
<linearGradient id="hopper-top" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#5fe8c4"/><stop offset="1" stop-color="#11806e"/></linearGradient>
<linearGradient id="hopper-hot" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#b8fff0"/><stop offset="1" stop-color="#1fc79a"/></linearGradient>
<linearGradient id="hopper-side" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#14786a"/><stop offset=".5" stop-color="#0a4a44"/><stop offset="1" stop-color="#04201f"/></linearGradient>
<linearGradient id="hopper-coin" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff7c4"/><stop offset=".5" stop-color="#ffcf3a"/><stop offset="1" stop-color="#d98a0c"/></linearGradient>
<linearGradient id="hopper-saw" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f4f6fb"/><stop offset=".5" stop-color="#aab0c0"/><stop offset="1" stop-color="#565c70"/></linearGradient>
<filter id="hopper-blur" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="8"/></filter>
</defs>
<g id="hopper-bg">
<rect width="300" height="400" fill="url(#hopper-sky)"/>
<path d="M0,0 L110,0 L250,400 L60,400Z" fill="#9ff5e0" opacity=".05"/>
<g fill="none" stroke="#9ff5e0" opacity=".13">${repeat(9, (i) => `<ellipse cx="150" cy="${96 + i * 38}" rx="${50 + i * 32}" ry="${8 + i * 5.5}"/>`)}</g>
<g stroke="#c8fff2" stroke-linecap="round">${repeat(14, () => `<path d="M${(rnd() * 300).toFixed(0)},${(rnd() * 300).toFixed(0)} h-${(14 + rnd() * 50).toFixed(0)}" stroke-width="${(rnd() * 1.4 + 0.4).toFixed(1)}" opacity="${(rnd() * 0.16 + 0.05).toFixed(2)}"/>`)}</g>
${repeat(26, () => `<circle cx="${(rnd() * 300).toFixed(0)}" cy="${(rnd() * 400).toFixed(0)}" r="${(rnd() * 1.3 + 0.3).toFixed(1)}" fill="#dcfff6" opacity="${(rnd() * 0.45 + 0.1).toFixed(2)}"/>`)}
</g>
<g id="hopper-mid">
${pad(118, 84, 17, 0, 0.6)}${pad(226, 124, 25, 0, 0.8)}
<g transform="translate(228 100)"><g fill="none" stroke="#e8ecf5" stroke-linecap="round" opacity=".5"><path d="M-27,-12 a30,30 0 0 1 16,-16" stroke-width="2"/><path d="M27,10 a30,30 0 0 1 -14,17" stroke-width="1.4"/></g>
<path d="${repeat(10, (i) => { const a = i * 0.628; const p = (q, r) => `${(Math.cos(q) * r).toFixed(1)},${(Math.sin(q) * r).toFixed(1)}`; return `${i ? "L" : "M"}${p(a, 16)} L${p(a + 0.2, 23)} L${p(a + 0.42, 16)}`; })}Z" fill="url(#hopper-saw)" stroke="#fff" stroke-width=".8" stroke-opacity=".6"/><circle r="9" fill="none" stroke="#3a3f52" stroke-width="1.4" opacity=".6"/><circle r="4.5" fill="#23263a"/></g>
${pad(74, 196, 31, 0, 0.9)}
<path d="M52,190 l7,-19 l7,19Z M68,190 l7,-22 l7,22Z M84,190 l7,-18 l7,18Z" fill="#ff6a5c" stroke="#ffd0c8" stroke-width="1" stroke-linejoin="round"/><path d="M57,190 l2,-16 M73,190 l2,-18 M89,190 l2,-15" stroke="#fff" stroke-width="1.2" opacity=".6"/>
${pad(62, 318, 54, 0)}
<circle cx="150" cy="170" r="120" fill="url(#hopper-halo)"/>
<path d="M62,300 Q96,96 208,232" fill="none" stroke="#e6ff8a" stroke-width="3" stroke-dasharray="1 10" stroke-linecap="round" opacity=".9"/>
</g>
<g id="hopper-hero">
${pad(214, 258, 50, 1)}
<ellipse cx="214" cy="258" rx="26" ry="8" fill="#03241f" opacity=".4"/>
<g fill="none" stroke="#e6ff8a" stroke-linecap="round" opacity=".5"><path d="M74,266 v-34 M60,276 v-22 M88,280 v-20" stroke-width="2"/></g>
${repeat(3, (i) => `<rect ${sq(40 + i * 7, 12 + i * 2)} fill="#d8ff7a" fill-opacity=".12" stroke="#e6ff8a" stroke-width="1.4" opacity="${(0.25 + i * 0.15).toFixed(2)}" transform="translate(${[72, 86, 106][i]} ${[246, 214, 186][i]}) rotate(${-34 + i * 14})"/>`)}
<g transform="translate(144 158) rotate(12) scale(1.22)">
<rect ${sq(70, 20)} fill="#b8ff4a" opacity=".5" filter="url(#hopper-blur)"/>
<rect ${sq(70, 20)} fill="#1f5a08" transform="translate(5 8)"/>
<rect ${sq(70, 20)} fill="url(#hopper-c)"/><rect ${sq(70, 20)} fill="url(#hopper-sheen)"/>
<rect ${sq(67.6, 19)} fill="none" stroke="#fff" stroke-opacity=".7" stroke-width="1.8"/>
<path d="M-24,-27 h30" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".85"/>
<ellipse cx="-8" cy="-5" rx="7" ry="8.5" fill="#0a2b14"/><ellipse cx="17" cy="-5" rx="7" ry="8.5" fill="#0a2b14"/>
<circle cx="-5.5" cy="-8.5" r="2.8" fill="#fff"/><circle cx="19.5" cy="-8.5" r="2.8" fill="#fff"/>
<path d="M-4,12 q9,9 18,0" fill="none" stroke="#0a2b14" stroke-width="3.4" stroke-linecap="round"/>
<ellipse cx="-22" cy="9" rx="5" ry="3" fill="#ff8a6a" opacity=".45"/><ellipse cx="30" cy="9" rx="4" ry="3" fill="#ff8a6a" opacity=".4"/>
</g>
${coin(206, 158, 9)}${coin(222, 182, 9)}${coin(230, 208, 9)}
<g fill="#fff"><path d="M84,104 l3,9 l9,3 l-9,3 l-3,9 l-3,-9 l-9,-3 l9,-3Z"/><path d="M256,206 l2,6 l6,2 l-6,2 l-2,6 l-2,-6 l-6,-2 l6,-2Z" opacity=".8"/></g>
${repeat(9, () => `<circle cx="${(50 + rnd() * 200).toFixed(0)}" cy="${(50 + rnd() * 220).toFixed(0)}" r="${(rnd() * 1.8 + 0.6).toFixed(1)}" fill="#f1ffc4" opacity="${(rnd() * 0.6 + 0.3).toFixed(2)}"/>`)}
</g>`;
};
