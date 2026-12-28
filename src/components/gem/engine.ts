/**
 * The 3D Daygem: a round brilliant cut in three shards, drawn with a custom opaque gem shader.
 *
 * Why a custom shader: a physically "transparent" material looks hollow (you see the back faces through
 * the front). A real cut stone mostly shows light bounced around inside it. So each pixel refracts into
 * the stone, bounces twice off the pavilion facets and samples a jeweller's light box, per colour
 * channel (fire). The ray also passes through a seeded 3D noise field inside the stone (silk, clouds and
 * tiny glints) that rotates with the gem, so the inside reads as deep and textured instead of flat.
 *
 * Shards meet on solid cut faces (no hollow shells), missing shards are dark smoky glass with the same
 * facets, and there are no outlines or wireframes anywhere: joins show only as light from inside.
 *
 * Only imported dynamically (results screen, image script), so three.js never lands in the main bundle.
 */
import * as THREE from "three";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import type { GemId } from "@/platform/gem-list";

/** Body colour seen through the stone, the dark of its depths, and how much colour fire it throws. */
export const STONES: Record<GemId, { tint: string; deep: string; disp: number; silk: number }> = {
  quartz: { tint: "#efe6d8", deep: "#17130e", disp: 0.35, silk: 1.2 },
  topaz: { tint: "#ffa012", deep: "#3a1600", disp: 0.5, silk: 0.8 },
  amethyst: { tint: "#9a4dff", deep: "#1a0640", disp: 0.5, silk: 1 },
  emerald: { tint: "#10d27a", deep: "#012818", disp: 0.4, silk: 1.5 },
  sapphire: { tint: "#2f63ff", deep: "#020c3a", disp: 0.5, silk: 1 },
  ruby: { tint: "#ff1745", deep: "#3a0010", disp: 0.45, silk: 1.1 },
  diamond: { tint: "#ffffff", deep: "#0a0a12", disp: 1.6, silk: 0.35 },
};

/** Shade, body and light of each stone on coloured pages; the same three as in scripts/gems/lit-stills.mjs. */
const LIT: Record<GemId, [string, string, string]> = {
  quartz: ["#8a84b4", "#cfcbe6", "#f6f4ff"],
  topaz: ["#b4500a", "#ff9a1f", "#ffdf8a"],
  amethyst: ["#5a1cc0", "#a855ff", "#e6c4ff"],
  emerald: ["#04704a", "#18c981", "#a8ffd6"],
  sapphire: ["#1230b4", "#3f7bff", "#b4d4ff"],
  ruby: ["#9c0632", "#ff3560", "#ffb3c0"],
  diamond: ["#5aa2d8", "#b4e6ff", "#f2fcff"],
};

const vert = /* glsl */ `varying vec3 vL;void main(){vL=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;

const frag = /* glsl */ `
uniform samplerCube env;uniform vec3 tint;uniform vec3 deep;uniform float disp,flash,bright,ghost,silk,seed,seam,frost,lit;uniform vec3 shade,mid,light;uniform vec2 seamA;uniform vec3 camL;uniform mat3 rotW;
varying vec3 vL;
const float STEP=6.2831853/32.;
vec3 pav(float phi){float q=(floor(phi/STEP)+.5)*STEP;return normalize(vec3(cos(q)*.88,-.78,sin(q)*.88));}
vec3 envS(vec3 d){return textureCube(env,normalize(rotW*d)).rgb;}
float hash(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float noise(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
  return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*noise(p);p=p*2.03+vec3(1.7,9.2,3.1);a*=.5;}return s;}
