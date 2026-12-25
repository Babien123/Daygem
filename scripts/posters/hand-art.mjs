/* Hand-drawn poster art for the flagship games (300x400). Pure SVG strings, built into public/posters by build-covers.mjs. */
const R=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('');
let seed=7; const rnd=()=>{seed=(seed*16807)%2147483647;return (seed%10000)/10000};
const IT="M78,118 L72,100 L88,84 L104,88 L114,72 L128,80 L142,62 L166,60 L176,72 L196,70 L204,86 L188,92 L176,100 L174,116 L182,136 L200,158 L212,184 L226,200 L244,198 L240,210 L262,228 L284,246 L292,264 L280,262 L268,248 L252,250 L244,264 L252,282 L250,300 L236,322 L226,318 L232,298 L228,278 L214,262 L198,246 L180,232 L160,210 L142,186 L128,160 L118,138 L104,126 L90,130 Z M168,326 L196,318 L222,324 L216,340 L220,356 L204,352 L182,342 L166,336 Z M92,216 L108,208 L114,226 L112,256 L100,266 L90,256 L88,232 Z";

const ART={};

ART.outline=()=>`<defs>
<radialGradient id="ol-bg" cx="50%" cy="44%" r="78%"><stop offset="0" stop-color="#23768c"/><stop offset=".5" stop-color="#0d3550"/><stop offset="1" stop-color="#04101b"/></radialGradient>
<linearGradient id="ol-land" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff0b8"/><stop offset=".45" stop-color="#ffb24d"/><stop offset="1" stop-color="#ec5a3c"/></linearGradient>
<clipPath id="ol-clip"><path d="${IT}"/></clipPath>
<filter id="ol-blur" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="14"/></filter></defs>
<rect width="300" height="400" fill="url(#ol-bg)"/>
<g fill="none" stroke="#a9ecff" stroke-width="1">${R(6,i=>`<circle cx="150" cy="200" r="${46+i*44}" opacity="${.13-i*.016}"/>`)}
${R(5,i=>`<ellipse cx="150" cy="200" rx="${30+i*56}" ry="270" opacity=".07"/>`)}
<path d="M-10,118 Q150,78 310,118 M-10,290 Q150,330 310,290" opacity=".1"/></g>
${R(34,()=>`<circle cx="${(rnd()*300).toFixed(0)}" cy="${(rnd()*400).toFixed(0)}" r="${(rnd()*1.1+.3).toFixed(1)}" fill="#d9f6ff" opacity="${(rnd()*.5+.1).toFixed(2)}"/>`)}
<path d="M28,332 Q120,250 150,372" fill="none" stroke="#ffd08a" stroke-width="1.4" stroke-dasharray="2 6" stroke-linecap="round" opacity=".55"/>
<g transform="translate(150 198) scale(.93) translate(-182 -208)">
<path d="${IT}" fill="#ffb24d" opacity=".5" filter="url(#ol-blur)"/>
<g fill="none" stroke="#ffc978" stroke-linejoin="round"><path d="${IT}" stroke-width="62" opacity=".045"/><path d="${IT}" stroke-width="40" opacity=".07"/><path d="${IT}" stroke-width="20" opacity=".12"/></g>
<path d="${IT}" transform="translate(7 11)" fill="#020a12" opacity=".55"/>
<path d="${IT}" fill="url(#ol-land)" stroke="url(#ol-land)" stroke-width="3" stroke-linejoin="round"/>
<g clip-path="url(#ol-clip)"><g stroke="#fff" stroke-width="1" opacity=".22">${R(26,i=>`<path d="M${-60+i*18},380 L${140+i*18},40"/>`)}</g>
<path d="M60,40 L330,300 L330,40Z" fill="#fff" opacity=".12"/></g>
<path d="${IT}" fill="none" stroke="#fff6d8" stroke-width="1.6" stroke-linejoin="round" opacity=".9"/>
</g>
<g transform="translate(44 62)" fill="none" stroke="#bfefff" opacity=".75"><circle r="15" stroke-width="1"/><path d="M0,-21 L4,-4 L21,0 L4,4 L0,21 L-4,4 L-21,0 L-4,-4Z" fill="#bfefff" stroke="none" opacity=".9"/></g>`;

