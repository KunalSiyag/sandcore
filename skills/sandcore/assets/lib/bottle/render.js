// Renders a sand bottle on a table: the glass (reflection, refraction through its wall, a
// darker rim where it is seen edge-on), the sand pressed against the inside of the glass with
// its grains, the sand's top seen through the neck, a stick, the table and the bottle's shadow.
// It reuses the sand world's lens and film chain (depth of field, bloom, grade).
import * as THREE from 'three';
import { DuneRenderer } from '../dune/render.js';
import { Terrain } from '../dune/terrain.js';
import { sandTable } from '../dune/sands.js';
import { BOTTLE } from './model.js';

const B = BOTTLE;
const MARCH = /* glsl */ `
precision highp float;
uniform sampler2D tWall; uniform sampler2D tTop; uniform sampler2D tS;
uniform mat4 uInvVP; uniform mat4 uVP; uniform vec3 uCam; uniform float uPix, uTime;
uniform vec3 uSunDir, uSunCol, uSky, uBounce, uBg;
uniform vec4 uStick; // on, angle, tip, radius
uniform float uH, uNA;
in vec2 vUv; out vec4 outC;
const float BODY = ${B.body.toFixed(3)}, BODYTOP = ${B.bodyTop.toFixed(3)}, SHOULDER = ${B.shoulder.toFixed(3)}, NECK = ${B.neck.toFixed(3)}, NECKTOP = ${B.neckTop.toFixed(3)}, GLASS = ${B.glass.toFixed(3)}, FLOOR = ${B.floor.toFixed(3)};
const float TAU = 6.2831853;
vec3 toLin(vec3 c){ return pow(c, vec3(2.2)); }
float h13(vec3 p){ p = fract(p*0.1031); p += dot(p, p.zyx+31.32); return fract((p.x+p.y)*p.z); }
float vn3(vec3 p){ vec3 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
  return mix(mix(mix(h13(i), h13(i+vec3(1,0,0)), f.x), mix(h13(i+vec3(0,1,0)), h13(i+vec3(1,1,0)), f.x), f.y),
             mix(mix(h13(i+vec3(0,0,1)), h13(i+vec3(1,0,1)), f.x), mix(h13(i+vec3(0,1,1)), h13(i+vec3(1,1,1)), f.x), f.y), f.z); }
vec3 hash33(vec3 p){ p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.xxy + p.yxx) * p.zyx); }
vec3 grainCol(int s, float r){ for (int k = 1; k <= 6; k++) { vec4 g = texelFetch(tS, ivec2(k, s), 0); if (r < g.w) return g.rgb; } return texelFetch(tS, ivec2(1, s), 0).rgb; }

float outerR(float y){
  if (y < BODYTOP) { float t = max(0.0, 1.0 - y / 0.6); return BODY - 0.25 * t * t; }
  if (y < SHOULDER) { float t = (y - BODYTOP) / (SHOULDER - BODYTOP); return mix(BODY, NECK, t*t*(3.0-2.0*t)); }
  if (y < NECKTOP) return NECK;
  return NECK + 0.22;
}
float slope(float y){ return (outerR(y + 0.05) - outerR(y - 0.05)) / 0.1; }
// the glass: outside of the outer surface is air; inside the inner surface is the bottle's room
float dOuter(vec3 p){
  float r = length(p.xz);
  float d = (r - outerR(p.y)) / sqrt(1.0 + slope(p.y) * slope(p.y));
  d = max(d, -p.y);
  float lip = max(abs(p.y - NECKTOP - 0.18) - 0.18, length(vec2(r - NECK - 0.02, 0.0)) - 0.26);
  d = min(max(d, p.y - NECKTOP - 0.36), lip);
  return d;
}
float dInner(vec3 p){
  float r = length(p.xz);
  float d = (r - (outerR(p.y) - GLASS)) / sqrt(1.0 + slope(p.y) * slope(p.y));
  return max(d, FLOOR - p.y);
}
float stickD(vec3 p){
  if (uStick.x < 0.5) return 1e5;
  float R = outerR(uStick.z) - GLASS - uStick.w - 0.02;
  vec3 a = vec3(cos(uStick.y) * R, uStick.z, sin(uStick.y) * R);
  vec3 b = vec3(cos(uStick.y) * 0.5, NECKTOP + 9.0, sin(uStick.y) * 0.5);
  vec3 pa = p - a, ba = b - a; float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0);
  return length(pa - ba * h) - uStick.w * (0.6 + 0.4 * h);
}
// the sand top inside, at a point (wall top blended to the centre top)
float sandTop(vec3 p){
  float a = atan(p.z, p.x); float u = fract(a / TAU);
  vec4 t = texture(tTop, vec2(u, 0.5));
  float R = outerR(4.0) - GLASS; float k = min(1.0, dot(p.xz, p.xz) / (R * R));
  return mix(t.y, t.x, k);
}
vec4 wallAt(float a, float y){ return texelFetch(tWall, ivec2(int(fract(a / TAU) * uNA) , int(clamp(y / uH, 0.0, 0.9999) * ${1024}.0)), 0); }
vec3 env(vec3 d){
  // a dim studio: a warm backdrop, a big soft window to the left, a strip light to the right
  vec3 c = mix(uBg * 0.6, uBg * 1.6, smoothstep(-0.2, 0.6, d.y));
  c += vec3(2.4, 2.25, 2.0) * smoothstep(0.75, 0.92, dot(d, normalize(vec3(-0.8, 0.45, 0.4))));
  c += vec3(1.3, 1.4, 1.6) * smoothstep(0.06, 0.0, abs(d.x - 0.82)) * smoothstep(-0.1, 0.2, d.y) * step(0.0, d.z + 0.3);
  return c;
}
float table(vec3 p){ return p.y; }
vec3 tableCol(vec3 p){
  float g = vn3(vec3(p.x * 0.25, 0.0, p.z * 2.5)) * 0.6 + vn3(vec3(p.x * 1.5, 0.0, p.z * 18.0)) * 0.4;
  return toLin(vec3(0.36, 0.24, 0.15)) * (0.75 + 0.45 * g);
}
// shade sand pressed on the glass at point q (cylinder coordinates a, y)
vec3 sandWall(vec3 q, float a, vec3 nOut, vec3 L, float lightIn){
  // grains: a 2D cellular pattern on the glass, colour looked up at each grain's centre
  vec2 uv = vec2(a * BODY, q.y) / 0.028;
  vec2 i = floor(uv), f = fract(uv); float f1 = 9.0, f2 = 9.0; vec2 cc = vec2(0); vec3 cid = vec3(0);
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    vec2 o = vec2(x, y); vec3 h = hash33(vec3(i + o, 5.0)); vec2 r = o + h.xy - f; float d = dot(r, r);
    if (d < f1) { f2 = f1; f1 = d; cc = r; cid = h; } else if (d < f2) f2 = d;
  }
  f1 = sqrt(f1); f2 = sqrt(f2);
  vec2 gcen = (i + f + cc) * 0.028;
  vec4 s = wallAt(gcen.x / BODY, gcen.y);
  if (s.a < 0.5) s = wallAt(a, q.y);
  int sa = int(s.r * 255.0 + 0.5), sb = int(s.g * 255.0 + 0.5);
  int pick = cid.z < s.b ? sb : sa;
  vec3 alb = grainCol(pick, fract(cid.x * 7.13 + cid.y));
  float edge = smoothstep(0.0, 0.25, f2 - f1);
  alb *= 0.55 + 0.45 * edge;
  // light: through the glass from the key, plus the room
  float ndl = max(dot(nOut, L), 0.0);
  vec3 col = alb * (uSunCol * (0.25 + 0.75 * ndl) * lightIn + uSky * 0.6 + uBounce * 0.4);
  // grains touching the glass catch a glint
  vec3 gn = normalize(nOut + vec3(cc.x, cc.y, 0.0) * 0.8);
  col += uSunCol * pow(max(dot(reflect(-L, gn), nOut), 0.0), 60.0) * step(0.92, cid.y) * 0.6;
  return col;
}

void main(){
  vec4 a4 = uInvVP * vec4(vUv*2.0-1.0, -1.0, 1.0); a4 /= a4.w;
  vec4 b4 = uInvVP * vec4(vUv*2.0-1.0, 1.0, 1.0); b4 /= b4.w;
  vec3 ro = uCam, rd = normalize(b4.xyz - a4.xyz);
  vec3 L = normalize(uSunDir);
  // march: the bottle's outside, the stick, the table
  float t = 0.0; int what = 0;
  for (int i = 0; i < 300; i++) {
    vec3 p = ro + rd * t;
    float d1 = dOuter(p), d2 = stickD(p), d3 = table(p);
    float d = min(min(d1, d2), d3);
    if (d < 0.0004 * t + 0.0005) { what = d == d1 ? 1 : d == d2 ? 2 : 3; break; }
    t += d * 0.8;
    if (t > 300.0) break;
  }
  vec3 col; float depth = t;
  if (what == 0) { col = env(rd); depth = 1e4; }
  else {
    vec3 p = ro + rd * t;
    if (what == 3) {
      // table, with the bottle's soft shadow (glass passes some light, the sand none)
      float sh = 1.0, st = 0.05;
      for (int k = 0; k < 60; k++) { vec3 q = p + L * st; float h = min(dInner(q) < 0.0 && q.y < sandTop(q) ? -1.0 : dOuter(q), stickD(q)); sh = min(sh, 8.0 * max(h, 0.0) / st + (dInner(q) < 0.0 && q.y > sandTop(q) ? 0.55 : 0.0)); st += clamp(abs(h), 0.03, 0.6); if (sh < 0.02 || st > 40.0) break; }
      sh = clamp(sh, 0.0, 1.0);
      vec3 alb = tableCol(p);
      col = alb * (uSunCol * max(L.y, 0.0) * sh + uSky * 0.7 * (0.6 + 0.4 * smoothstep(0.0, 6.0, length(p.xz))) + uBounce * 0.2);
      // caustic: light focused through the glass and sand-free top onto the table
      col += alb * uSunCol * 0.15 * smoothstep(0.4, 0.0, sh) * 0.0;
    } else if (what == 2) {
      vec3 n = normalize(vec3(stickD(p + vec3(0.002,0,0)) - stickD(p - vec3(0.002,0,0)), stickD(p + vec3(0,0.002,0)) - stickD(p - vec3(0,0.002,0)), stickD(p + vec3(0,0,0.002)) - stickD(p - vec3(0,0,0.002))));
      vec3 alb = toLin(vec3(0.62, 0.45, 0.28)) * (0.8 + 0.3 * vn3(p * vec3(30.0, 2.0, 30.0)));
      col = alb * (uSunCol * max(dot(n, L), 0.0) + uSky * 0.6);
    } else {
      // glass: reflect the room, refract into the wall and through to the inside
      const vec2 e = vec2(0.002, 0.0);
      vec3 n = normalize(vec3(dOuter(p + e.xyy) - dOuter(p - e.xyy), dOuter(p + e.yxy) - dOuter(p - e.yxy), dOuter(p + e.yyx) - dOuter(p - e.yyx)));
      float cosi = max(dot(-rd, n), 0.0);
      float fr = 0.04 + 0.96 * pow(1.0 - cosi, 5.0);
      vec3 refl = env(reflect(rd, n));
      vec3 r1 = refract(rd, n, 1.0 / 1.5);
      // through the glass wall: path length gives the green-grey tint at the edges
      float s = 0.0; vec3 q = p; bool inside = false;
      for (int k = 0; k < 48; k++) { q = p + r1 * s; if (dInner(q) < 0.0) { inside = true; break; } s += 0.02; if (dOuter(q) > 0.01 && s > 0.05) break; }
      vec3 tint = exp(-s * vec3(1.6, 0.7, 1.0) * 1.2);
      vec3 through;
      if (inside) {
        vec3 ni = normalize(vec3(q.x, -slope(q.y) * length(q.xz), q.z));
        vec3 r2 = refract(r1, -ni, 1.5); if (dot(r2, r2) < 0.5) r2 = rd;
        float a = atan(q.z, q.x);
        vec4 w = wallAt(a, q.y);
        float lightIn = clamp(dot(ni, L) * 0.6 + 0.6, 0.15, 1.0);
        if (w.a > 0.5 && q.y < texture(tTop, vec2(fract(a / TAU), 0.5)).x) {
          through = sandWall(q, a, ni, L, lightIn);
        } else {
          // the empty part of the bottle: march to the sand's top, the stick or the far wall
          float u = 0.02; vec3 m = q; int hit = 0;
          for (int k = 0; k < 120; k++) {
            m = q + r2 * u;
            if (stickD(m) < 0.003) { hit = 3; break; }
            if (m.y < sandTop(m)) { hit = 1; break; }
            if (dInner(m) > 0.0) { hit = 2; break; }
            u += max(0.01, min(-dInner(m), abs(m.y - sandTop(m)) * 0.5));
          }
          if (hit == 1) {
            float a2 = atan(m.z, m.x);
            vec4 w2 = wallAt(a2, max(texture(tTop, vec2(fract(a2 / TAU), 0.5)).x - 0.03, 0.0));
            int sa = int(w2.r * 255.0 + 0.5);
            vec3 gh = hash33(floor(m / 0.03));
            vec3 alb = grainCol(gh.z < w2.b ? int(w2.g * 255.0 + 0.5) : sa, gh.x);
            float topLight = smoothstep(NECK * 1.3, 0.0, length(m.xz)) * 0.8 + 0.2;
            through = alb * (uSunCol * 0.35 * topLight + uSky * 0.5) * 0.8;
          } else if (hit == 3) {
            through = toLin(vec3(0.62, 0.45, 0.28)) * (uSunCol * 0.4 + uSky * 0.5) * 0.7;
          } else if (hit == 2) {
            float a2 = atan(m.z, m.x);
            vec4 w2 = wallAt(a2, m.y);
            if (w2.a > 0.5 && m.y < texture(tTop, vec2(fract(a2 / TAU), 0.5)).x) {
              vec3 nb = normalize(vec3(-m.x, 0.0, -m.z));
              through = sandWall(m, a2, -nb, L, 0.35) * 0.55;
            } else {
              // out through the far wall (a thin slab: the ray leaves nearly as it came in, the
              // body bending it a little): what lies behind the bottle, slightly shifted
              vec3 r3 = normalize(mix(rd, r2, 0.06));
              through = env(r3) * 0.9;
              if (r3.y < 0.0) { float tt = -m.y / r3.y; vec3 tp = m + r3 * tt; if (length(tp.xz) < 60.0) through = tableCol(tp) * (uSunCol * max(L.y, 0.0) * 0.9 + uSky * 0.7) * 0.9; }
            }
          } else through = env(r2);
        }
      } else {
        through = env(r1);
      }
      col = through * tint * (1.0 - fr) + refl * fr;
      // highlights of the window and the strip in the glass
      col += uSunCol * pow(max(dot(reflect(-L, n), -rd), 0.0), 400.0) * 3.0;
    }
  }
  outC = vec4(col, depth);
  vec4 cl = uVP * vec4(ro + rd * min(depth, 900.0), 1.0);
  gl_FragDepth = what == 0 ? 1.0 : clamp((cl.z / cl.w) * 0.5 + 0.5, 0.0, 1.0);
}
`;