void main(){
  vec3 N=normalize(cross(dFdx(vL),dFdy(vL)));
  vec3 V=normalize(camL-vL);
  if(dot(N,V)<0.)N=-N;
  vec3 I=-V;float ndv=max(dot(N,V),0.);
  vec3 refl=envS(reflect(I,N));
  vec3 body=vec3(0.);
  for(int c=0;c<3;c++){
    float ior=2.42+(float(c)-1.)*.05*disp;
    vec3 r1=refract(I,N,1./ior);
    vec2 hp=vL.xz+r1.xz*.9;float phi=atan(hp.y,hp.x);
    vec3 r2=reflect(r1,pav(phi));
    vec2 hp2=hp+r2.xz*1.1;float phi2=atan(hp2.y,hp2.x);
    vec3 r3=reflect(r2,pav(phi2));
    body[c]=envS(r3)[c]*.9+envS(r2)[c]*.25;
  }
  float lum=dot(body,vec3(.3333));
  vec3 col=tint*(.10+lum*1.35)+deep*.35;
  col+=max(body-vec3(.8),0.)*1.0;
  // Inside the stone: march the refracted ray through a noise field that turns with the gem.
  vec3 r1=refract(I,N,1./2.42);
  float cloud=0.,dark=0.,glint=0.,band=0.;
  for(int k=0;k<6;k++){
    vec3 q=vL+r1*(.12+float(k)*.2)+vec3(seed);
    float d=fbm(q*2.6);
    cloud+=smoothstep(.5,.78,d);
    dark+=smoothstep(.42,.2,d);
    float b=noise(q*vec3(7.,1.6,7.)+d*2.);
    band+=pow(1.-abs(b*2.-1.),10.);
    vec3 cell=floor(q*26.);
    glint+=step(.996,hash(cell+seed))*smoothstep(.45,.0,length(fract(q*26.)-.5));
  }
  cloud/=6.;dark/=6.;band/=6.;
  col*=1.-dark*.7*silk;
  col+=tint*cloud*.3*silk+mix(tint,vec3(1.),.45)*band*.4*silk*(.35+lum);
  col+=vec3(1.,.97,.9)*glint*(.6+lum*1.6);
  // Each facet slightly different, like a real cut that is never perfectly even.
  col*=.9+.22*hash(floor(N*37.)+seed);
  float fres=.04+.96*pow(1.-ndv,5.);
  col=mix(col,refl*mix(vec3(1.),tint,.3)*.8,fres)+refl*.035;
  // A newborn shard: frost glittering across the facets before it clears.
  col+=frost*(vec3(.82,.92,1.)*(.1+pow(noise(vL*9.+seed*3.),4.)*1.1+step(.972,hash(floor(vL*46.)+seed))*1.6));
  col=col*bright+flash*vec3(1.);
  // Missing shards are dark smoky glass with the same facets: the stone's shape always shows.
  if(ghost>.5){col=deep*.2+tint*.016+tint*cloud*.025+min(refl,vec3(1.))*(.02+.1*fres)+flash*tint;}
  // Light leaking along the cut faces where shards meet (never an outline: it falls off into the stone).
  float pa=atan(vL.z,vL.x),pr=length(vL.xz);
  float sd=min(abs(sin(pa-seamA.x)),abs(sin(pa-seamA.y)))*pr;
  col+=mix(tint,vec3(1.),.4)*seam*(exp(-sd*26.)*.55+exp(-sd*7.)*.07);
  // On a coloured page: the stone's light and shade, painted from a deep tone of its colour up to white.
  if(lit>.5){
    float v=pow(max(dot(col,vec3(.3333)),0.),.4545);
    float t=pow(clamp((v-.3)/.8,0.,1.),.62);
    col=t<.4?mix(shade,mid,t/.4):t<.74?mix(mid,light,(t-.4)/.34):mix(light,vec3(1.),(t-.74)/.26);
  }
  gl_FragColor=vec4(col,1.);
}`;

export interface ForgeOptions {
  canvas: HTMLCanvasElement;
  gem: GemId;
  /** Shards in place at the start (0-3). */
  shards: number;
  /**
   * The moment to play with the last of `shards`:
   *   "shard"  it condenses out of light, flies in on an arc and locks (about 2.2 s)
   *   "fuse"   the third arrives, all three drift apart, charge, and close into one stone (about 3.6 s)
   * Left out, the gem just turns.
   */
  animate?: "shard" | "fuse" | null;
  /** Older name for `animate`: true plays "fuse" for the third shard and "shard" otherwise. */
  animateLast?: boolean;
  /** Called at each beat of the moment, for sound and haptics. */
  onPhase?: (phase: ForgePhase) => void;
  bloom?: boolean;
  /** Transparent background (for still images). */
  transparent?: boolean;
  background?: string;
  /** The bright stone, for a coloured page that shows through behind it. For whole stones (3 shards). */
  lit?: boolean;
  /** Gentle continuous spin. Off for still images. */
  spin?: boolean;
  /** Turn of the gem for stills, radians. */
  angle?: number;
  pixelRatio?: number;
  /** Camera zoom (stills crop tighter). */
  zoom?: number;
  exposure?: number;
  /** Called once when all three shards have fused. */
  onForged?: () => void;
  /** Allow software rendering (the still-image script). Otherwise creating throws on it, so callers fall back to a still. */
  allowSoftware?: boolean;
  /** Called if the device can't keep up (slow frames); the caller should switch to the still image. */
  onSlow?: () => void;
  /** Called when a flying shard locks into place. */
  onLock?: (index: number) => void;
}

export type ForgePhase = "born" | "fly" | "lock" | "charge" | "close" | "fuse" | "done";

/** How long each moment runs, in seconds. */
export const MOMENT_SECONDS = { shard: 2.2, fuse: 3.6 } as const;

export interface Forge {
  /** Jump the moment to its end state (the gem keeps turning). */
  skip(): void;
  /** Stop drawing (e.g. while a dialog covers it) and carry on later where it left off. */
  setPaused(paused: boolean): void;
  /** Freeze the clock at t seconds since start and draw (deterministic, for tests and stills). */
  seek(t: number): void;
  /** Turn the gem by hand: `rad` right now, then it coasts at `velocity` rad/s and settles back into its slow turn. */
  turn(rad: number, velocity?: number): void;
  resize(): void;
  dispose(): void;
}

const TAU = Math.PI * 2;
const ease = (t: number) => (t < 0 ? 0 : t > 1 ? 1 : 1 - Math.pow(1 - t, 4));
const easeInOut = (t: number) => (t < 0 ? 0 : t > 1 ? 1 : t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

function radialTexture(stops: [number, string][], size = 128) {
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const g = c.getContext("2d")!;
  const r = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  for (const [o, col] of stops) r.addColorStop(o, col);
  g.fillStyle = r;
  g.fillRect(0, 0, size, size);
  return new THREE.CanvasTexture(c);
}

/** Round brilliant (32 sides), split into three shards by sector. */
function brilliantShards(): THREE.BufferGeometry[] {
  const N = 32;
  const step = TAU / N;
  const P = (r: number, y: number, a: number) => new THREE.Vector3(r * Math.cos(a), y, r * Math.sin(a));
  const tY = 0.34, gT = 0.05, gB = -0.02, cY = -1.0, tR = 0.55;
  const tc = new THREE.Vector3(0, tY, 0), cul = new THREE.Vector3(0, cY, 0);
  const tri: THREE.Vector3[][][] = [[], [], []];
  for (let i = 0; i < N; i++) {
    const a0 = i * step, a1 = (i + 1) * step, ah = (i + 0.5) * step;
    const g0 = P(1, gT, a0), g1 = P(1, gT, a1), b0 = P(1, gB, a0), b1 = P(1, gB, a1), gm = P(1, gT + 0.012, ah), bm = P(1, gB, ah);
    const t0 = P(tR, tY, a0), t1 = P(tR, tY, a1), s = P(0.8, 0.22, ah);
    const p0 = P(0.42, -0.5, a0), p1 = P(0.42, -0.5, a1), pm = P(0.62, -0.32, ah);
    const L = tri[Math.min(2, Math.floor(i / (N / 3)))]!;
    L.push([tc, t0, t1], [t0, s, t1], [t0, g0, s], [s, g1, t1], [g0, gm, s], [s, gm, g1]);
    L.push([g0, b0, bm], [g0, bm, gm], [gm, bm, b1], [gm, b1, g1]);
    L.push([b0, pm, bm], [bm, pm, b1], [b0, p0, pm], [pm, p1, b1], [p0, cul, pm], [pm, cul, p1], [p0, pm, p1]);
  }
  // The cut faces where shards meet, so a shard on its own is solid, not an open shell.
  // Each is the stone's profile in the plane of the cut, fanned from a point inside it.
  const caps: { a: number; out: number }[][] = [[], [], []];
  for (let k = 0; k < 3; k++) {
    caps[k]!.push({ a: (k * N) / 3 * step, out: -1 }, { a: ((k + 1) * N) / 3 * step, out: 1 });
  }
  const capTris = (a: number, out: number) => {
    const prof: [number, number][] = [[0, tY], [tR, tY], [1, gT], [1, gB], [0.42, -0.5], [0, cY]];
    const c = P(0.38, -0.12, a);
    const pts = prof.map(([r, y]) => P(r, y, a));
    const nOut = new THREE.Vector3(-Math.sin(a) * out, 0, Math.cos(a) * out);
    const res: THREE.Vector3[][] = [];
    for (let i = 0; i < pts.length; i++) {
      const p0 = pts[i]!, p1 = pts[(i + 1) % pts.length]!;
      const n = new THREE.Vector3().subVectors(p0, c).cross(new THREE.Vector3().subVectors(p1, c));
      res.push(n.dot(nOut) >= 0 ? [c, p0, p1] : [c, p1, p0]);
    }
    return res;
  };
  return tri.map((list, k) => {
    const pos: number[] = [];
    for (const [a, b, c] of list) {
      const n = new THREE.Vector3().subVectors(b!, a!).cross(new THREE.Vector3().subVectors(c!, a!));
      const m = new THREE.Vector3().add(a!).add(b!).add(c!).multiplyScalar(1 / 3);
      const out = new THREE.Vector3(m.x, m.y + 0.15, m.z);
      if (n.dot(out) < 0) pos.push(a!.x, a!.y, a!.z, c!.x, c!.y, c!.z, b!.x, b!.y, b!.z);
      else pos.push(a!.x, a!.y, a!.z, b!.x, b!.y, b!.z, c!.x, c!.y, c!.z);
    }
    for (const { a, out } of caps[k]!) for (const [x, y, z] of capTris(a, out)) pos.push(x!.x, x!.y, x!.z, y!.x, y!.y, y!.z, z!.x, z!.y, z!.z);
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    return g;
  });
}

export function createForge(o: ForgeOptions): Forge {
  // Lit stones are drawn without colour and painted at the end of the shader.
  const stone = o.lit ? { ...STONES[o.gem], tint: "#ffffff", deep: "#000000" } : STONES[o.gem];
  const clear = !!o.transparent || !!o.lit;
  const raw = (hex: string) => new THREE.Color().setStyle(hex, THREE.LinearSRGBColorSpace);
  const [shade, mid, light] = LIT[o.gem].map(raw);
  const renderer = new THREE.WebGLRenderer({ canvas: o.canvas, antialias: true, alpha: clear, preserveDrawingBuffer: !!o.transparent, powerPreference: "high-performance", failIfMajorPerformanceCaveat: !o.allowSoftware });
  renderer.setPixelRatio(o.pixelRatio ?? Math.min(window.devicePixelRatio || 1, 2));
  renderer.toneMapping = o.lit ? THREE.NoToneMapping : THREE.ACESFilmicToneMapping;
  if (clear) renderer.setClearColor(0x000000, 0);
  const scene = new THREE.Scene();
  if (!clear) scene.background = new THREE.Color(o.background ?? "#0b0a10");
  const cam = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
  cam.position.set(0, 1.25, 5.6);
  cam.lookAt(0, -0.3, 0);
  cam.zoom = o.zoom ?? 1;
  renderer.toneMappingExposure = o.exposure ?? 1;

  // Jeweller's light box, rendered once into a cube map.
  const studio = new THREE.Scene();
  const disposables: { dispose(): void }[] = [];
  const sky = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    vertexShader: "varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader: "varying vec3 p;void main(){float t=p.y*.5+.5;vec3 c=mix(vec3(.004,.004,.008),vec3(.05,.045,.07),pow(t,1.6));gl_FragColor=vec4(c,1.);}",
  });
  const skyGeo = new THREE.SphereGeometry(20, 32, 16);
  studio.add(new THREE.Mesh(skyGeo, sky));
  disposables.push(sky, skyGeo);
  const panel = (w: number, h: number, pos: THREE.Vector3, int: number) => {
    const geo = new THREE.PlaneGeometry(w, h);
    const mat = new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 1, 1).multiplyScalar(int), side: THREE.DoubleSide });
    const m = new THREE.Mesh(geo, mat);
    m.position.copy(pos);
    m.lookAt(0, 0, 0);
    studio.add(m);
    disposables.push(geo, mat);
  };
  // Top light: strips with dark gaps, so the table shows a broken "arrows" pattern instead of one flat patch.
  for (let i = -2; i <= 2; i++) panel(1.1, 9, new THREE.Vector3(i * 2.1, 12, 0), i % 2 ? 0.55 : 1.0);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU;
    panel(1.1, 10, new THREE.Vector3(Math.cos(a) * 11, 1, Math.sin(a) * 11), i % 2 ? 0.8 : 1.6);
  }
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * TAU + 0.2;
    panel(0.7, 0.7, new THREE.Vector3(Math.cos(a) * 10, -4 + (i % 3) * 2.5, Math.sin(a) * 10), 2.6);
  }
  panel(6, 2, new THREE.Vector3(0, -11, 3), 0.3);
  const cubeRT = new THREE.WebGLCubeRenderTarget(256, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
  new THREE.CubeCamera(0.1, 100, cubeRT).update(renderer, studio);
  disposables.push(cubeRT);

  const seed = Math.random() * 0 + { quartz: 1.3, topaz: 4.1, amethyst: 7.7, emerald: 2.2, sapphire: 5.9, ruby: 3.3, diamond: 8.8 }[o.gem];
  const mkMat = (ghost: boolean) => {
    const m = new THREE.ShaderMaterial({
      vertexShader: vert,
      fragmentShader: frag,
      uniforms: {
        env: { value: cubeRT.texture },
        tint: { value: new THREE.Color(stone.tint) },
        deep: { value: new THREE.Color(stone.deep) },
        disp: { value: stone.disp },
        silk: { value: stone.silk },
        seed: { value: seed },
        lit: { value: o.lit ? 1 : 0 },
        shade: { value: shade },
        mid: { value: mid },
        light: { value: light },
        flash: { value: 0 },
        bright: { value: 1 },
        ghost: { value: ghost ? 1 : 0 },
        camL: { value: new THREE.Vector3() },
        rotW: { value: new THREE.Matrix3() },
      },
    });
    disposables.push(m);
    return m;
  };
  const invM = new THREE.Matrix4();
  const hook = (mesh: THREE.Mesh, mat: THREE.ShaderMaterial) => {
    mesh.onBeforeRender = (_r, _s, camera) => {
      invM.copy(mesh.matrixWorld).invert();
      mat.uniforms.camL!.value.copy(camera.position).applyMatrix4(invM);
      mat.uniforms.rotW!.value.setFromMatrix4(mesh.matrixWorld);
    };
  };

  const glowCol = new THREE.Color(stone.tint).lerp(new THREE.Color("#ffffff"), 0.55);
  const haloTex = radialTexture([[0, "rgba(255,255,255,.5)"], [0.35, "rgba(255,255,255,.1)"], [1, "rgba(255,255,255,0)"]], 256);
  const haloMat = new THREE.SpriteMaterial({ map: haloTex, color: new THREE.Color(stone.tint), transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending });
  const halo = new THREE.Sprite(haloMat);
  halo.scale.set(5.5, 5.5, 1);
  halo.position.set(0, -0.1, -2);
  if (!o.transparent) scene.add(halo);
  const ringGeo = new THREE.RingGeometry(0.985, 1.0, 128);
  const ringMat = new THREE.MeshBasicMaterial({ color: glowCol, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  const ring = new THREE.Mesh(ringGeo, ringMat);
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.04;
  scene.add(ring);
  disposables.push(haloTex, haloMat, ringGeo, ringMat);
  // Light rays that blaze out when the gem is forged and keep turning slowly behind it.
  const rayCanvas = document.createElement("canvas");
  rayCanvas.width = rayCanvas.height = 512;
  {
    const g = rayCanvas.getContext("2d")!;
    g.translate(256, 256);
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * TAU + (i % 2 ? 0.08 : 0);
      const len = i % 3 === 0 ? 250 : i % 3 === 1 ? 190 : 150;
      const wid = i % 3 === 0 ? 0.07 : 0.045;
      const grad = g.createLinearGradient(0, 0, Math.cos(a) * len, Math.sin(a) * len);
      grad.addColorStop(0, "rgba(255,255,255,0.9)");
      grad.addColorStop(1, "rgba(255,255,255,0)");
      g.fillStyle = grad;
      g.beginPath();
      g.moveTo(0, 0);
      g.lineTo(Math.cos(a - wid) * len, Math.sin(a - wid) * len);
      g.lineTo(Math.cos(a + wid) * len, Math.sin(a + wid) * len);
      g.closePath();
      g.fill();
    }
  }
  const rayTex = new THREE.CanvasTexture(rayCanvas);
  const rayMat = new THREE.SpriteMaterial({ map: rayTex, color: glowCol, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending });
  const rays = new THREE.Sprite(rayMat);
  rays.scale.set(6, 6, 1);
  rays.position.set(0, -0.15, -1.5);
  if (!o.transparent) scene.add(rays);
  disposables.push(rayTex, rayMat);

  // A soft point of light: the mote a shard condenses from, and the white of the fusing flash.
  const moteTex = radialTexture([[0, "rgba(255,255,255,1)"], [0.18, "rgba(255,255,255,.75)"], [0.5, "rgba(255,255,255,.14)"], [1, "rgba(255,255,255,0)"]], 128);
  const moteMat = new THREE.SpriteMaterial({ map: moteTex, color: glowCol, transparent: true, opacity: 0, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending });
  const mote = new THREE.Sprite(moteMat);
  scene.add(mote);
  disposables.push(moteTex, moteMat);

  const gem = new THREE.Group();
  scene.add(gem);
  const geos = brilliantShards();
  const SECTOR = TAU / 3;
  const shards = geos.map((geo, k) => {
    const mat = mkMat(false), gmat = mkMat(true);
    for (const m of [mat, gmat]) {
      m.uniforms.seam = { value: 0 };
      m.uniforms.frost = { value: 0 };
      m.uniforms.seamA = { value: new THREE.Vector2(k * SECTOR, (k + 1) * SECTOR) };
    }
    const grp = new THREE.Group();
    const mesh = new THREE.Mesh(geo, mat);
    hook(mesh, mat);
    grp.add(mesh);
    const ghostMesh = new THREE.Mesh(geo, gmat);
    hook(ghostMesh, gmat);
    gem.add(ghostMesh);
    grp.visible = false;
    gem.add(grp);
    disposables.push(geo);
    const ang = (k + 0.5) * SECTOR;
    /** Straight out of the stone through the middle of this shard. */
    const out = new THREE.Vector3(Math.cos(ang), 0, Math.sin(ang));
    // How it tumbles before it finds its place.
    const tumble = new THREE.Quaternion().setFromEuler(new THREE.Euler(1.9 + k * 0.7, 2.4 - k, 0.9 + k * 0.5));
    return { grp, mat, gmat, ghostMesh, out, tumble };
  });

  // Sparks: a thin trail behind a flying shard (first TR points) and a burst when the gem fuses.
  const SP = 76, TR = 40;
  const spGeo = new THREE.BufferGeometry();
  const spPos = new Float32Array(SP * 3);
  const spAlpha = new Float32Array(SP);
  spGeo.setAttribute("position", new THREE.BufferAttribute(spPos, 3));
  spGeo.setAttribute("alpha", new THREE.BufferAttribute(spAlpha, 1));
  const dotTex = radialTexture([[0, "#fff"], [0.2, "rgba(255,255,255,.8)"], [1, "rgba(255,255,255,0)"]], 64);
  const pointsMat = (size: number) => {
    const m = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: { map: { value: dotTex }, color: { value: glowCol }, size: { value: size * renderer.getPixelRatio() } },
      vertexShader: "attribute float alpha;varying float a;uniform float size;void main(){a=alpha;vec4 mv=modelViewMatrix*vec4(position,1.);gl_PointSize=size*(.55+alpha*.6)/-mv.z;gl_Position=projectionMatrix*mv;}",
      fragmentShader: "uniform sampler2D map;uniform vec3 color;varying float a;void main(){gl_FragColor=vec4(color,1.)*texture2D(map,gl_PointCoord)*a;}",
    });
    disposables.push(m);
    return m;
  };
  const points = new THREE.Points(spGeo, pointsMat(26));
  points.frustumCulled = false;
  scene.add(points);
  disposables.push(spGeo, dotTex);
  const burst = Array.from({ length: SP }, (_, i) => {
    const a = (i * 2.399963) % TAU, e = ((i * 0.618) % 1) - 0.4, sp = 0.75 + ((i * 0.37) % 1) * 1.2;
    return new THREE.Vector3(Math.cos(a) * sp, e * sp * 1.1, Math.sin(a) * sp);
  });

  // A little dust drifting in the light around the stone.
  const DUST = 26;
  const dustGeo = new THREE.BufferGeometry();
  const dustPos = new Float32Array(DUST * 3);
  const dustAlpha = new Float32Array(DUST);
  dustGeo.setAttribute("position", new THREE.BufferAttribute(dustPos, 3));
  dustGeo.setAttribute("alpha", new THREE.BufferAttribute(dustAlpha, 1));
  const dust = new THREE.Points(dustGeo, pointsMat(11));
  dust.frustumCulled = false;
  if (!o.transparent && o.spin !== false) scene.add(dust);
  disposables.push(dustGeo);

  let composer: EffectComposer | null = null;
  let bloom: UnrealBloomPass | null = null;
  // The bloom passes would fill in the see-through background.
  if (o.bloom && !o.lit) {
    composer = new EffectComposer(renderer);
    composer.addPass(new RenderPass(scene, cam));
    // Low and controlled: only the highlights glow.
    bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.35, 0.35, 1.1);
    composer.addPass(bloom);
    composer.addPass(new OutputPass());
  }

  const start = Math.max(0, Math.min(3, o.shards));
  const mode: "shard" | "fuse" | null = start === 0 ? null : (o.animate ?? (o.animateLast ? (start === 3 ? "fuse" : "shard") : null));
  const newIdx = mode ? start - 1 : -1;
  const live = o.spin !== false;
  const baseZoom = o.zoom ?? 1;

  // ---- Timelines (seconds) -------------------------------------------------------------------
  // A, one shard:  0.20 born from a point of light · 0.70 flies in on an arc · 1.60 snaps the last
  //                few millimetres and locks (flash along the seam, ring, short rays) · 2.2 done.
  const A_BORN = 0.2, A_FLY = 0.7, A_SNAP = 1.6, A_LOCK = 1.68, A_END = MOMENT_SECONDS.shard;
  // B, the gem:    0.00 the third is born · 0.50 it flies in while all three drift apart and hover ·
  //                1.40 light pulses from the seams, twice, quickening · 2.10 they close · 2.35 fuse
  //                (flash, rays, shockwave, sparks) · 2.40 one stone, a slow hero turn · 3.6 at rest.
  const B_FLY = 0.5, B_HOVER = 1.3, B_CHARGE = 1.4, B_CLOSE = 2.1, B_FUSE = 2.35, B_TURN = 2.4, B_END = MOMENT_SECONDS.fuse;
  const END = mode === "fuse" ? B_END : mode === "shard" ? A_END : 0;
  const APART = 0.24;

  const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);
  const outCubic = (x: number) => 1 - Math.pow(1 - clamp01(x), 3);
  /** Past the target, then back: the click of something seating itself. */
  const backOut = (x: number) => {
    const u = clamp01(x) - 1;
    return 1 + 2.70158 * u * u * u + 1.70158 * u * u;
  };

  // Where the new shard is born (off to the side, up where the score is) and the arc it flies,
  // in view space: x right, y up, z towards the camera. Turned into the gem's frame every frame.
  const side = newIdx === 1 ? -1 : 1;
  const bornW = new THREE.Vector3(side * 0.86, 0.6, 0.7);
  const bendW = new THREE.Vector3(side * 0.05, 0.86, 0.8);
  const born = new THREE.Vector3(), bend = new THREE.Vector3(), seat = new THREE.Vector3();
  const tmpQ = new THREE.Quaternion(), idQ = new THREE.Quaternion(), invQ = new THREE.Quaternion(), spinQ = new THREE.Quaternion();
  const tmpV = new THREE.Vector3(), tmpW = new THREE.Vector3();
  const Y = new THREE.Vector3(0, 1, 0);
  const bez = (p: number, to: THREE.Vector3, into: THREE.Vector3) =>
    into.copy(born).multiplyScalar((1 - p) * (1 - p)).addScaledVector(bend, 2 * (1 - p) * p).addScaledVector(to, p * p);

  const fired = new Set<ForgePhase>();
  let quiet = false;
  const fire = (ph: ForgePhase) => {
    if (fired.has(ph)) return;
    fired.add(ph);
    if (ph === "lock") o.onLock?.(newIdx);
    if (ph === "fuse") o.onForged?.();
    if (!quiet || ph === "done") o.onPhase?.(ph);
  };
  let clock = 0;
  // Turned by hand (a drag): an extra angle that coasts to a stop.
  let userRot = 0;
  let userVel = 0;

  function draw() {
    const t = clock;
    const T = mode === "fuse" ? t - B_FUSE : -1; // since fusion
    const L = mode === "shard" ? t - A_LOCK : -1; // since the lock

    // Always turning slowly (8° a second); the finished gem takes one slow hero turn.
    let rot = o.angle ?? 0;
    if (live) rot += t * 0.14 + 0.5 + (mode === "fuse" ? TAU * outCubic((t - B_TURN) / 1.2) : 0);
    rot += userRot;
    gem.rotation.set(0.1 + (live ? Math.sin(t * 0.6) * 0.03 : 0), rot, live ? Math.sin(t * 0.45) * 0.025 : 0);
    gem.position.y = live ? Math.sin(t * 0.9) * 0.035 : 0;
    // A small springy bump when something seats.
    gem.scale.setScalar(1 + (L > 0 ? 0.05 * Math.exp(-L * 6) * Math.cos(L * 20) : 0) + (T > 0 ? 0.07 * Math.exp(-T * 5) * Math.cos(T * 14) : 0));
    gem.updateMatrixWorld();
    invQ.copy(gem.quaternion).invert();
    born.copy(bornW).sub(gem.position).applyQuaternion(invQ);
    bend.copy(bendW).sub(gem.position).applyQuaternion(invQ);

    const zoom = baseZoom * (1 + (mode === "fuse" ? -0.1 * easeInOut((t - 0.3) / 0.9) * (1 - easeInOut((t - B_CLOSE) / 0.3)) + 0.08 * outCubic((t - B_TURN) / 1.2) : 0) + (L > 0 ? 0.03 * Math.exp(-L * 5) : 0));
    if (Math.abs(cam.zoom - zoom) > 1e-4) {
      cam.zoom = zoom;
      cam.updateProjectionMatrix();
    }

    let glow = 0; // extra bloom and halo, 0..1
    let moteA = 0, moteS = 0.5;
    let trailP = -1, trailFade = 0;
    const trailTo = seat;
    mote.material.color.copy(glowCol);

    // How far the shards stand apart (fuse only), and the charge pulsing in the seams.
    let apart = 0, pulse = 0;
    if (mode === "fuse") {
      apart = t < B_CLOSE ? easeInOut((t - B_FLY) / (B_HOVER - B_FLY)) : 1 - Math.pow(clamp01((t - B_CLOSE) / (B_FUSE - B_CLOSE)), 3);
      if (t >= B_CHARGE && t < B_FUSE) {
        const u = clamp01((t - B_CHARGE) / (B_CLOSE - B_CHARGE));
        // Two pulses, the second sooner than the first, then held bright while they close.
        pulse = t < B_CLOSE ? 0.18 + 0.82 * Math.pow(Math.sin(Math.PI * 2 * Math.pow(u, 1.5)), 2) : 0.6 + 0.4 * clamp01((t - B_CLOSE) / (B_FUSE - B_CLOSE));
        glow = Math.max(glow, pulse * 0.5);
      }
    }

    shards.forEach((s, i) => {
      const placed = i < start;
      const isNew = i === newIdx;
      const u = s.mat.uniforms;
      u.flash!.value = 0;
      u.bright!.value = 1;
      u.seam!.value = 0;
      u.frost!.value = 0;
      s.gmat.uniforms.flash!.value = 0;
      s.grp.scale.setScalar(1);
      s.grp.position.set(0, 0, 0);
      s.grp.quaternion.copy(idQ);
      if (!placed) {
        s.grp.visible = false;
        s.ghostMesh.visible = true;
        return;
      }
      s.grp.visible = true;
      s.ghostMesh.visible = false;

      if (mode === "fuse") {
        // Drifting apart: out along its own direction, a slow bob and twist, like breathing out.
        const hover = apart * (1 - clamp01((t - B_CLOSE) / 0.2));
        seat.copy(s.out).multiplyScalar(APART * apart);
        seat.y += (0.05 * Math.sin(t * 2.6 + i * 2.1) + (i - 1) * 0.05) * hover;
        tmpQ.setFromAxisAngle(s.out, (0.16 * Math.sin(t * 1.9 + i * 1.3) + 0.1) * hover);
        if (isNew && t < B_HOVER) {
          flyIn(s, i, t, 0, B_FLY, B_HOVER, seat, tmpQ);
        } else {
          s.grp.position.copy(seat);
          s.grp.quaternion.copy(tmpQ);
        }
        u.seam!.value = (t >= B_FLY ? 0.12 * apart : 0) + pulse * 0.88 + (T > 0 ? Math.exp(-T * 9) * 1.0 : 0);
        u.bright!.value = 1 + pulse * 0.15 + (T > 0 ? Math.exp(-T * 1.6) * 0.35 : 0);
        u.flash!.value += T > 0 ? Math.exp(-T * 18) * 0.45 : 0;
      } else if (mode === "shard") {
        if (isNew) {
          // The seat it is flying to: a hair's breadth out of place, closed by the snap.
          const snap = backOut((t - A_SNAP) / (A_LOCK - A_SNAP));
          seat.copy(s.out).multiplyScalar(0.075 * (1 - snap));
          if (t < A_SNAP) flyIn(s, i, t, A_BORN, A_FLY, A_SNAP, seat, idQ);
          else s.grp.position.copy(seat);
          // The empty place breathes until the shard gets there.
          s.ghostMesh.visible = t < A_FLY + (A_SNAP - A_FLY) * 0.75;
          s.gmat.uniforms.flash!.value = t > A_BORN && t < A_SNAP ? 0.012 + 0.012 * Math.sin(t * 6) : 0;
          if (L > 0) {
            u.seam!.value = Math.exp(-L * 5.5) * 1.1;
            u.flash!.value += Math.exp(-L * 14) * 0.14;
          }
        } else if (L > 0) u.seam!.value = Math.exp(-L * 6) * 0.5;
        // The whole stone shines a little brighter for a second after the lock.
        if (L > 0) u.bright!.value = 1 + 0.3 * Math.exp(-L * 2.2) + 0.12 * clamp01(1 - (L - 0.1) / 1.0);
      }
    });

    /** Birth (a point of light condensing into crystal) and the flight along the arc, for the new shard. */
    function flyIn(s: (typeof shards)[number], _i: number, time: number, tBorn: number, tFly: number, tArrive: number, to: THREE.Vector3, toQ: THREE.Quaternion) {
      const u = s.mat.uniforms;
      if (time < tBorn) {
        s.grp.visible = false;
        return;
      }
      const b = clamp01((time - tBorn) / (tFly - tBorn));
      const f = clamp01((time - tFly) / (tArrive - tFly));
      const p = easeInOut(f);
      bez(p, to, s.grp.position);
      // Grows out of the light with a small overshoot, then to full size on the way in.
      s.grp.scale.setScalar(Math.max(0.0001, 0.5 * backOut(b) + 0.5 * easeInOut(f)));
      spinQ.setFromAxisAngle(Y, (1 - p) * 2.4 + b * 1.2);
      s.grp.quaternion.copy(s.tumble).premultiply(spinQ).slerp(toQ, easeInOut(f));
      // Light, then crystal: white-hot at first, a skin of frost that clears as it leaves.
      u.flash!.value = 0.7 * Math.pow(1 - b, 3);
      u.frost!.value = Math.sin(Math.PI * clamp01((time - tBorn) / (tFly - tBorn + 0.12))) * 0.5;
      u.bright!.value = 1.25 - 0.25 * f;
      moteA = Math.max(moteA, Math.sin(Math.PI * Math.min(1, b * 1.15)) * 0.8 * (1 - f));
      moteS = 0.3 + 0.9 * Math.sin(Math.PI * Math.min(1, b));
      mote.position.copy(s.grp.position).applyMatrix4(gem.matrixWorld);
      glow = Math.max(glow, 0.3 * (1 - b));
      if (f > 0) trailP = p;
    }

    // ---- beats, for sound and haptics ----
    if (mode === "shard") {
      if (t >= A_BORN) fire("born");
      if (t >= A_FLY) fire("fly");
      if (t >= A_LOCK) fire("lock");
      if (t >= A_END) fire("done");
    } else if (mode === "fuse") {
      if (t >= 0.02) fire("born");
      if (t >= B_FLY) fire("fly");
      if (t >= B_CHARGE) fire("charge");
      if (t >= B_CLOSE) fire("close");
      if (t >= B_FUSE) {
        fire("lock");
        fire("fuse");
      }
      if (t >= B_END) fire("done");
    }

    // ---- the thin trail of light behind the flying shard; it dies 0.4 s after arrival ----
    const arriveAt = mode === "fuse" ? B_HOVER : A_SNAP;
    if (trailP < 0 && mode && t >= arriveAt && t < arriveAt + 0.4) {
      trailP = 1;
      trailFade = (t - arriveAt) / 0.4;
    }
    for (let i = 0; i < TR; i++) {
      if (trailP < 0) {
        spAlpha[i] = 0;
        continue;
      }
      const lag = i / TR;
      const pp = Math.max(0, trailP - lag * 0.42 - trailFade * 0.2);
      bez(pp, trailTo, tmpV).applyMatrix4(gem.matrixWorld);
      spPos[i * 3] = tmpV.x;
      spPos[i * 3 + 1] = tmpV.y;
      spPos[i * 3 + 2] = tmpV.z;
      spAlpha[i] = pp <= 0 ? 0 : (1 - lag) * (1 - lag) * 0.7 * (1 - trailFade) * Math.min(1, trailP * 5);
    }
    // ---- sparks: a few at the lock, twenty to forty in the stone's colour at the fusion ----
    for (let i = TR; i < SP; i++) {
      const v = burst[i]!;
      if (L > 0 && L < 0.9 && i < TR + 12) {
        const k = 1 - Math.exp(-L * 4);
        tmpV.copy(shards[newIdx]!.out).multiplyScalar(0.55).addScaledVector(v, k * 0.42).applyMatrix4(gem.matrixWorld);
        spAlpha[i] = (1 - L / 0.9) * 0.85;
      } else if (T > 0 && T < 1.5) {
        const k = 1 - Math.exp(-T * 2.2);
        tmpV.set(v.x * k * 1.5, v.y * k * 1.2 - T * T * 0.18, v.z * k * 1.5);
        spAlpha[i] = Math.min(1, T * 10) * Math.pow(1 - T / 1.5, 1.5) * (0.55 + 0.45 * Math.sin(i * 3.1 + T * 12) ** 2);
      } else {
        spAlpha[i] = 0;
        continue;
      }
      spPos[i * 3] = tmpV.x;
      spPos[i * 3 + 1] = tmpV.y;
      spPos[i * 3 + 2] = tmpV.z;
    }
    spGeo.attributes.position!.needsUpdate = true;
    spGeo.attributes.alpha!.needsUpdate = true;

    for (let i = 0; i < DUST; i++) {
      const a = i * 2.399963 + t * (0.05 + (i % 5) * 0.012), r = 1.3 + ((i * 0.618) % 1) * 1.5;
      dustPos[i * 3] = Math.cos(a) * r;
      dustPos[i * 3 + 1] = ((((i * 0.37) % 1) * 2.6 + t * (0.03 + (i % 3) * 0.012)) % 2.6) - 1.2;
      dustPos[i * 3 + 2] = Math.sin(a) * r * 0.6 - 0.4;
      dustAlpha[i] = 0.1 + 0.16 * Math.sin(i * 1.7 + t * 0.8) ** 2;
    }
    dustGeo.attributes.position!.needsUpdate = true;
    dustGeo.attributes.alpha!.needsUpdate = true;

    // ---- the white of the fusion (0.12 s), over everything ----
    if (T > 0 && T < 0.3) {
      moteA = Math.max(moteA, Math.exp(-T / 0.045) * 0.9);
      moteS = 1.9 + T * 7;
      mote.position.set(0, -0.15, 1);
      mote.material.color.set("#ffffff").lerp(glowCol, clamp01(T / 0.12));
    }
    moteMat.opacity = moteA;
    mote.scale.setScalar(moteS);

    const whole = start === 3 && (mode !== "fuse" || T > 0);
    const lockGlow = L > 0 ? Math.exp(-L * 4) : 0;
    const fuseGlow = T > 0 ? Math.exp(-T * 2.4) : 0;
    if (bloom) bloom.strength = 0.33 + glow * 0.15 + lockGlow * 0.1 + fuseGlow * 0.28;
    // A faint glow of the stone's own colour behind it; stronger as it charges and once it is whole.
    haloMat.opacity = live ? 0.09 + start * 0.012 + glow * 0.3 + lockGlow * 0.1 + fuseGlow * 0.3 + (whole ? 0.07 : 0) : 0.08;
    // Ring: a thin one from the lock, a shockwave from the fusion. Both grow and fade out.
    const ringT = T > 0 ? T / 0.8 : L > 0 ? L / 0.7 : 2;
    ringMat.opacity = ringT < 1 ? Math.pow(1 - ringT, 1.6) * (T > 0 ? 0.85 : 0.6) : 0;
    ring.scale.setScalar(T > 0 ? 0.9 + outCubic(ringT) * 1.35 : 0.95 + outCubic(ringT) * 0.75);
    // Rays: a few short ones at the lock; a blaze at the fusion that dies over a second; then barely there.
    rayMat.opacity = T > 0 ? Math.exp(-T * 3.4) * 0.42 + 0.012 : L > 0 ? Math.exp(-L * 6) * 0.18 : whole && live ? 0.012 : 0;
    rayMat.rotation = t * 0.1;
    const rs = T > 0 ? 3.2 + 3 * outCubic(T / 0.5) : L > 0 ? 2.4 + 1.2 * outCubic(L / 0.4) : 5.6;
    rays.scale.set(rs, rs, 1);

    if (composer) composer.render();
    else renderer.render(scene, cam);
  }

  function resize() {
    const w = o.canvas.clientWidth || o.canvas.width, h = o.canvas.clientHeight || o.canvas.height;
    renderer.setSize(w, h, false);
    composer?.setSize(w, h);
    cam.aspect = w / h;
    cam.updateProjectionMatrix();
  }
  resize();

  let raf = 0;
  let frozen = false;
  let paused = false;
  let last = performance.now();
  // Too slow to look good (or to leave the rest of the page responsive): hand back to the still image.
  let frames = 0;
  let slowStart = 0;
  const frame = () => {
    const now = performance.now();
    if (paused) {
      last = now;
      raf = requestAnimationFrame(frame);
      return;
    }
    if (++frames === 4) slowStart = now;
    if (frames === 24 && o.onSlow && (now - slowStart) / 20 > 34) {
      o.onSlow();
      return;
    }
    const dt = Math.min((now - last) / 1000, 0.05);
    if (!frozen) clock += dt;
    if (userVel) {
      userRot += userVel * dt;
      userVel *= Math.exp(-dt * 2.6);
      if (Math.abs(userVel) < 0.02) userVel = 0;
    }
    last = now;
    draw();
    raf = requestAnimationFrame(frame);
  };
  if (o.spin !== false) raf = requestAnimationFrame(frame);
  else draw();

  return {
    setPaused(p) {
      paused = p;
    },
    skip() {
      // No beats for what was skipped past: the caller keeps it silent.
      quiet = true;
      if (clock < END) clock = END;
      if (frozen || o.spin === false) draw();
    },
    seek(t) {
      frozen = true;
      fired.clear();
      clock = t;
      draw();
    },
    turn(rad, velocity = 0) {
      userRot += rad;
      userVel = Math.max(-14, Math.min(14, velocity));
      if (frozen || o.spin === false) draw();
    },
    resize() {
      resize();
      draw();
    },
    dispose() {
      cancelAnimationFrame(raf);
      disposables.forEach((d) => d.dispose());
      composer?.dispose();
      renderer.dispose();
    },
  };
}
