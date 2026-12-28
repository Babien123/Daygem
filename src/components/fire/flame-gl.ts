/**
 * The streak's fire: a small fragment shader that draws one living flame (three tongues of warped noise,
 * coloured from a white-hot heart to a red skin, with its own light around it) on a transparent canvas.
 */
const VERT = `attribute vec2 a;varying vec2 v;void main(){v=a*.5+.5;gl_Position=vec4(a,0.,1.);}`;

const FRAG = `#extension GL_OES_standard_derivatives : enable
precision highp float;
varying vec2 v;
uniform vec2 u_size;     // css px
uniform float u_t;       // seconds
uniform float u_h;       // flame height, css px
uniform float u_w;       // flame width, css px
uniform float u_base;    // px from the bottom to the root of the flame
uniform float u_heat;    // 0 cold .. 1 lit .. >1 flaring
uniform vec3 u_c0,u_c1,u_c2,u_c3; // core, body, edge, rim
vec2 hash(vec2 p){p=vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3)));return -1.+2.*fract(sin(p)*43758.5453);}
float noise(vec2 p){const float K1=.366025404,K2=.211324865;vec2 i=floor(p+(p.x+p.y)*K1),a=p-i+(i.x+i.y)*K2;float m=step(a.y,a.x);vec2 o=vec2(m,1.-m),b=a-o+K2,c=a-1.+2.*K2;vec3 h=max(.5-vec3(dot(a,a),dot(b,b),dot(c,c)),0.),n=h*h*h*h*vec3(dot(a,hash(i)),dot(b,hash(i+o)),dot(c,hash(i+1.)));return dot(n,vec3(70.));}
float fbm(vec2 p){float f=.5*noise(p);p=mat2(1.6,1.2,-1.2,1.6)*p;f+=.25*noise(p);p=mat2(1.6,1.2,-1.2,1.6)*p;f+=.125*noise(p);return f;}
// One tongue: a teardrop that leans and tears at the tip. >0 inside, 1 deep inside.
float tongue(vec2 p,float w,float h,float seed,float t){
  float y=p.y/h,up=clamp(y,0.,1.4);
  float n=fbm(vec2(p.x/w*.6+seed*7.3,y*1.35-t*1.6+seed*3.1));
  float sway=noise(vec2(seed*9.+t*.5,y*.9-t*.95));
  float x=p.x/w+(n*.95*(.3+up)+sway*.6*up)*smoothstep(0.,.5,up);
  float q=clamp((y+.1)/1.1,0.,1.);
  // A drop: round at the root, widest a quarter up, drawn out into a point.
  float body=pow(q,.68)*pow(1.-q,1.5)*2.62*(1.+.16*n);
  return (body-abs(x))/.62-.9*smoothstep(.86,1.25,up);
}
void main(){
  vec2 px=vec2(v.x*u_size.x-u_size.x*.5,v.y*u_size.y-u_base);
  float t=u_t,w=u_w*.5,h=u_h;
  float a=tongue(px,w,h,1.,t);
  float b=tongue(px-vec2(-w*.46,h*.16),w*.5,h*.6,2.,t*1.12)-.6*smoothstep(.2,.02,px.y/h);
  float c=tongue(px-vec2(w*.5,h*.13),w*.44,h*.46,3.,t*1.2)-.6*smoothstep(.17,.0,px.y/h);
  float k=.16;
  float m=max(k-abs(a-b),0.)/k;float d=max(a,b)+m*m*k*.25;
  m=max(k-abs(d-c),0.)/k;d=max(d,c)+m*m*k*.25;
  float y=clamp(px.y/h,0.,1.);
  float flow=fbm(vec2(px.x/w*1.5+3.,px.y/w*.75-t*2.));
  float fine=fbm(vec2(px.x/w*3.2-5.,px.y/w*1.5-t*3.1));
  float edge=fwidth(d)*1.1+.015;
  float alpha=smoothstep(0.,edge+.2*y*y,d);
  // Hottest low in the middle; it cools towards the skin and the tips.
  float low=smoothstep(-.1,.2,px.y/h);
  float dh=max(a,max(b,c)*.55);dh=mix(dh,d,.25);
  float heat=clamp(dh*1.*(.45+.55*low)+flow*.38*(.3+y)+fine*.1-y*.42+.17,0.,1.);
  vec3 col=mix(u_c3,u_c2,smoothstep(-.05,.2,heat));
  col=mix(col,u_c1,smoothstep(.18,.52,heat));
  col=mix(col,u_c0,smoothstep(.55,1.02,heat));
  float g=exp(-pow(length((px-vec2(0.,h*.34))/vec2(1.,1.15))/(h*.56),2.)*2.4);
  float near=exp(-max(-d,0.)*4.5)*smoothstep(1.,.45,px.y/h)*smoothstep(-.1,.08,px.y/h);
  float gl=(g*.34+near*.3)*clamp(u_heat,0.,1.6);
  vec2 q=abs(v-.5)*2.;gl*=smoothstep(1.,.7,q.x)*smoothstep(1.,.75,q.y);
  vec3 cold=vec3(.17,.17,.21)+vec3(.12)*heat;
  col=mix(cold,col*(1.+.18*max(u_heat-1.,0.)),clamp(u_heat,0.,1.));
  gl_FragColor=vec4(col*alpha+u_c2*gl*(1.-alpha),clamp(alpha+gl*.4*(1.-alpha),0.,1.));
}`;