export class BottleRenderer extends DuneRenderer {
  constructor(stage, bottle, opts) {
    super(stage, new Terrain({ nx: 64 }), opts);
    this.B = bottle;
    this.tWall = new THREE.DataTexture(bottle.wall, bottle.na, bottle.ny, THREE.RGBAFormat, THREE.UnsignedByteType);
    this.tTop = new THREE.DataTexture(bottle.top, bottle.na, 1, THREE.RGBAFormat, THREE.FloatType);
    for (const t of [this.tWall, this.tTop]) { t.magFilter = t.minFilter = THREE.NearestFilter; t.wrapS = THREE.RepeatWrapping; t.needsUpdate = true; }
    this.tTop.magFilter = this.tTop.minFilter = THREE.LinearFilter;
    const st = sandTable();
    const tS = new THREE.DataTexture(st.data, st.width, st.height, THREE.RGBAFormat, THREE.FloatType); tS.needsUpdate = true;
    const old = this.mMarch.uniforms;
    this.mMarch = new THREE.ShaderMaterial({
      vertexShader: this.mMarch.vertexShader, fragmentShader: MARCH, glslVersion: THREE.GLSL3, depthTest: true, depthWrite: true,
      uniforms: { ...old, tWall: { value: this.tWall }, tTop: { value: this.tTop }, tS: { value: tS }, uStick: { value: new THREE.Vector4() }, uH: { value: bottle.h }, uNA: { value: bottle.na } },
    });
    this.view.pos.set(0, 9, 34); this.view.target.set(0, 7.5, 0); this.view.fov = 30;
    Object.assign(this.look, { aperture: 30, maxR: 10, vig: 0.38 });
    this.look.sunDir.set(-0.7, 0.55, 0.5); this.look.sky.set(0.22, 0.22, 0.25); this.look.bg.set(0.05, 0.04, 0.035); this.look.bounce.set(0.12, 0.09, 0.07);
  }
  render(t) {
    const Bt = this.B;
    if (Bt.dirty) Bt.rebuild();
    if (Bt.texDirty) { this.tWall.needsUpdate = true; this.tTop.needsUpdate = true; Bt.texDirty = false; }
    const s = Bt.stick; this.mMarch.uniforms.uStick.value.set(s.on, s.angle, s.tip, s.r);
    super.render(t);
  }
}