ART.echo=()=>{const pos=[-95,-29,37];const cols=['#7a55ec','#6845dc','#8d68f5','#5d3bcf','#7450e6','#ff74d0','#b9a0ff','#6a47de','#5a39c9'];
const T='scale(1 .6) rotate(45)';
return `<defs>
<radialGradient id="ec-bg" cx="50%" cy="46%" r="80%"><stop offset="0" stop-color="#6a35cc"/><stop offset=".5" stop-color="#2d1270"/><stop offset="1" stop-color="#0a0320"/></radialGradient>
<linearGradient id="ec-beam" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#fff" stop-opacity=".7"/><stop offset="1" stop-color="#cdb5ff" stop-opacity="0"/></linearGradient>
<linearGradient id="ec-lit" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#d7c4ff"/></linearGradient>
<filter id="ec-blur" x="-80%" y="-80%" width="260%" height="260%"><feGaussianBlur stdDeviation="13"/></filter></defs>
<rect width="300" height="400" fill="url(#ec-bg)"/>
<g fill="none" stroke="#c9a8ff">${R(7,i=>`<ellipse cx="150" cy="222" rx="${70+i*34}" ry="${(70+i*34)*.6}" stroke-width="${i<2?1.6:1}" opacity="${(.34-i*.045).toFixed(2)}"/>`)}</g>
${R(30,()=>`<circle cx="${(rnd()*300).toFixed(0)}" cy="${(rnd()*400).toFixed(0)}" r="${(rnd()*1.4+.4).toFixed(1)}" fill="#e7d9ff" opacity="${(rnd()*.5+.1).toFixed(2)}"/>`)}
<ellipse cx="150" cy="250" rx="130" ry="60" fill="#05010f" opacity=".6" filter="url(#ec-blur)"/>
<g transform="translate(150 234) ${T}">${R(9,k=>`<rect x="${pos[k%3]}" y="${pos[(k/3)|0]}" width="58" height="58" rx="11" fill="#1a0a45"/>`)}</g>
<g transform="translate(150 226) ${T}">${R(9,k=>`<rect x="${pos[k%3]}" y="${pos[(k/3)|0]}" width="58" height="58" rx="11" fill="#2a1466"/>`)}</g>
<g transform="translate(150 218) ${T}">${R(9,k=>k==1?'':`<rect x="${pos[k%3]}" y="${pos[(k/3)|0]}" width="58" height="58" rx="11" fill="${cols[k]}" stroke="#fff" stroke-opacity=".28" stroke-width="1.4"/>`)}
<rect x="${pos[2]}" y="${pos[1]}" width="58" height="58" rx="11" fill="#fff" opacity=".18"/></g>
<ellipse cx="196.7" cy="182" rx="62" ry="38" fill="#d6c2ff" opacity=".75" filter="url(#ec-blur)"/>
<path d="M156,180 L238,180 L270,-10 L118,-10Z" fill="url(#ec-beam)" opacity=".5"/>
<g transform="translate(150 212) ${T}"><rect x="${pos[1]}" y="${pos[0]}" width="58" height="58" rx="11" fill="#b99cf5"/></g>
<g transform="translate(150 202) ${T}"><rect x="${pos[1]}" y="${pos[0]}" width="58" height="58" rx="11" fill="url(#ec-lit)" stroke="#fff" stroke-width="2"/></g>
<g fill="#fff">${R(9,i=>`<circle cx="${170+rnd()*56}" cy="${40+rnd()*120}" r="${(rnd()*1.6+.6).toFixed(1)}" opacity="${(rnd()*.6+.3).toFixed(2)}"/>`)}</g>`};

ART.flinch=()=>`<defs>
<linearGradient id="fl-bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#7a1424"/><stop offset=".48" stop-color="#1c0b12"/><stop offset="1" stop-color="#0a4a33"/></linearGradient>
<linearGradient id="fl-r" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ff8273"/><stop offset="1" stop-color="#b8212f"/></linearGradient>
<linearGradient id="fl-g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#7dffc0"/><stop offset="1" stop-color="#0f9e5f"/></linearGradient>
<filter id="fl-blur" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="18"/></filter></defs>
<rect width="300" height="400" fill="url(#fl-bg)"/>
<g stroke="#fff" stroke-linecap="round" opacity=".16">${R(14,i=>`<path d="M${-20+rnd()*120},${60+i*22} h${40+rnd()*90}" stroke-width="${(rnd()*2+1).toFixed(1)}"/>`)}</g>
<g transform="rotate(-10 104 188)"><rect x="46" y="112" width="124" height="176" rx="24" fill="#000" opacity=".4" transform="translate(6 12)"/>
<rect x="46" y="112" width="124" height="176" rx="24" fill="url(#fl-r)"/><rect x="46.8" y="112.8" width="122.4" height="174.4" rx="23" fill="none" stroke="#fff" stroke-opacity=".3" stroke-width="1.6"/>
<path d="M92,170 v60 M124,170 v60" stroke="#5d0c16" stroke-width="13" stroke-linecap="round" opacity=".55"/></g>
<rect x="126" y="110" width="150" height="210" rx="30" fill="#34f0a0" opacity=".6" filter="url(#fl-blur)"/>
<g transform="rotate(7 200 214)"><rect x="130" y="112" width="140" height="204" rx="26" fill="#000" opacity=".35" transform="translate(4 12)"/>
<rect x="130" y="112" width="140" height="204" rx="26" fill="url(#fl-g)"/><rect x="130.8" y="112.8" width="138.4" height="202.4" rx="25" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="1.6"/>
<path d="M130,138 a26,26 0 0 1 26,-26 h88 a26,26 0 0 1 26,26 v40 Q200,150 130,196Z" fill="#fff" opacity=".16"/>
<text x="200" y="232" text-anchor="middle" font-family="Bricolage Grotesque" font-weight="800" font-size="56" fill="#053322" letter-spacing="-2">212</text>
<text x="200" y="262" text-anchor="middle" font-family="Geist" font-weight="600" font-size="19" fill="#053322" opacity=".75">ms</text></g>
<path d="M150,52 L112,130 L138,130 L120,196 L176,108 L148,108 L168,52Z" fill="#fff6c9" opacity=".5" filter="url(#fl-blur)"/>
<path d="M150,52 L112,130 L138,130 L120,196 L176,108 L148,108 L168,52Z" fill="#fff3bf" stroke="#fff" stroke-width="1.5" stroke-linejoin="round"/>`;

