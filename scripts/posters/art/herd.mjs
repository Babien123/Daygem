/** Herd: a golden lantern drives a flock of bright-eyed wisps across the dark toward a glowing dashed ring. */
export default ({ rnd, repeat }) => {
  const lx = 70, ly = 258, gx = 212, gy = 104;
  const wisp = (x, y, s, c) => { const a = Math.atan2(y - ly, x - lx), deg = (a * 180) / Math.PI; return `<g transform="translate(${x} ${y}) rotate(${deg.toFixed(0)}) scale(${s})"><circle r="26" fill="${c}" opacity=".3"/><path d="M-44,0 Q-18,-13 2,-13 A13,13 0 0 1 2,13 Q-18,13 -44,0Z" fill="${c}" opacity=".75"/><circle cx="2" r="12" fill="#fbf8ff"/><path d="M-6,-8 A12,12 0 0 1 8,-10" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round"/><ellipse cx="5" cy="-4" rx="1.9" ry="2.6" fill="#1a1530"/><ellipse cx="5" cy="4" rx="1.9" ry="2.6" fill="#1a1530"/></g>`; };
  return `<defs>
<radialGradient id="herd-sky" cx="50%" cy="50%" r="85%"><stop offset="0" stop-color="#16464a"/><stop offset=".5" stop-color="#0a2233"/><stop offset="1" stop-color="#03070f"/></radialGradient>
<radialGradient id="herd-pool" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#ffe9a8" stop-opacity=".85"/><stop offset=".35" stop-color="#ffc24d" stop-opacity=".4"/><stop offset=".7" stop-color="#ff9a2e" stop-opacity=".12"/><stop offset="1" stop-color="#ff9a2e" stop-opacity="0"/></radialGradient>
<radialGradient id="herd-goal" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#7dffd6" stop-opacity=".55"/><stop offset=".7" stop-color="#2fd9a6" stop-opacity=".2"/><stop offset="1" stop-color="#2fd9a6" stop-opacity="0"/></radialGradient>
<radialGradient id="herd-orb" cx="36%" cy="30%" r="80%"><stop offset="0" stop-color="#fff"/><stop offset=".45" stop-color="#ffe27a"/><stop offset="1" stop-color="#e07a10"/></radialGradient>
<linearGradient id="herd-rock" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#5a6f9c"/><stop offset=".5" stop-color="#27304f"/><stop offset="1" stop-color="#0c1020"/></linearGradient>
</defs>
<g id="herd-bg">
<rect width="300" height="400" fill="url(#herd-sky)"/>
<g stroke="#8fe0c8" stroke-linecap="round" opacity=".22">${repeat(60, () => { const x = rnd() * 300, y = rnd() * 400; return `<path d="M${x.toFixed(0)},${y.toFixed(0)} l${(rnd() * 4 - 2).toFixed(1)},-${(rnd() * 5 + 3).toFixed(1)}" stroke-width="1.1"/>`; })}</g>
${repeat(26, () => `<circle cx="${(rnd() * 300).toFixed(0)}" cy="${(rnd() * 400).toFixed(0)}" r="${(rnd() * 1.3 + 0.3).toFixed(1)}" fill="#dffff4" opacity="${(rnd() * 0.45 + 0.1).toFixed(2)}"/>`)}
</g>
<g id="herd-mid">
<circle cx="${lx}" cy="${ly}" r="190" fill="url(#herd-pool)"/>
<g fill="none" stroke="#ffe9a8">${repeat(4, (i) => `<circle cx="${lx}" cy="${ly}" r="${64 + i * 34}" stroke-width="1.2" opacity="${(0.3 - i * 0.06).toFixed(2)}"/>`)}</g>
<circle cx="${gx}" cy="${gy}" r="82" fill="url(#herd-goal)"/>
<circle cx="${gx}" cy="${gy}" r="52" fill="#0b3a3a" opacity=".35"/>
<circle cx="${gx}" cy="${gy}" r="52" fill="none" stroke="#2fd9a6" stroke-width="11" opacity=".3"/>
<circle cx="${gx}" cy="${gy}" r="52" fill="none" stroke="#b6ffe6" stroke-width="4.5" stroke-dasharray="25 11.3" stroke-linecap="round"/>
<circle cx="${gx}" cy="${gy}" r="60" fill="none" stroke="#7dffd6" stroke-width="1" opacity=".6"/>
<path d="M232,268 l20,-16 l24,4 l10,20 l-20,16 l-28,-4Z" fill="url(#herd-rock)" stroke="#8fa3d8" stroke-width="1.2"/><path d="M232,268 l20,-16 l24,4 l-14,12Z" fill="#fff" opacity=".14"/>
<path d="M22,96 l14,-12 l18,6 l2,16 l-16,10 l-16,-6Z" fill="url(#herd-rock)" stroke="#8fa3d8" stroke-width="1.2"/>
</g>
<g id="herd-hero">
${wisp(218, 108, 0.95, "#72b0f5")}${wisp(132, 142, 1.05, "#ff8fc0")}${wisp(184, 176, 1.15, "#a497ff")}${wisp(118, 198, 0.9, "#5fe0b8")}${wisp(196, 232, 0.85, "#ffb86b")}${wisp(150, 100, 0.7, "#8fe6ff")}
<g stroke="#fff6dc" stroke-linecap="round" stroke-width="2.2">${repeat(12, (i) => { const a = i * Math.PI / 6 + 0.2; return `<path d="M${(lx + Math.cos(a) * 34).toFixed(1)},${(ly + Math.sin(a) * 34).toFixed(1)} L${(lx + Math.cos(a) * (43 + (i % 2) * 9)).toFixed(1)},${(ly + Math.sin(a) * (43 + (i % 2) * 9)).toFixed(1)}" opacity="${i % 2 ? 0.9 : 0.5}"/>`; })}</g>
<circle cx="${lx}" cy="${ly + 4}" r="26" fill="#1a0a02" opacity=".45"/>
<circle cx="${lx}" cy="${ly}" r="24" fill="url(#herd-orb)"/>
<circle cx="${lx}" cy="${ly}" r="29" fill="none" stroke="#fff6dc" stroke-width="2.6"/>
<circle cx="${lx}" cy="${ly}" r="9" fill="#fffbe6"/>
<circle cx="${lx - 9}" cy="${ly - 10}" r="4" fill="#fff" opacity=".9"/>
</g>`;
};