export type FlameLevel = 1 | 2 | 3 | 4 | 5;
type Rgb = readonly [number, number, number];

/** Heart, body, edge, skin for each flame level (see StreakFlame's colours). */
export const FIRE: Record<FlameLevel, readonly [Rgb, Rgb, Rgb, Rgb]> = {
  1: [[255, 246, 214], [255, 176, 70], [250, 98, 32], [182, 34, 16]],
  2: [[255, 250, 220], [255, 184, 64], [250, 92, 24], [190, 32, 16]],
  3: [[255, 253, 235], [255, 214, 96], [255, 146, 32], [214, 74, 14]],
  4: [[255, 255, 255], [255, 240, 190], [255, 196, 96], [226, 120, 40]],
  5: [[250, 244, 255], [204, 168, 255], [132, 76, 246], [74, 28, 170]],
};

export interface FlameShape {
  /** Seconds. */
  t: number;
  /** Height and width of the flame, CSS px. */
  h: number;
  w: number;
  /** 0 cold and grey, 1 burning, above 1 flaring. */
  heat: number;
}

export interface FlamePainter {
  draw(shape: FlameShape): void;
  /** Draw fewer pixels (for machines that can't keep up). */
  scale(factor: number): void;
  dispose(): void;
}

/** Null when the browser has no WebGL (the caller shows the drawn flame instead). */
export function createFlame(canvas: HTMLCanvasElement, size: { w: number; h: number; base: number }, level: FlameLevel, dpr: number): FlamePainter | null {
  const gl = canvas.getContext("webgl", { alpha: true, premultipliedAlpha: true, antialias: false, depth: false });
  if (!gl || !gl.getExtension("OES_standard_derivatives")) return null;
  const program = gl.createProgram();
  if (!program) return null;
  for (const [type, source] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]] as const) {
    const shader = gl.createShader(type);
    if (!shader) return null;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const a = gl.getAttribLocation(program, "a");
  gl.enableVertexAttribArray(a);
  gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
  const at = (name: string) => gl.getUniformLocation(program, name);
  const u = { t: at("u_t"), h: at("u_h"), w: at("u_w"), heat: at("u_heat") };
  const resize = (k: number) => {
    canvas.width = Math.round(size.w * k);
    canvas.height = Math.round(size.h * k);
    gl.viewport(0, 0, canvas.width, canvas.height);
  };
  resize(dpr);
  gl.uniform2f(at("u_size"), size.w, size.h);
  gl.uniform1f(at("u_base"), size.base);
  FIRE[level].forEach((c, i) => gl.uniform3f(at(`u_c${i}`), c[0] / 255, c[1] / 255, c[2] / 255));
  return {
    draw({ t, h, w, heat }) {
      gl.uniform1f(u.t, t);
      gl.uniform1f(u.h, h);
      gl.uniform1f(u.w, w);
      gl.uniform1f(u.heat, heat);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    scale: (k) => resize(dpr * k),
    dispose: () => gl.getExtension("WEBGL_lose_context")?.loseContext(),
  };
}