ART.landmass=()=>{const A="M62,150 C70,96 128,66 176,84 C196,60 250,84 248,128 C276,160 262,214 226,226 C214,262 160,268 130,246 C86,254 48,206 62,150Z";const B="M150,262 C170,238 214,246 226,274 C246,296 226,338 196,336 C170,350 132,326 138,296 C132,282 140,268 150,262Z";
return `<defs><linearGradient id="lm-bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1c5a48"/><stop offset="1" stop-color="#071d1a"/></linearGradient>
<linearGradient id="lm-a" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fbeec2"/><stop offset="1" stop-color="#d9a860"/></linearGradient>
<linearGradient id="lm-b" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#6ff0d0"/><stop offset="1" stop-color="#149a8c"/></linearGradient></defs>
<rect width="300" height="400" fill="url(#lm-bg)"/>
<g fill="none" stroke="#8ff0cf" opacity=".12">${R(9,i=>`<path d="M-10,${30+i*44} q80,${i%2?-18:18} 160,0 t160,0"/>`)}</g>
<g fill="none" stroke="#f6e3ad" stroke-linejoin="round"><path d="${A}" stroke-width="44" opacity=".06"/><path d="${A}" stroke-width="22" opacity=".1"/></g>
<path d="${A}" transform="translate(6 10)" fill="#02100e" opacity=".5"/><path d="${A}" fill="url(#lm-a)"/>
<g fill="none" stroke="#8a5a20" opacity=".35">${R(4,i=>`<path d="${A}" transform="translate(156 164) scale(${.8-i*.18}) translate(-156 -164)" stroke-width="${1.2/(.8-i*.18)}"/>`)}</g>
<path d="${B}" transform="translate(5 8)" fill="#02100e" opacity=".5"/><path d="${B}" fill="url(#lm-b)" stroke="#d6fff4" stroke-width="1.5"/>
<g fill="none" stroke="#06463f" opacity=".4">${R(3,i=>`<path d="${B}" transform="translate(184 294) scale(${.74-i*.22}) translate(-184 -294)" stroke-width="${1.2/(.74-i*.22)}"/>`)}</g>
<g stroke="#fbeec2" stroke-width="1.5" opacity=".6"><path d="M30,360 h240"/>${R(13,i=>`<path d="M${30+i*20},360 v${i%4?-6:-12}"/>`)}</g>`};

ART.freehand=()=>`<defs><radialGradient id="fh-bg" cx="50%" cy="45%" r="80%"><stop offset="0" stop-color="#3a3060"/><stop offset="1" stop-color="#0c0a1c"/></radialGradient>
<linearGradient id="fh-s" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff1b0"/><stop offset=".5" stop-color="#ffc24a"/><stop offset="1" stop-color="#ff7d4d"/></linearGradient>
<filter id="fh-blur" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="10"/></filter></defs>
<rect width="300" height="400" fill="url(#fh-bg)"/>
<g stroke="#fff" opacity=".05">${R(15,i=>`<path d="M${i*22},0 V400"/>`)}${R(19,i=>`<path d="M0,${i*22} H300"/>`)}</g>
<circle cx="150" cy="196" r="96" fill="none" stroke="#fff" stroke-width="1.2" stroke-dasharray="3 7" opacity=".4"/>
<path d="M150,97 C212,92 252,140 249,198 C246,256 204,297 148,294 C92,291 50,250 54,192 C57,144 92,106 136,99" fill="none" stroke="#ffc24a" stroke-width="16" stroke-linecap="round" opacity=".5" filter="url(#fh-blur)"/>
<path d="M150,97 C212,92 252,140 249,198 C246,256 204,297 148,294 C92,291 50,250 54,192 C57,144 92,106 136,99" fill="none" stroke="url(#fh-s)" stroke-width="11" stroke-linecap="round"/>
<g transform="translate(136 99) rotate(-38)"><path d="M0,0 l14,-7 v14Z" fill="#f4dcb0"/><path d="M0,0 l6,-3 v6Z" fill="#2a2440"/><rect x="14" y="-7" width="88" height="14" fill="#ff7d4d"/><rect x="14" y="-7" width="88" height="5" fill="#ffa27a"/><rect x="102" y="-7" width="10" height="14" fill="#d8d8e6"/><rect x="112" y="-7" width="14" height="14" rx="4" fill="#ff9db0"/></g>
<text x="150" y="212" text-anchor="middle" font-family="Bricolage Grotesque" font-weight="800" font-size="46" fill="#fff" letter-spacing="-1.5">97%</text>`;

