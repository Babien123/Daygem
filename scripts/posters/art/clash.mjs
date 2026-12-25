/** Clash: the word BLUE printed in hot red ink on a glass card; four colour keys below, the red one just pressed. */
export default ({ rnd, repeat }) => {
  const keys = [["#ff9a8a", "#ff4d42", "#8f0f1e"], ["#9cc4ff", "#3f7dff", "#12308f"], ["#9dffc5", "#2fcf7a", "#0a6b3c"], ["#fff2a8", "#ffcf33", "#a86a05"]];
  return `<defs>
<radialGradient id="clash-sky" cx="50%" cy="40%" r="85%"><stop offset="0" stop-color="#4b2a6e"/><stop offset=".5" stop-color="#22123f"/><stop offset="1" stop-color="#090514"/></radialGradient>
${repeat(4, (i) => `<radialGradient id="clash-b${i}" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="${keys[i][1]}" stop-opacity=".55"/><stop offset="1" stop-color="${keys[i][1]}" stop-opacity="0"/></radialGradient><linearGradient id="clash-k${i}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${keys[i][0]}"/><stop offset=".5" stop-color="${keys[i][1]}"/><stop offset="1" stop-color="${keys[i][2]}"/></linearGradient>`)}
<linearGradient id="clash-card" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fffaf2"/><stop offset=".6" stop-color="#efe4dc"/><stop offset="1" stop-color="#c9b6c4"/></linearGradient>
<linearGradient id="clash-ink" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff6a4e"/><stop offset="1" stop-color="#d4142c"/></linearGradient>
<filter id="clash-blur" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="10"/></filter>
</defs>
<g id="clash-bg">
<rect width="300" height="400" fill="url(#clash-sky)"/>
<circle cx="20" cy="40" r="150" fill="url(#clash-b1)"/><circle cx="290" cy="60" r="140" fill="url(#clash-b0)"/>
<circle cx="10" cy="330" r="130" fill="url(#clash-b2)" opacity=".7"/><circle cx="300" cy="340" r="140" fill="url(#clash-b3)" opacity=".55"/>
<g stroke-linecap="round" opacity=".3">${repeat(20, (i) => `<path d="M${(-30 + rnd() * 260).toFixed(0)},${14 + i * 19} h${(30 + rnd() * 100).toFixed(0)}" stroke="${keys[i % 4][0]}" stroke-width="${(rnd() * 1.8 + 0.6).toFixed(1)}"/>`)}</g>
${repeat(24, () => `<circle cx="${(rnd() * 300).toFixed(0)}" cy="${(rnd() * 400).toFixed(0)}" r="${(rnd() * 1.2 + 0.3).toFixed(1)}" fill="#f0e3ff" opacity="${(rnd() * 0.45 + 0.1).toFixed(2)}"/>`)}
</g>
<g id="clash-mid">
<ellipse cx="150" cy="318" rx="124" ry="15" fill="#04020a" opacity=".65"/>
<g transform="rotate(-6 150 130)">
<rect x="30" y="74" width="240" height="124" rx="22" fill="#3f7dff" opacity=".8" transform="translate(-9 -7) rotate(-3 150 130)"/>
<rect x="30" y="74" width="240" height="124" rx="22" fill="#ff4d42" opacity=".5" filter="url(#clash-blur)"/>
</g>
</g>
<g id="clash-hero">
<g transform="rotate(-6 150 130)">
<rect x="37" y="84" width="240" height="124" rx="22" fill="#12061f" opacity=".7"/>
<rect x="30" y="74" width="240" height="124" rx="22" fill="url(#clash-card)"/>
<rect x="31.2" y="75.2" width="237.6" height="121.6" rx="21" fill="none" stroke="#fff" stroke-width="2"/>
<path d="M52,74 L170,74 L110,198 L52,198Z" fill="#fff" opacity=".35"/>
<text x="150" y="163" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-weight="900" font-size="78" letter-spacing="-2" fill="#3f7dff" opacity=".35" transform="translate(-4 -3)">BLUE</text>
<text x="150" y="163" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-weight="900" font-size="78" letter-spacing="-2" fill="url(#clash-ink)" stroke="#8f0f1e" stroke-width="1.2">BLUE</text>
<path d="M50,81 h110" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/>
</g>
<circle cx="63" cy="252" r="46" fill="#ff4d42" opacity=".7" filter="url(#clash-blur)"/>
${repeat(4, (i) => { const x = 36 + i * 58, d = i ? 0 : 5; return `<rect x="${x}" y="232" width="54" height="50" rx="13" fill="${keys[i][2]}"/><rect x="${x}" y="${224 + d}" width="54" height="50" rx="13" fill="url(#clash-k${i})"/><rect x="${x + 1.2}" y="${225.2 + d}" width="51.6" height="47.6" rx="12" fill="none" stroke="#fff" stroke-opacity="${i ? 0.4 : 0.95}" stroke-width="1.6"/><path d="M${x + 12},${231 + d} h22" stroke="#fff" stroke-width="2.2" stroke-linecap="round" opacity=".7"/>`; })}
<g fill="none" stroke="#fff"><circle cx="63" cy="254" r="15" stroke-width="3"/><circle cx="63" cy="254" r="36" stroke-width="2" opacity=".6"/><circle cx="63" cy="254" r="48" stroke-width="1.2" opacity=".3"/></g>
<circle cx="63" cy="254" r="7" fill="#fff"/>
<g stroke="#fff1d6" stroke-linecap="round" stroke-width="2.6">${repeat(7, (i) => { const a = (150 + i * 30) * Math.PI / 180; return `<path d="M${(63 + Math.cos(a) * 40).toFixed(1)},${(250 + Math.sin(a) * 40).toFixed(1)} L${(63 + Math.cos(a) * (50 + (i % 2) * 8)).toFixed(1)},${(250 + Math.sin(a) * (50 + (i % 2) * 8)).toFixed(1)}" opacity="${i % 2 ? 0.9 : 0.55}"/>`; })}</g>
${repeat(10, () => `<circle cx="${(30 + rnd() * 240).toFixed(0)}" cy="${(40 + rnd() * 180).toFixed(0)}" r="${(rnd() * 1.8 + 0.6).toFixed(1)}" fill="#fff" opacity="${(rnd() * 0.5 + 0.3).toFixed(2)}"/>`)}
</g>`;
};
