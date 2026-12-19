/**
 * The 3D Daygem: a round brilliant cut in three shards, drawn with a custom opaque gem shader.
 *
 * Why a custom shader: a physically "transparent" material looks hollow (you see the back faces through
 * the front). A real cut stone mostly shows light bounced around inside it. So each pixel refracts into
 * the stone, bounces twice off the pavilion facets and samples a jeweller's light box, per colour
 * channel (fire). The ray also passes through a seeded 3D noise field inside the stone (silk, clouds and
 * tiny glints) that rotates with the gem, so the inside reads as deep and textured instead of flat.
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

const vert = /* glsl */ `varying vec3 vL;void main(){vL=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;

const frag = /* glsl */ `
uniform samplerCube env;uniform vec3 tint;uniform vec3 deep;uniform float disp,flash,bright,ghost,silk,seed;uniform vec3 camL;uniform mat3 rotW;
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
  col=col*bright+flash*vec3(1.);
  if(ghost>.5){col=deep*.22+refl*.03+tint*.014+tint*cloud*.02;}
  gl_FragColor=vec4(col,1.);
}`;

export interface ForgeOptions {
  canvas: HTMLCanvasElement;
  gem: GemId;
  /** Shards in place at the start (0-3). */
  shards: number;
  /** Fly the last of `shards` in (and forge the gem when it's the third). */
  animateLast?: boolean;
  bloom?: boolean;
  /** Transparent background (for still images). */
  transparent?: boolean;
  background?: string;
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

export interface Forge {
  /** Stop drawing (e.g. while a dialog covers it) and carry on later where it left off. */
  setPaused(paused: boolean): void;
  /** Freeze the clock at t seconds since start and draw (deterministic, for tests and stills). */
  seek(t: number): void;
  resize(): void;
  dispose(): void;
}

const FLY = 1.6;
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
  const stone = STONES[o.gem];
  const renderer = new THREE.WebGLRenderer({ canvas: o.canvas, antialias: true, alpha: !!o.transparent, preserveDrawingBuffer: !!o.transparent, powerPreference: "high-performance", failIfMajorPerformanceCaveat: !o.allowSoftware });
  renderer.setPixelRatio(o.pixelRatio ?? Math.min(window.devicePixelRatio || 1, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  if (o.transparent) renderer.setClearColor(0x000000, 0);
  const scene = new THREE.Scene();
  if (!o.transparent) scene.background = new THREE.Color(o.background ?? "#0b0a10");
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

  const gem = new THREE.Group();
  scene.add(gem);
  const geos = brilliantShards();
  const shards = geos.map((geo, k) => {
    const mat = mkMat(false), gmat = mkMat(true);
    const grp = new THREE.Group();
    const mesh = new THREE.Mesh(geo, mat);
    hook(mesh, mat);
    grp.add(mesh);
    const edges = new THREE.EdgesGeometry(geo, 20);
    const seamMat = new THREE.LineBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
    grp.add(new THREE.LineSegments(edges, seamMat));
    const ghostMesh = new THREE.Mesh(geo, gmat);
    hook(ghostMesh, gmat);
    const ghostEdgeMat = new THREE.LineBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.05, depthWrite: false });
    ghostMesh.add(new THREE.LineSegments(edges, ghostEdgeMat));
    gem.add(ghostMesh);
    grp.visible = false;
    gem.add(grp);
    disposables.push(geo, edges, seamMat, ghostEdgeMat);
    // Where it flies in from: high and wide on its own side, spiralling down onto the gem.
    const ang = (k + 0.5) * (TAU / 3);
    const from = new THREE.Vector3(Math.cos(ang) * 2.6, 1.7, Math.sin(ang) * 2.6);
    // A single shard (first or second daily): it condenses out of light above the gem, then sweeps
    // down in a wide arc (a quadratic curve through \`bend\`) and snaps into its slot.
    // In view space (x right, y up, z towards the camera), turned into the gem's frame every frame.
    const side = k === 1 ? 1 : -1;
    const bornW = new THREE.Vector3(side * 0.72, 0.5, 0.7);
    const bendW = new THREE.Vector3(-side * 1.05, 0.28, 0.9);
    const born = new THREE.Vector3();
    const bend = new THREE.Vector3();
    // Gathering (the third shard): every shard hovers apart, tilted out, before they all close in.
    const apart = new THREE.Vector3(Math.cos(ang) * 0.72, 0.16 + (k - 1) * 0.1, Math.sin(ang) * 0.72);
    const apartQ = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(-Math.sin(ang), 0, Math.cos(ang)), -0.42);
    const fromQ = new THREE.Quaternion().setFromEuler(new THREE.Euler(2.2 * (k - 1) + 1.1, 2.6 + k, 1.4 - k));
    return { grp, mat, gmat, seamMat, ghostMesh, from, born, bend, bornW, bendW, fromQ, apart, apartQ, start: null as number | null, locked: false };
  });

  // Sparkles: a trail behind the flying shard, and a burst when the gem is forged.
  const SP = 90;
  const spGeo = new THREE.BufferGeometry();
  const spPos = new Float32Array(SP * 3);
  const spAlpha = new Float32Array(SP);
  spGeo.setAttribute("position", new THREE.BufferAttribute(spPos, 3));
  spGeo.setAttribute("alpha", new THREE.BufferAttribute(spAlpha, 1));
  const dotTex = radialTexture([[0, "#fff"], [0.2, "rgba(255,255,255,.8)"], [1, "rgba(255,255,255,0)"]], 64);
  const spMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: { map: { value: dotTex }, color: { value: glowCol }, size: { value: 34 * renderer.getPixelRatio() } },
    vertexShader: "attribute float alpha;varying float a;uniform float size;void main(){a=alpha;vec4 mv=modelViewMatrix*vec4(position,1.);gl_PointSize=size*(.6+alpha*.6)/-mv.z;gl_Position=projectionMatrix*mv;}",
    fragmentShader: "uniform sampler2D map;uniform vec3 color;varying float a;void main(){gl_FragColor=vec4(color,1.)*texture2D(map,gl_PointCoord)*a;}",
  });
  const points = new THREE.Points(spGeo, spMat);
  points.frustumCulled = false;
  scene.add(points);
  disposables.push(spGeo, dotTex, spMat);
  const burst = Array.from({ length: SP }, (_, i) => {
    const a = (i * 2.399963) % TAU, e = ((i * 0.618) % 1) - 0.35, s = 0.7 + ((i * 0.37) % 1) * 1.3;
    return new THREE.Vector3(Math.cos(a) * s, e * s * 1.1, Math.sin(a) * s);
  });

  let composer: EffectComposer | null = null;
  let bloom: UnrealBloomPass | null = null;
  if (o.bloom) {
    composer = new EffectComposer(renderer);
    composer.addPass(new RenderPass(scene, cam));
    bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.35, 0.35, 1.1);
    composer.addPass(bloom);
    composer.addPass(new OutputPass());
  }

  const start = Math.max(0, Math.min(3, o.shards));
  const animIdx = o.animateLast && start > 0 ? start - 1 : -1;
  shards.forEach((s, i) => {
    s.grp.visible = i < start;
    s.start = i < start ? (i === animIdx ? 0.35 : -99) : null;
    s.locked = i !== animIdx;
  });
  // The third shard: all three gather. It flies into place beside the other two, they hover and turn,
  // then all three close in at once and fuse.
  const gather = animIdx === 2;
  const G_IN = 0.3, G_ARRIVE = 1.25, G_CLOSE = 2.15, G_FUSE = 2.8;
  const fuseAt = start === 3 ? (gather ? G_FUSE : -99) : null;
  const baseZoom = o.zoom ?? 1;
  // Single-shard timeline: condense from light, fly, snap into place.
  const A_BORN = 0.35, A_FLY = 1.05, A_LOCK = 2.3;
  const arrive = animIdx >= 0 && !gather;
  const bez = (s: { born: THREE.Vector3; bend: THREE.Vector3 }, p: number, out: THREE.Vector3) =>
    out.copy(s.born).multiplyScalar((1 - p) * (1 - p)).addScaledVector(s.bend, 2 * (1 - p) * p);
  let forgedFired = fuseAt !== null && fuseAt < 0;

  const tmpQ = new THREE.Quaternion(), idQ = new THREE.Quaternion(), invQ = new THREE.Quaternion();
  const tmpV = new THREE.Vector3();
  let clock = 0;

  function draw() {
    const fuse = fuseAt === null ? -1 : clock - fuseAt;
    // Spin: always turning in the air; quicker for a moment while a shard flies in and when it fuses.
    let rot = o.angle ?? 0;
    if (o.spin !== false) {
      const flying = gather ? easeInOut((clock - G_ARRIVE) / (G_FUSE - G_ARRIVE)) * 2.6 : arrive ? easeInOut((clock - A_FLY) / (A_LOCK - A_FLY)) * 0.9 + (clock > A_LOCK ? (1 - Math.exp(-(clock - A_LOCK) * 2)) * 1.6 : 0) : 1.4;
      rot += clock * 0.45 + flying + (fuse > 0 ? (1 - Math.exp(-fuse * 1.4)) * 3.2 : 0);
    }
    gem.rotation.set(0.1 + Math.sin(clock * 0.7) * 0.05, rot, Math.sin(clock * 0.5) * 0.04);
    gem.position.y = o.spin === false ? 0 : Math.sin(clock * 1.1) * 0.06;

    let flash = 0;
    let trailFrom: THREE.Vector3 | null = null;
    let trailT = 0;
    if (gather) {
      // Camera eases back to show the shards apart, then pushes in as they fuse.
      const close = easeInOut((clock - G_CLOSE) / (G_FUSE - G_CLOSE));
      const z = baseZoom * (0.8 + 0.2 * close + (fuse > 0 ? Math.exp(-fuse * 2.5) * 0.06 : 0));
      if (Math.abs(cam.zoom - z) > 1e-4) {
        cam.zoom = z;
        cam.updateProjectionMatrix();
      }
      const hover = clock - G_ARRIVE;
      shards.forEach((s, i) => {
        // The new shard drops in from above; the other two are already floating apart.
        const arrive = i === 2 ? ease((clock - G_IN) / (G_ARRIVE - G_IN)) : Math.min(1, ease(clock / 0.5));
        tmpV.copy(i === 2 ? s.from : s.apart).lerp(s.apart, arrive);
        if (i !== 2) tmpV.multiplyScalar(1 + (1 - arrive) * 0.25);
        // Bob gently while hovering.
        tmpV.y += Math.sin(clock * 3 + i * 2.1) * 0.05 * (1 - close);
        const pos = tmpV.multiplyScalar(1 - Math.pow(close, 1.6));
        s.grp.position.copy(pos);
        tmpQ.copy(i === 2 ? s.fromQ : s.apartQ).slerp(s.apartQ, arrive).slerp(idQ, close);
        s.grp.quaternion.copy(tmpQ);
        s.grp.scale.setScalar(i === 2 ? 0.6 + 0.4 * arrive : 0.85 + 0.15 * arrive);
        s.grp.visible = clock >= (i === 2 ? G_IN : 0);
        s.ghostMesh.visible = fuse <= 0;
        if (i === 2 && clock > G_ARRIVE && !s.locked) {
          s.locked = true;
          o.onLock?.(i);
        }
        const landed = i === 2 && clock > G_ARRIVE ? Math.exp(-(clock - G_ARRIVE) * 3.5) : 0;
        const fz = fuse > 0 ? Math.exp(-fuse * 2.2) : 0;
        // While apart, the seams glow and pulse faster and faster as they close in.
        const charge = hover > 0 && fuse <= 0 ? (0.1 + 0.2 * close) * (0.6 + 0.4 * Math.sin(clock * (8 + close * 18) + i)) : 0;
        s.mat.uniforms.flash!.value = landed * 0.5 + fz * 0.55 + close * close * 0.25 * (fuse <= 0 ? 1 : 0);
        s.mat.uniforms.bright!.value = 1 + charge * 0.4 + (fuse > 0 ? Math.exp(-fuse * 1.1) * 0.7 : 0);
        s.seamMat.opacity = Math.max(landed * 0.8, charge) + fz * 0.9;
        flash = Math.max(flash, landed, charge * 0.6);
      });
      if (clock > G_IN && clock < G_ARRIVE) {
        trailFrom = shards[2]!.grp.getWorldPosition(new THREE.Vector3());
        trailT = (clock - G_IN) / (G_ARRIVE - G_IN);
      }
    } else if (arrive) {
      const L = clock - A_LOCK;
      const kick = L > 0 ? Math.exp(-L * 3.2) : 0;
      // Camera: drifts back a little while the shard travels, punches in on the snap, settles.
      const z = baseZoom * (1 - 0.2 * easeInOut((clock - A_BORN) / 0.5) * (L > 0 ? Math.exp(-L * 4) : 1) + (L > 0 ? 0.05 * Math.exp(-L * 3) * Math.sin(Math.min(L * 9, Math.PI)) : 0));
      if (Math.abs(cam.zoom - z) > 1e-4) {
        cam.zoom = z;
        cam.updateProjectionMatrix();
      }
      // The whole stone gives a small springy bump when the shard lands.
      gem.scale.setScalar(1 + (L > 0 ? 0.075 * Math.exp(-L * 4.5) * Math.cos(L * 16) : 0));
      // Keep the flight path fixed on screen while the gem turns under it.
      gem.updateMatrixWorld();
      invQ.copy(gem.quaternion).invert();
      shards.forEach((s, i) => {
        s.born.copy(s.bornW).sub(gem.position).applyQuaternion(invQ);
        s.bend.copy(s.bendW).sub(gem.position).applyQuaternion(invQ);
        const placed = s.grp.visible;
        s.ghostMesh.visible = !placed || (i === animIdx && clock < A_FLY + (A_LOCK - A_FLY) * 0.6);
        if (i === animIdx) {
          // The empty slot breathes, so you can see where it's going.
          s.gmat.uniforms.flash!.value = L < 0 && clock > A_BORN ? 0.035 + 0.035 * Math.sin(clock * 7) : 0;
        }
        if (!placed) return;
        if (i !== animIdx) {
          // The shards already in place light up as the new one joins them.
          s.mat.uniforms.flash!.value = kick * 0.18;
          s.mat.uniforms.bright!.value = 1 + kick * 0.4;
          s.seamMat.opacity = 0;
          return;
        }
        const born = Math.min(1, Math.max(0, (clock - A_BORN) / (A_FLY - A_BORN)));
        const fly = Math.min(1, Math.max(0, (clock - A_FLY) / (A_LOCK - A_FLY)));
        // Fast out of the light, slow and precise into the slot.
        const p = fly < 1 ? 1 - Math.pow(1 - easeInOut(fly), 1.6) : 1;
        if (clock < A_BORN) {
          s.grp.visible = true;
          s.grp.scale.setScalar(0.0001);
          return;
        }
        if (fly <= 0) {
          s.grp.position.copy(s.born);
          s.grp.position.y += (1 - born) * 0.25;
          // Grows out of the light with a little overshoot, turning on itself.
          const g = born < 1 ? 1 + 2.7 * (born - 1) ** 3 + 1.7 * (born - 1) ** 2 : 1;
          s.grp.scale.setScalar(Math.max(0.0001, 0.62 * g));
          tmpQ.setFromEuler(new THREE.Euler(born * 2.4 + 0.6, born * 5, 0.4));
          s.grp.quaternion.copy(tmpQ);
          s.mat.uniforms.flash!.value = 0.55 * (1 - born) * (1 - born) + 0.06;
          s.mat.uniforms.bright!.value = 1.3;
        } else {
          bez(s, p, s.grp.position);
          s.grp.scale.setScalar(0.62 + 0.38 * easeInOut(fly));
          tmpQ.setFromEuler(new THREE.Euler(2.4 + 0.6, 5, 0.4)).slerp(idQ, easeInOut(fly));
          s.grp.quaternion.copy(tmpQ);
          s.mat.uniforms.flash!.value = fly < 1 ? 0.06 * (1 - fly) : kick * 0.3;
          s.mat.uniforms.bright!.value = fly < 1 ? 1.25 - 0.2 * fly : 1 + kick * 0.45;
          if (fly < 1) {
            trailFrom = s.grp.getWorldPosition(new THREE.Vector3());
            trailT = fly;
          }
        }
        if (L > 0 && !s.locked) {
          s.locked = true;
          o.onLock?.(i);
        }
        // A brief line of light along the new seams, then it's one stone again.
        s.seamMat.opacity = L > 0 ? Math.exp(-L * 5) * 0.55 : 0;
        flash = Math.max(flash, kick * 0.7, fly <= 0 && clock > A_BORN ? 0.4 * (1 - born) : 0);
      });
    } else shards.forEach((s, i) => {
      const placed = s.grp.visible;
      const tt = placed && s.start !== null ? (clock - s.start) / FLY : 0;
      const p = ease(tt);
      s.ghostMesh.visible = !placed || tt < 1;
      if (!placed) return;
      // Spiral in: the start point swings round the gem as it closes in.
      const swing = (1 - p) * 2.2;
      tmpV.copy(s.from).applyAxisAngle(new THREE.Vector3(0, 1, 0), swing).multiplyScalar(Math.pow(1 - p, 1.3));
      s.grp.position.copy(tmpV);
      tmpQ.copy(s.fromQ).slerp(idQ, easeInOut(tt));
      s.grp.quaternion.copy(tmpQ);
      s.grp.scale.setScalar(tt < 1 ? 0.55 + 0.45 * p : 1);
      if (tt > 0 && tt < 1) {
        trailFrom = s.grp.getWorldPosition(new THREE.Vector3());
        trailT = tt;
      }
      const lock = clock - (s.start ?? 0) - FLY;
      if (lock > 0 && !s.locked) {
        s.locked = true;
        o.onLock?.(i);
      }
      const f = lock > 0 && lock < 1.5 ? Math.exp(-lock * 3.2) : 0;
      const fz = fuse > 0 ? Math.exp(-fuse * 2.2) : 0;
      s.mat.uniforms.flash!.value = f * 0.45 + fz * 0.4;
      s.mat.uniforms.bright!.value = 1 + (fuse > 0 ? Math.exp(-fuse * 1.1) * 0.6 : 0) + (tt > 0 && tt < 1 ? 0.25 : 0);
      s.seamMat.opacity = f * 0.75 + fz * 0.85;
      flash = Math.max(flash, f);
    });

    // Sparkle trail behind the flying shard (first 40 points), burst on fusion (the rest).
    const TR = 40;
    const streaming = gather && clock > G_ARRIVE && fuse <= 0;
    for (let i = 0; i < TR; i++) {
      if (streaming) {
        // Energy drawn from each shard into the heart of the gem.
        const sh = shards[i % 3]!;
        const f = (i / TR + clock * 1.3) % 1;
        sh.grp.getWorldPosition(tmpV);
        tmpV.multiplyScalar(1 - f);
        spPos[i * 3] = tmpV.x + Math.sin(i * 12.9898 + clock * 4) * 0.06 * (1 - f);
        spPos[i * 3 + 1] = tmpV.y + Math.cos(i * 78.233) * 0.06 * (1 - f);
        spPos[i * 3 + 2] = tmpV.z;
        spAlpha[i] = Math.sin(f * Math.PI) * 0.9;
      } else if (arrive && clock > A_BORN && clock < A_FLY) {
        // Light condensing into the new shard: specks spiral in from all round.
        const sh = shards[animIdx]!;
        const born = (clock - A_BORN) / (A_FLY - A_BORN);
        const a = i * 2.399963 + clock * 3;
        const r = (1 - born) * (0.5 + ((i * 0.618) % 1) * 0.9);
        tmpV.set(Math.cos(a) * r, Math.sin(i * 1.7) * r * 0.6, Math.sin(a) * r).add(sh.born).applyMatrix4(gem.matrixWorld);
        spPos[i * 3] = tmpV.x;
        spPos[i * 3 + 1] = tmpV.y;
        spPos[i * 3 + 2] = tmpV.z;
        spAlpha[i] = Math.min(1, born * 4) * (0.6 + 0.4 * Math.sin(i + clock * 12));
      } else if (arrive && trailFrom) {
        // A comet tail along the flight path.
        const lag = i / TR;
        const sh = shards[animIdx]!;
        const fp = Math.max(0, trailT - lag * 0.3);
        const p = 1 - Math.pow(1 - easeInOut(fp), 1.6);
        bez(sh, p, tmpV).applyMatrix4(gem.matrixWorld);
        spPos[i * 3] = tmpV.x + Math.sin(i * 12.9898) * 0.05 * lag;
        spPos[i * 3 + 1] = tmpV.y + Math.cos(i * 78.233) * 0.05 * lag;
        spPos[i * 3 + 2] = tmpV.z;
        spAlpha[i] = (1 - lag) * Math.min(1, (1 - trailT) * 6) * (fp > 0 ? 1 : 0);
      } else if (trailFrom && !gather) {
        const lag = i / TR;
        const shard = shards[animIdx]!;
        const tp = ease(trailT - lag * 0.22);
        tmpV.copy(shard.from).applyAxisAngle(new THREE.Vector3(0, 1, 0), (1 - tp) * 2.2).multiplyScalar(Math.pow(1 - tp, 1.3));
        tmpV.applyMatrix4(gem.matrixWorld);
        const jitter = Math.sin(i * 12.9898) * 0.08;
        spPos[i * 3] = tmpV.x + jitter;
        spPos[i * 3 + 1] = tmpV.y + Math.cos(i * 78.233) * 0.08;
        spPos[i * 3 + 2] = tmpV.z;
        spAlpha[i] = (1 - lag) * 0.9 * Math.min(1, (1 - trailT) * 5);
      } else if (trailFrom && gather) {
        const lag = i / TR;
        const p = ease(trailT - lag * 0.25);
        tmpV.copy(shards[2]!.from).lerp(shards[2]!.apart, p).applyMatrix4(gem.matrixWorld);
        spPos[i * 3] = tmpV.x + Math.sin(i * 12.9898) * 0.07;
        spPos[i * 3 + 1] = tmpV.y + Math.cos(i * 78.233) * 0.07;
        spPos[i * 3 + 2] = tmpV.z;
        spAlpha[i] = (1 - lag) * 0.9 * Math.min(1, (1 - trailT) * 5);
      } else spAlpha[i] = 0;
    }
    const fz = fuse > 0 ? fuse : -1;
    const lz = arrive ? clock - A_LOCK : -1;
    for (let i = TR; i < SP; i++) {
      if (lz > 0 && lz < 2.2) {
        // A ring of sparks thrown out round the gem's girdle when the shard snaps in.
        const v = burst[i]!, k = 1 - Math.exp(-lz * 2.4);
        spPos[i * 3] = v.x * k * 1.25;
        spPos[i * 3 + 1] = v.y * k * 0.35 + lz * 0.12 + 0.05;
        spPos[i * 3 + 2] = v.z * k * 1.25;
        spAlpha[i] = Math.min(1, lz * 8) * (1 - lz / 2.2) * (0.5 + 0.5 * Math.sin(i * 3.1 + lz * 11) ** 2);
      } else if (fz > 0 && fz < 4) {
        const v = burst[i]!, k = 1 - Math.exp(-fz * 1.1);
        spPos[i * 3] = v.x * k * 1.6;
        spPos[i * 3 + 1] = v.y * k * 1.2 + fz * 0.08;
        spPos[i * 3 + 2] = v.z * k * 1.6;
        spAlpha[i] = Math.min(1, fz * 5) * (1 - fz / 4) * (0.5 + 0.5 * Math.sin(i * 3.1 + fz * 9) ** 2);
      } else spAlpha[i] = 0;
    }
    spGeo.attributes.position!.needsUpdate = true;
    spGeo.attributes.alpha!.needsUpdate = true;

    if (fuse > 0 && !forgedFired) {
      forgedFired = true;
      o.onForged?.();
    }
    if (bloom) bloom.strength = 0.32 + flash * 0.35 + (fz > 0 ? Math.exp(-fz * 1.6) * 0.9 : 0) + (lz > 0 ? Math.exp(-lz * 2.5) * 0.55 : 0) + (trailFrom ? 0.15 : 0);
    haloMat.opacity = 0.08 + flash * 0.2 + (start === 3 && fuse > 0 ? 0.16 + Math.exp(-fz * 1.4) * 0.3 : start === 3 && fuseAt !== null && fuseAt < 0 ? 0.16 : 0);
    ringMat.opacity = fz > 0 && fz < 2.4 ? (1 - fz / 2.4) * 0.8 : lz > 0 && lz < 1.3 ? (1 - lz / 1.3) * 0.7 : 0;
    // Rays: a blaze at the moment of fusion, then a slow, quiet shine behind the finished gem.
    const done3 = start === 3 && (fz > 0 || (fuseAt !== null && fuseAt < 0));
    rayMat.opacity = done3 ? 0.13 + (fz > 0 ? Math.exp(-fz * 1.3) * 0.75 : 0) : gather ? easeInOut((clock - G_CLOSE) / (G_FUSE - G_CLOSE)) * 0.12 : lz > 0 ? Math.exp(-lz * 1.8) * 0.3 : 0;
    rayMat.rotation = clock * 0.12;
    const rs = lz > 0 && !done3 ? 3 + 1.6 * (1 - Math.exp(-lz * 3)) : 6 * (fz > 0 ? 0.6 + 0.4 * (1 - Math.exp(-fz * 3)) : 1);
    rays.scale.set(rs, rs, 1);
    ring.scale.setScalar(fz > 0 ? 1 + fz * 2.2 : lz > 0 ? 1 + (1 - Math.exp(-lz * 3)) * 1.6 : 1);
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
    if (!frozen) clock += Math.min((now - last) / 1000, 0.05);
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
    seek(t) {
      frozen = true;
      clock = t;
      draw();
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