ART.ricochet=()=>`<defs><linearGradient id="rc-bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#16467c"/><stop offset="1" stop-color="#050d1f"/></linearGradient>
<radialGradient id="rc-ball" cx="35%" cy="30%" r="80%"><stop offset="0" stop-color="#fff4d0"/><stop offset=".5" stop-color="#ffa63d"/><stop offset="1" stop-color="#d9480f"/></radialGradient>
<filter id="rc-blur" x="-100%" y="-100%" width="300%" height="300%"><feGaussianBlur stdDeviation="9"/></filter></defs>
<rect width="300" height="400" fill="url(#rc-bg)"/>
<rect x="30" y="52" width="240" height="296" rx="18" fill="#03091a" opacity=".45"/><rect x="30" y="52" width="240" height="296" rx="18" fill="none" stroke="#7fd8ff" stroke-width="2" opacity=".7"/>
<g fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M56,330 L150,54 L268,200 L120,346 L32,236 L196,128" stroke="#4de1ff" stroke-width="10" opacity=".35" filter="url(#rc-blur)"/>
<path d="M56,330 L150,54" stroke="#4de1ff" stroke-width="2" opacity=".25"/><path d="M150,54 L268,200" stroke="#4de1ff" stroke-width="2.5" opacity=".4"/><path d="M268,200 L120,346" stroke="#4de1ff" stroke-width="3" opacity=".6"/><path d="M120,346 L32,236" stroke="#7ff0ff" stroke-width="3.5" opacity=".8"/><path d="M32,236 L196,128" stroke="#eaffff" stroke-width="4.5"/></g>
<g fill="none" stroke="#bff4ff">${[[150,54],[268,200],[120,346],[32,236]].map(([x,y],i)=>`<circle cx="${x}" cy="${y}" r="${7+i*2}" opacity="${.3+i*.15}" stroke-width="1.5"/><circle cx="${x}" cy="${y}" r="${15+i*3}" opacity="${.1+i*.07}"/>`).join('')}</g>
<rect x="196" y="250" width="46" height="46" rx="8" fill="#1d5fa8" stroke="#7fd8ff" stroke-opacity=".5"/><rect x="62" y="120" width="40" height="40" rx="8" fill="#1d5fa8" stroke="#7fd8ff" stroke-opacity=".5"/>
<circle cx="196" cy="128" r="26" fill="#ffa63d" opacity=".7" filter="url(#rc-blur)"/><circle cx="196" cy="128" r="17" fill="url(#rc-ball)"/>`;

ART.flags=()=>{const c=['#d62839','#f4f1de','#1d3f8f','#f2b632','#2a9d5c','#f4f1de','#d62839','#123072','#f2b632'];
return `<defs><linearGradient id="fg-sh" x1="0" y1="0" x2="1" y2="0">${R(7,i=>`<stop offset="${i/6}" stop-color="${i%2?'#fff':'#000'}" stop-opacity="${i%2?.16:.3}"/>`)}</linearGradient>
<linearGradient id="fg-v" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0a1230" stop-opacity=".1"/><stop offset="1" stop-color="#0a1230" stop-opacity=".75"/></linearGradient></defs>
<rect width="300" height="400" fill="#101c44"/>
<g transform="rotate(-24 150 200)">${R(9,i=>`<path d="M-140,${-60+i*60} C-40,${-100+i*60} 60,${-20+i*60} 160,${-60+i*60} S 360,${-100+i*60} 460,${-60+i*60} V${10+i*60} C360,${-30+i*60} 260,${40+i*60} 160,${0+i*60} S -40,${-40+i*60} -140,${0+i*60}Z" fill="${c[i]}"/>`)}
<rect x="-140" y="-120" width="600" height="640" fill="url(#fg-sh)"/></g>
<g transform="rotate(-24 150 200)"><g transform="translate(150 200)" fill="#f2b632">${R(5,i=>`<path transform="rotate(${i*72}) translate(0 -24)" d="M0,-7 L2,-2 L7,-2 L3,1 L4.5,6 L0,3 L-4.5,6 L-3,1 L-7,-2 L-2,-2Z"/>`)}</g></g>
<rect width="300" height="400" fill="url(#fg-v)"/>`};

ART.pinpoint=()=>`<defs><radialGradient id="pp-bg" cx="50%" cy="56%" r="80%"><stop offset="0" stop-color="#c2552e"/><stop offset=".55" stop-color="#6a2417"/><stop offset="1" stop-color="#1c0806"/></radialGradient>
<linearGradient id="pp-pin" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff3c4"/><stop offset="1" stop-color="#ffb72e"/></linearGradient>
<filter id="pp-blur" x="-100%" y="-100%" width="300%" height="300%"><feGaussianBlur stdDeviation="8"/></filter></defs>
<rect width="300" height="400" fill="url(#pp-bg)"/>
<g fill="none" stroke="#ffd9a8" transform="rotate(-16 150 236)">${R(9,i=>`<ellipse cx="${150+i*3}" cy="${236-i*2}" rx="${20+i*30}" ry="${12+i*19}" opacity="${(.5-i*.045).toFixed(2)}" stroke-width="${i<1?2:1.1}"/>`)}</g>
<g stroke="#ffe7c2" stroke-width="1" opacity=".35" stroke-dasharray="3 5"><path d="M150,0 V400 M0,236 H300"/></g>
<ellipse cx="150" cy="238" rx="26" ry="9" fill="#1c0806" opacity=".7" filter="url(#pp-blur)"/><ellipse cx="150" cy="237" rx="7" ry="3" fill="#1c0806"/>
<path d="M150,236 C128,196 96,172 96,134 A54,54 0 1 1 204,134 C204,172 172,196 150,236Z" fill="#000" opacity=".3" transform="translate(8 8)"/>
<path d="M150,236 C128,196 96,172 96,134 A54,54 0 1 1 204,134 C204,172 172,196 150,236Z" fill="url(#pp-pin)" stroke="#fff" stroke-width="1.5"/>
<circle cx="150" cy="134" r="21" fill="#6a2417"/><circle cx="150" cy="134" r="9" fill="#ffd166"/>
<path d="M112,112 A44,44 0 0 1 150,90" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".6"/>`;

ART.hopper=()=>`<defs><linearGradient id="hp-bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0d5a5a"/><stop offset="1" stop-color="#03181d"/></linearGradient>
<linearGradient id="hp-c" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e6ff8a"/><stop offset="1" stop-color="#7fd61f"/></linearGradient></defs>
<rect width="300" height="400" fill="url(#hp-bg)"/>
<g fill="none" stroke="#9ff5e0" opacity=".12">${R(8,i=>`<ellipse cx="150" cy="${120+i*40}" rx="${60+i*30}" ry="${10+i*5}"/>`)}</g>
${[[70,330,50],[196,280,42],[100,220,34],[204,168,27],[130,122,21]].map(([x,y,r],i)=>`<ellipse cx="${x}" cy="${y+r*.22}" rx="${r}" ry="${r*.42}" fill="#02100f" opacity=".6"/><ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r*.42}" fill="${i==1?'#2fd0a0':'#178f7a'}" stroke="#aaffe9" stroke-opacity=".6" stroke-width="1.3"/><ellipse cx="${x}" cy="${y}" rx="${r*.55}" ry="${r*.22}" fill="none" stroke="#d6fff4" opacity=".3"/>`).join('')}
<path d="M70,318 Q120,150 196,262" fill="none" stroke="#e6ff8a" stroke-width="2.5" stroke-dasharray="1 9" stroke-linecap="round" opacity=".85"/>
<path d="M196,262 Q160,130 100,208" fill="none" stroke="#e6ff8a" stroke-width="2" stroke-dasharray="1 9" stroke-linecap="round" opacity=".35"/>
<g transform="translate(148 172) rotate(14)"><rect x="-27" y="-27" width="54" height="54" rx="16" fill="#041a16" opacity=".5" transform="translate(4 7)"/><rect x="-27" y="-27" width="54" height="54" rx="16" fill="url(#hp-c)" stroke="#fff" stroke-opacity=".6"/><circle cx="-9" cy="-4" r="5.5" fill="#0a2b23"/><circle cx="11" cy="-4" r="5.5" fill="#0a2b23"/><circle cx="-7.5" cy="-6" r="1.8" fill="#fff"/><circle cx="12.5" cy="-6" r="1.8" fill="#fff"/><path d="M-6,9 q7,6 14,0" fill="none" stroke="#0a2b23" stroke-width="2.5" stroke-linecap="round"/></g>`;

ART.counterweight=()=>`<defs><radialGradient id="cw-bg" cx="50%" cy="35%" r="85%"><stop offset="0" stop-color="#46536a"/><stop offset="1" stop-color="#0c1018"/></radialGradient>
<linearGradient id="cw-br" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe0a6"/><stop offset="1" stop-color="#b9772f"/></linearGradient></defs>
<rect width="300" height="400" fill="url(#cw-bg)"/>
<ellipse cx="150" cy="344" rx="110" ry="14" fill="#000" opacity=".45"/>
<path d="M150,120 V330" stroke="url(#cw-br)" stroke-width="9" stroke-linecap="round"/><path d="M104,338 h92 l-14,-16 h-64Z" fill="url(#cw-br)"/>
<g transform="rotate(-12 150 124)"><rect x="36" y="119" width="228" height="10" rx="5" fill="url(#cw-br)"/>
<g transform="translate(50 124) rotate(12)"><path d="M0,0 L-34,84 M0,0 L34,84" stroke="#ffe0a6" stroke-width="1.6" opacity=".8"/><path d="M-42,84 h84 a42,20 0 0 1 -84,0Z" fill="url(#cw-br)"/><rect x="-26" y="48" width="34" height="36" rx="5" fill="#ff7a59"/><rect x="2" y="60" width="26" height="24" rx="5" fill="#ffb199"/></g>
<g transform="translate(250 124) rotate(12)"><path d="M0,0 L-34,84 M0,0 L34,84" stroke="#ffe0a6" stroke-width="1.6" opacity=".8"/><path d="M-42,84 h84 a42,20 0 0 1 -84,0Z" fill="url(#cw-br)"/><circle cx="-4" cy="64" r="20" fill="#7cc4ff"/><circle cx="-10" cy="58" r="6" fill="#fff" opacity=".5"/></g></g>
<circle cx="150" cy="124" r="12" fill="#ffe0a6" stroke="#8a541c" stroke-width="2"/>`;

ART.afterimage=()=>`<defs><radialGradient id="ai-bg" cx="50%" cy="48%" r="80%"><stop offset="0" stop-color="#3b1146"/><stop offset="1" stop-color="#0b0414"/></radialGradient>
<filter id="ai-blur" x="-80%" y="-80%" width="260%" height="260%"><feGaussianBlur stdDeviation="16"/></filter></defs>
<rect width="300" height="400" fill="url(#ai-bg)"/>
<g style="mix-blend-mode:screen"><circle cx="118" cy="186" r="78" fill="#ff2f7e" opacity=".5" filter="url(#ai-blur)"/><circle cx="182" cy="214" r="78" fill="#12d6c8" opacity=".5" filter="url(#ai-blur)"/>
<circle cx="118" cy="186" r="74" fill="#ff2f7e"/><circle cx="182" cy="214" r="74" fill="#12d6c8"/></g>
<g fill="none" stroke="#fff" opacity=".8"><path d="M40,200 Q150,96 260,200 Q150,304 40,200Z" stroke-width="2"/><circle cx="150" cy="200" r="34" stroke-width="2"/></g><circle cx="150" cy="200" r="15" fill="#fff"/>
<g fill="#fff" opacity=".2">${R(5,i=>`<rect x="${52+i*42}" y="336" width="28" height="28" rx="6"/>`)}</g><rect x="136" y="336" width="28" height="28" rx="6" fill="#ffe66b"/>`;

ART.capitals=()=>`<defs><linearGradient id="cp-bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1d1650"/><stop offset=".5" stop-color="#7a3b84"/><stop offset=".78" stop-color="#ff9a5a"/><stop offset="1" stop-color="#ffd38a"/></linearGradient>
<linearGradient id="cp-b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a1b5e"/><stop offset="1" stop-color="#120b33"/></linearGradient></defs>
<rect width="300" height="400" fill="url(#cp-bg)"/>
<circle cx="150" cy="300" r="82" fill="#ffe9b0" opacity=".85"/><circle cx="150" cy="300" r="120" fill="#ffd38a" opacity=".2"/>
${R(26,()=>`<circle cx="${(rnd()*300).toFixed(0)}" cy="${(rnd()*170).toFixed(0)}" r="${(rnd()+.4).toFixed(1)}" fill="#fff" opacity="${(rnd()*.6+.2).toFixed(2)}"/>`)}
<g fill="#4a2a78" opacity=".7"><rect x="0" y="262" width="40" height="140"/><rect x="48" y="236" width="30" height="170"/><rect x="214" y="246" width="36" height="160"/><rect x="256" y="270" width="50" height="140"/></g>
<g fill="url(#cp-b)"><rect x="-4" y="300" width="50" height="110"/><rect x="50" y="276" width="34" height="130"/><path d="M68,276 v-30 h-3 v30Z"/>
<path d="M96,400 V268 h108 V400Z"/><path d="M104,268 a46,46 0 0 1 92,0Z"/><rect x="140" y="204" width="20" height="24"/><path d="M150,170 v36" stroke="#120b33" stroke-width="3"/>
<rect x="212" y="290" width="40" height="120"/><rect x="258" y="310" width="50" height="100"/></g>
<g fill="#ffd38a" opacity=".85">${R(6,i=>`<rect x="${106+i*16}" y="286" width="7" height="60" rx="3.5"/>`)}${R(8,()=>`<rect x="${(rnd()*30+8).toFixed(0)}" y="${(rnd()*70+310).toFixed(0)}" width="5" height="7"/><rect x="${(rnd()*30+218).toFixed(0)}" y="${(rnd()*80+300).toFixed(0)}" width="5" height="7"/>`)}</g>
<path d="M150,128 l8,20 22,2 -17,14 6,21 -19,-12 -19,12 6,-21 -17,-14 22,-2Z" fill="#fff3bf" stroke="#fff" stroke-width="1"/>`;

ART.shaperush=()=>`<defs><linearGradient id="sr-bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#22357f"/><stop offset="1" stop-color="#070b24"/></linearGradient></defs>
<rect width="300" height="400" fill="url(#sr-bg)"/>
<g stroke-linecap="round" opacity=".5"><path d="M210,20 L150,130" stroke="#ffd23f" stroke-width="26" opacity=".25"/><path d="M40,90 L96,200" stroke="#ff5d8f" stroke-width="30" opacity=".22"/><path d="M270,170 L206,290" stroke="#4de1ff" stroke-width="30" opacity=".22"/></g>
<g transform="translate(140 150) rotate(-14)"><path d="M0,-52 L50,36 L-50,36Z" fill="#000" opacity=".3" transform="translate(6 10)"/><path d="M0,-52 L50,36 L-50,36Z" fill="#ffd23f" stroke="#fff6cf" stroke-width="2" stroke-linejoin="round"/></g>
<g transform="translate(100 236)"><circle r="42" fill="#000" opacity=".3" transform="translate(6 10)"/><circle r="42" fill="#ff5d8f" stroke="#ffd0de" stroke-width="2"/><path d="M-26,-12 a30,30 0 0 1 22,-18" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".5"/></g>
<g transform="translate(200 300) rotate(18)"><rect x="-40" y="-40" width="80" height="80" rx="12" fill="#000" opacity=".3" transform="translate(6 10)"/><rect x="-40" y="-40" width="80" height="80" rx="12" fill="#4de1ff" stroke="#e0fbff" stroke-width="2"/></g>
<g fill="#fff" opacity=".5">${R(16,()=>`<circle cx="${(rnd()*300).toFixed(0)}" cy="${(rnd()*400).toFixed(0)}" r="${(rnd()*1.6+.5).toFixed(1)}"/>`)}</g>`;

ART.headcount=()=>{const hot={9:1,17:1,26:1};return `<defs><linearGradient id="hc-bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b5404a"/><stop offset="1" stop-color="#2a0a18"/></linearGradient></defs>
<rect width="300" height="400" fill="url(#hc-bg)"/><circle cx="150" cy="60" r="150" fill="#ff9a7a" opacity=".18"/>
${R(5,r=>R(r%2?5:6,c=>{const k=r*6+c,s=.72+r*.13,x=(r%2?52:26)*1+c*(50+r*1.5)-(r*4),y=126+r*54;return `<g transform="translate(${x.toFixed(0)} ${y}) scale(${s.toFixed(2)})"><g fill="#1c0610" opacity=".35" transform="translate(3 4)"><circle r="14"/><path d="M-24,50 a24,28 0 0 1 48,0Z"/></g><g fill="${hot[k]?'#ffe2ad':['#f58a7c','#e2636a','#c94a5c'][(r+c)%3]}"><circle r="14"/><path d="M-24,50 a24,28 0 0 1 48,0Z"/></g></g>`}))}
<rect x="96" y="34" width="108" height="46" rx="23" fill="#2a0a18" opacity=".9"/><text x="150" y="66" text-anchor="middle" font-family="Bricolage Grotesque" font-weight="800" font-size="27" fill="#ffe2ad">27?</text>`};

ART.turncoat=()=>`<defs><radialGradient id="tc-bg" cx="50%" cy="40%" r="85%"><stop offset="0" stop-color="#1f7a57"/><stop offset="1" stop-color="#04170f"/></radialGradient>
<radialGradient id="tc-w" cx="35%" cy="30%" r="80%"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#c9cdd6"/></radialGradient>
<radialGradient id="tc-k" cx="35%" cy="30%" r="80%"><stop offset="0" stop-color="#5a5f6e"/><stop offset="1" stop-color="#0c0d12"/></radialGradient></defs>
<rect width="300" height="400" fill="url(#tc-bg)"/>
<g stroke="#b5ffd9" opacity=".25">${R(5,i=>`<path d="M${30+i*60},50 V350 M30,${50+i*75} H270"/>`)}</g>
${[[0,0,'w'],[1,0,'k'],[2,0,'k'],[3,0,'w'],[0,1,'k'],[1,1,'w'],[3,1,'k'],[0,2,'k'],[1,2,'k'],[2,2,'w'],[3,2,'w'],[1,3,'w'],[2,3,'k']].map(([c,r,t])=>`<ellipse cx="${60+c*60}" cy="${92+r*75}" rx="24" ry="24" fill="#03100a" opacity=".5"/><circle cx="${60+c*60}" cy="${87.5+r*75}" r="23" fill="url(#tc-${t})"/>`).join('')}
<g transform="translate(180 162)"><ellipse cy="8" rx="26" ry="10" fill="#03100a" opacity=".5"/><ellipse rx="10" ry="27" fill="#0c0d12" transform="translate(3 0)"/><ellipse rx="10" ry="27" fill="url(#tc-w)"/><path d="M-34,-20 q-10,20 0,40 M34,-20 q10,20 0,40" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".6"/></g>`;

ART.warmer=()=>`<defs><filter id="wm-blur" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="5"/></filter></defs><rect width="300" height="400" fill="#070b26"/>
<g filter="url(#wm-blur)">${['#101f66','#1a3fa0','#1b7fa8','#22a07a','#b3b52a','#e8962a','#ee5f2a','#f03a2e'].map((c,i)=>`<circle cx="${150+i*6}" cy="${214-i*5}" r="${236-i*30}" fill="${c}"/>`).join('')}</g>
<g fill="none" stroke="#fff" opacity=".14">${R(8,i=>`<circle cx="${150+i*6}" cy="${214-i*5}" r="${236-i*30}"/>`)}</g>
<circle cx="192" cy="179" r="12" fill="#fff5d6"/><circle cx="192" cy="179" r="24" fill="none" stroke="#fff" opacity=".6" stroke-width="1.5"/>`;

ART.pop=()=>{seed=5;return `<defs><linearGradient id="po-bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1e2f8a"/><stop offset="1" stop-color="#090b2c"/></linearGradient>
<radialGradient id="po-a" cx="35%" cy="30%" r="80%"><stop offset="0" stop-color="#fff" stop-opacity=".9"/><stop offset=".25" stop-color="#ff9ed2" stop-opacity=".55"/><stop offset="1" stop-color="#ff4fa3" stop-opacity=".35"/></radialGradient>
<radialGradient id="po-b" cx="35%" cy="30%" r="80%"><stop offset="0" stop-color="#fff" stop-opacity=".9"/><stop offset=".25" stop-color="#9be7ff" stop-opacity=".5"/><stop offset="1" stop-color="#3aa8ff" stop-opacity=".3"/></radialGradient></defs>
<rect width="300" height="400" fill="url(#po-bg)"/>
${[[92,140,56,'a'],[206,110,40,'b'],[214,236,62,'b'],[100,280,44,'a'],[160,196,26,'a'],[56,214,20,'b'],[250,330,24,'a'],[150,346,30,'b'],[146,64,22,'b']].map(([x,y,r,t])=>`<circle cx="${x}" cy="${y}" r="${r}" fill="url(#po-${t})" stroke="#fff" stroke-opacity=".5" stroke-width="1.2"/>`).join('')}
<g transform="translate(160 196)" stroke="#fff" stroke-width="3" stroke-linecap="round">${R(8,i=>`<path transform="rotate(${i*45})" d="M0,-34 V-46"/>`)}</g>`};

const VIG=`<radialGradient id="vg" cx="50%" cy="45%" r="75%"><stop offset=".55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".42"/></radialGradient>`;

/** Ids that have hand-drawn art. */
export const HAND_ART = Object.keys(ART);

/** The inner SVG markup of a hand-drawn poster. `shapes` swaps in real country outlines. */
export function handArt(id, shapes) {
  seed = 7 + id.length * 13;
  if (id === "outline" && shapes?.Italy) return ART.outline().split(IT).join(fitPath(shapes.Italy.d, [72, 60, 292, 356]));
  return ART[id]();
}
export const VIGNETTE = VIG;

/** Scales and moves an M/l/z path (absolute moves, relative lines) so it fills `box`, keeping its proportions. */
export function fitPath(d, [x0, y0, x1, y1]) {
  const subs = [];
  let cur = null, x = 0, y = 0;
  for (const [, cmd, args] of d.matchAll(/([MmLlZz])([^MmLlZz]*)/g)) {
    const n = (args.match(/-?\d+(\.\d+)?/g) ?? []).map(Number);
    if (cmd === "z" || cmd === "Z") continue;
    for (let i = 0; i < n.length; i += 2) {
      const rel = cmd === "l" || (cmd === "m" && (i > 0 || subs.length > 0)) || (cmd === "m" && i > 0);
      if (rel) { x += n[i]; y += n[i + 1]; } else { x = n[i]; y = n[i + 1]; }
      if ((cmd === "M" || cmd === "m") && i === 0) subs.push((cur = []));
      cur.push([x, y]);
    }
  }
  const all = subs.flat();
  const ax = Math.min(...all.map((p) => p[0])), bx = Math.max(...all.map((p) => p[0]));
  const ay = Math.min(...all.map((p) => p[1])), by = Math.max(...all.map((p) => p[1]));
  const k = Math.min((x1 - x0) / (bx - ax), (y1 - y0) / (by - ay));
  const ox = x0 + (x1 - x0 - (bx - ax) * k) / 2 - ax * k, oy = y0 + (y1 - y0 - (by - ay) * k) / 2 - ay * k;
  return subs.map((pts) => "M" + pts.map(([px, py]) => `${(px * k + ox).toFixed(1)},${(py * k + oy).toFixed(1)}`).join(" L") + " Z").join(" ");
}
