// Renders the sand tray: the bed (height field) and the sculptures (distance functions) are
// ray-marched together, lit by a key light with soft shadows, sky and bounce, with grains
// down to 0.3 mm, then filmed through a macro lens (tilt-shift depth of field, bloom, grain).
import * as THREE from 'three';
import { SHAPES, KIND, HEIGHT, RADIUS } from './shapes.js';
import { sandTable, sandSpec } from './sands.js';

const MAXO = 16;
const FS_VERT = /* glsl */ `out vec2 vUv; void main(){ vUv = position.xy*0.5+0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }`;

const MARCH = /* glsl */ `
precision highp float;
uniform sampler2D tH; uniform sampler2D tC; uniform sampler2D tG; uniform sampler2D tM; uniform sampler2D tS;
uniform vec2 uSize; uniform vec2 uTex; uniform vec2 uTexN;
uniform mat4 uInvVP; uniform mat4 uVP; uniform vec3 uCam; uniform float uPix;
uniform vec3 uSunDir, uSunCol, uSky, uBounce, uRimDir, uRimCol, uBg, uHazeCol;
uniform float uHaze, uTime, uRipAmp, uRipLen, uRipPhase, uRipDir, uShadowK, uEmber, uSwAmp, uSwLen, uSwDir, uSwPhase;
uniform int uObjN;
uniform mat4 uObjInv[${MAXO}];
uniform vec4 uObjA[${MAXO}];   // kind, scale, rise, erode
uniform vec4 uObjB[${MAXO}];   // seed, sink height, param, glow
uniform vec4 uObjS[${MAXO}];   // bounding sphere (world)
uniform vec4 uObjP0[${MAXO}], uObjP1[${MAXO}], uObjP2[${MAXO}];   // pose
uniform vec4 uObjC[${MAXO}];   // sand a, sand b, mix (negative: layers of this period), wet
in vec2 vUv; out vec4 outC;
${SHAPES}

const float FRAME = 2.4;
float rip(vec2 xz){
  if (uRipAmp <= 0.0) return 0.0;
  vec2 d = vec2(cos(uRipDir), sin(uRipDir)), e = vec2(-d.y, d.x);
  float a = dot(xz, d), b = dot(xz, e);
  // crests wander, fork and fade the way wind ripples do
  float w = a + 2.0*sin(b*0.29 + a*0.03) + 1.0*sin(b*0.71 + a*0.19) + 0.45*sin(b*1.9 - a*0.37);
  float amp = uRipAmp * (0.6 + 0.4*sin(a*0.11 + b*0.17) * sin(a*0.07 - b*0.23));
  float u = fract(w / uRipLen + uRipPhase);
  float saw = u < 0.7 ? u/0.7 : (1.0 - u)/0.3;
  return amp * (saw*saw*(3.0-2.0*saw) - 0.5);
}
vec3 hash33(vec3 p){ p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.xxy + p.yxx) * p.zyx); }
vec4 sandAt(vec2 xz){ return texelFetch(tC, ivec2(clamp(xz / uSize, 0.0, 0.99999) * uTexN), 0); }
// pebbles and shell bits lying half-buried in the bed: added height, and what is there
float stones(vec2 xz, vec2 dens, out vec4 sid){
  sid = vec4(0);
  if (dens.x + dens.y < 0.004) return 0.0;
  vec2 g = xz / 0.55; vec2 i = floor(g), f = fract(g);
  float h = 0.0;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    vec2 o = vec2(x, y); vec3 r3 = hash33(vec3(i + o, 71.0));
    float kind = r3.z < dens.x * 0.8 ? 1.0 : (r3.z > 1.0 - dens.y * 0.5 ? 2.0 : 0.0);
    if (kind == 0.0) continue;
    vec2 c = (f - o - 0.2 - 0.6 * r3.xy) * 0.55;
    vec3 r4 = hash33(vec3(i + o, 13.0));
    float ang = r4.x * 6.283; vec2 cs = vec2(cos(ang), sin(ang));
    vec2 q = vec2(dot(c, cs), dot(c, vec2(-cs.y, cs.x)));
    float R = kind == 1.0 ? 0.06 + 0.2 * r4.y * r4.y : 0.1 + 0.12 * r4.y;
    vec2 qq = q / vec2(R, R * (kind == 1.0 ? 0.55 + 0.4 * r4.z : 0.85));
    float d2 = dot(qq, qq);
    if (d2 >= 1.0) continue;
    float hh;
    if (kind == 1.0) hh = R * (0.5 + 0.25 * r4.z) * sqrt(1.0 - d2) - R * 0.12;
    else {
      if (qq.x < -0.55 + 0.25 * qq.y * qq.y) continue;
      float a = atan(qq.y, qq.x + 0.6);
      hh = R * 0.32 * (1.0 - d2) * (0.75 + 0.25 * cos(a * 16.0)) + R * 0.04 * sqrt(1.0 - d2);
    }
    if (hh > h) { h = hh; sid = vec4(kind, r4.yz, r3.x); }
  }
  return h;
}
// the sand sea: long swells rolling across wherever the bed is marked as sea
float swell(vec2 xz){
  if (uSwAmp <= 0.0) return 0.0;
  vec2 d = vec2(cos(uSwDir), sin(uSwDir)); float a = dot(xz, d) / uSwLen * 6.2832 - uSwPhase; float b = dot(xz, vec2(-d.y, d.x));
  return uSwAmp * (0.6 * sin(a + 0.35 * sin(b * 0.21)) + 0.25 * sin(a * 1.9 + b * 0.37 - uSwPhase * 0.7) + 0.15 * sin(a * 0.6 - b * 0.5 + 1.3));
}
float bed(vec2 xz, out float packed){
  vec2 uv = xz / uSize;
  packed = sandAt(xz).a;
  vec4 m = texture(tM, uv);
  vec4 sid;
  return texture(tH, uv).r + rip(xz) * (1.0 - packed) * (1.0 - 0.7 * m.r) + stones(xz, m.gb, sid) + swell(xz) * m.a;
}
// height of the whole ground: the bed inside the tray, the frame and the table outside
float ground(vec2 xz, out float m){
  if (xz.x >= 0.0 && xz.y >= 0.0 && xz.x <= uSize.x && xz.y <= uSize.y) { float pk; float h = bed(xz, pk); m = pk > 0.5 ? 5.0 : 0.0; return h; }
  vec2 o = max(max(-xz, xz - uSize), 0.0);
  float e = max(o.x, o.y);
  if (e < FRAME) { m = 6.0; return 1.6 - 0.25*smoothstep(FRAME-0.25, FRAME, e) - 0.25*smoothstep(0.25, 0.0, e); }
  m = 7.0; return -7.0;
}
float groundH(vec2 xz){ float m; return ground(xz, m); }

float objsF(vec3 p, out float mat, out int which, bool shadow){
  float d = 1e5; mat = 0.0; which = -1;
  for (int i = 0; i < ${MAXO}; i++) {
    if (i >= uObjN) break;
    if (shadow && uObjA[i].x == 11.0) continue; // birds high over the tray cast only smudges
    vec4 S = uObjS[i];
    float bs = length(p - S.xyz) - S.w;
    if (bs > 1.0) { if (bs < d) { d = bs; which = -1; } continue; }
    vec4 A = uObjA[i], B = uObjB[i];
    vec3 q = (uObjInv[i] * vec4(p, 1.0)).xyz / A.y;
    q.z = -q.z;
    q.y += (1.0 - A.z) * B.y;
    float m;
    float s = sculpt(int(A.x), q, B, uObjP0[i], uObjP1[i], uObjP2[i], m);
    if (s < 0.6) s += (vn3(q * 5.0 + B.x) - 0.5) * 0.07 + (vn3(q * 13.0) - 0.5) * 0.025;
    s *= A.y;
    if (A.w > 0.0) {
      float n = vn3(q * 0.9 + B.x) * 0.65 + vn3(q * 2.7 + B.x) * 0.35;
      s += A.w * (0.25 + 1.7 * n) * A.y;
      s = max(s, (q.y - (1.0 - A.w) * B.y * 1.05 - 1.6 * n * A.w) * A.y);
    }
    if (s < d) { d = s; mat = m; which = i; }
  }
  return d;
}
float objs(vec3 p, out float mat, out int which){ return objsF(p, mat, which, false); }
float scene(vec3 p, out float mat, out int which){
  float gm; float gh = ground(p.xz, gm);
  float dg = (p.y - gh) * 0.42;
  // never step over the tray's wall while below its top
  vec2 eb2 = min(p.xz, uSize - p.xz); float eb = min(eb2.x, eb2.y);
  if (eb > 0.0 && p.y < 1.8) dg = min(dg, max(eb, 0.01));
  float om; int w;
  float doo = objs(p, om, w);
  if (doo < dg) { mat = om; which = w; return doo; }
  mat = gm; which = -1; return dg;
}
float sceneD(vec3 p){ float m; int w; return scene(p, m, w); }
// the same, for shadow rays: birds are left out
float sceneS(vec3 p){
  float gm; float gh = ground(p.xz, gm); float dg = (p.y - gh) * 0.42;
  vec2 eb2 = min(p.xz, uSize - p.xz); float eb = min(eb2.x, eb2.y);
  if (eb > 0.0 && p.y < 1.8) dg = min(dg, max(eb, 0.01));
  float m; int w; return min(dg, objsF(p, m, w, true));
}

vec3 groundNormal(vec2 xz, float e){
  float hx = groundH(xz + vec2(e, 0)) - groundH(xz - vec2(e, 0));
  float hz = groundH(xz + vec2(0, e)) - groundH(xz - vec2(0, e));
  return normalize(vec3(-hx, 2.0*e, -hz));
}
vec3 objNormal(vec3 p){
  const vec2 k = vec2(1, -1); float e = 0.004; float m; int w;
  return normalize(k.xyy*objs(p + k.xyy*e, m, w) + k.yyx*objs(p + k.yyx*e, m, w) + k.yxy*objs(p + k.yxy*e, m, w) + k.xxx*objs(p + k.xxx*e, m, w));
}
float softShadow(vec3 ro, vec3 rd){
  float res = 1.0, t = 0.03;
  for (int i = 0; i < 72; i++) {
    float h = sceneS(ro + rd*t);
    res = min(res, uShadowK * h / t);
    t += clamp(h, 0.02, 1.2);
    if (res < 0.003 || t > 60.0) break;
  }
  return clamp(res, 0.0, 1.0);
}
float ambOcc(vec3 p, vec3 n){
  float o = 0.0, w = 1.0;
  for (int i = 1; i <= 5; i++) { float h = 0.12 * float(i*i) * 0.5; o += w * (h - sceneD(p + n*h)); w *= 0.62; }
  return clamp(1.0 - 1.1*o, 0.0, 1.0);
}
// grains: a cellular pattern in world space; the seed map re-rolls grains where sand moved
void grains(vec3 p, float cell, float seed, out vec3 cc, out float f1, out float f2, out vec3 cid){
  vec3 g = p / cell; vec3 i = floor(g), f = fract(g);
  f1 = 9.0; f2 = 9.0;
  for (int z = -1; z <= 1; z++) for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    vec3 o = vec3(x, y, z); vec3 h = hash33(i + o + seed*37.0);
    vec3 r = o + h - f; float d = dot(r, r);
    if (d < f1) { f2 = f1; f1 = d; cc = r; cid = h; } else if (d < f2) f2 = d;
  }
  f1 = sqrt(f1); f2 = sqrt(f2);
}
vec3 toLin(vec3 c){ return pow(c, vec3(2.2)); }
vec3 grainCol(int s, float r){ for (int k = 1; k <= 6; k++) { vec4 g = texelFetch(tS, ivec2(k, s), 0); if (r < g.w) return g.rgb; } return texelFetch(tS, ivec2(1, s), 0).rgb; }
vec3 meanCol(int s){ return texelFetch(tS, ivec2(0, s), 0).rgb; }
float sandSize(int s){ return texelFetch(tS, ivec2(0, s), 0).w * 0.1; }
float sparkleOf(int s){ return texelFetch(tS, ivec2(7, s), 0).x; }
int sidx(float v){ return int(v * 255.0 + 0.5); }
// which sand a spot belongs to: a, b and the share of b; layered sculptures pick by height
int pickSand(vec4 spec, float r, float y){
  int a = int(spec.x + 0.5), b = int(spec.y + 0.5);
  if (spec.z < 0.0) { float band = floor(y / -spec.z); return mod(band, 2.0) < 0.5 ? a : b; }
  return r < spec.z ? b : a;
}

void main(){
  vec4 a = uInvVP * vec4(vUv*2.0-1.0, -1.0, 1.0); a /= a.w;
  vec4 b = uInvVP * vec4(vUv*2.0-1.0, 1.0, 1.0); b /= b.w;
  vec3 ro = uCam, rd = normalize(b.xyz - a.xyz);
  float top = 30.0;
  float t = 0.0;
  if (ro.y > top) { if (rd.y >= 0.0) { outC = vec4(uBg, 1e4); gl_FragDepth = 1.0; return; } t = (ro.y - top) / -rd.y; }
  float mat = 0.0; int which = -1; bool hit = false; float tp = t;
  for (int i = 0; i < 420; i++) {
    vec3 p = ro + rd*t;
    float d = scene(p, mat, which);
    if (d < 0.0006 * t + 0.0008) { hit = true; break; }
    if (d < 0.0) { hit = true; break; }
    tp = t;
    t += max(d, 0.0015 + 0.0005*t);
    if (t > 400.0 || p.y < -8.0) break;
  }
  if (!hit) { outC = vec4(uBg * (0.6 + 0.4*vUv.y), 1e4); gl_FragDepth = 1.0; return; }
  // refine (height field steps can overshoot)
  if (which < 0) { float lo = tp, hi = t; for (int k = 0; k < 10; k++) { float mid = 0.5*(lo+hi); vec3 q = ro + rd*mid; if (q.y < groundH(q.xz)) hi = mid; else lo = mid; } t = hi; }
  vec3 p = ro + rd*t;
  float foot = t * uPix;
  vec3 n = which < 0 ? groundNormal(p.xz, max(uTex.x*1.2, foot*0.7)) : objNormal(p);

  // ---- material
  vec3 alb; float packed = 0.0; float seed = 0.0; float glow = 0.0; float wetv = 0.0;
  vec4 spec = vec4(0); vec4 stone = vec4(0); vec3 q = p; bool onObj = which >= 0;
  if (!onObj) {
    if (mat == 6.0) { alb = toLin(vec3(0.34, 0.22, 0.13)) * (0.85 + 0.3*vn3(vec3(p.x*0.8, p.y, p.z*12.0))); }
    else if (mat == 7.0) { alb = toLin(vec3(0.16, 0.11, 0.08)) * (0.8 + 0.4*vn3(vec3(p.x*0.5, 0, p.z*8.0))); }
    else {
      vec4 c = sandAt(p.xz); spec = vec4(float(sidx(c.r)), float(sidx(c.g)), c.b, 0.0); packed = c.a;
      vec4 m = texture(tM, p.xz / uSize); wetv = m.r;
      stones(p.xz, m.gb, stone);
      if (p.y - texture(tH, p.xz / uSize).r < 0.004) stone.x = 0.0;
      seed = texture(tG, p.xz / uSize).r * 255.0;
      alb = meanCol(int(spec.x)) * (1.0 - spec.z) + meanCol(int(spec.y)) * spec.z;
    }
  } else {
    spec = uObjC[which]; wetv = spec.w; packed = 1.0; seed = uObjB[which].x;
    glow = uObjB[which].w;
    q = (uObjInv[which] * vec4(p, 1.0)).xyz / uObjA[which].y; q.z = -q.z;
    alb = spec.z < 0.0 ? meanCol(pickSand(spec, 0.0, q.y)) : meanCol(int(spec.x)) * (1.0 - spec.z) + meanCol(int(spec.y)) * spec.z;
    if (mat == 4.0) { alb = toLin(vec3(0.36, 0.24, 0.14)) * (0.8 + 0.35*vn3(vec3(q.x*6.0, q.y*0.4, q.z*6.0))); packed = 0.0; }
  }
  if (mat == 5.0) packed = 1.0;
  bool sand = !(mat == 6.0 || mat == 7.0 || mat == 4.0);
  vec3 L = normalize(uSunDir);
  float detail = smoothstep(0.018, 0.007, foot);
  float speck = smoothstep(0.004, 0.02, foot) * smoothstep(0.25, 0.05, foot);
  vec3 cc; float f1 = 1.0, f2 = 1.0; vec3 cid = vec3(0.5); float spark = 0.5; float dust = 0.0;

  if (sand && stone.x > 0.5) {
    // a pebble or a shell bit
    if (stone.x < 1.5) {
      float k = stone.y;
      vec3 sc = k < 0.3 ? vec3(0.42, 0.4, 0.38) : k < 0.5 ? vec3(0.55, 0.45, 0.36) : k < 0.65 ? vec3(0.16, 0.15, 0.15) : k < 0.8 ? vec3(0.82, 0.8, 0.76) : k < 0.9 ? vec3(0.6, 0.32, 0.24) : vec3(0.7, 0.62, 0.48);
      sc *= 0.8 + 0.4 * vn3(p * 9.0 + stone.w * 40.0);
      sc *= 0.9 + 0.2 * smoothstep(0.4, 0.6, vn3(p * 30.0 + stone.z * 10.0));
      alb = toLin(sc);
    } else {
      vec3 sc = stone.y < 0.5 ? vec3(0.94, 0.9, 0.84) : stone.y < 0.8 ? vec3(0.95, 0.78, 0.72) : vec3(0.9, 0.82, 0.62);
      sc *= 0.85 + 0.15 * sin(length(p.xz) * 140.0 + stone.w * 30.0);
      alb = toLin(sc);
    }
    packed = 1.0; sand = false;
  } else if (sand) {
    int sa = int(spec.x + 0.5);
    float cell = max(0.018, sandSize(sa));
    grains(p, cell, seed, cc, f1, f2, cid);
    // the colour of this grain: look up the sand at the grain's centre, then roll its kind
    vec3 gc = p + cc * cell;
    vec4 sp2 = spec;
    if (!onObj) { vec4 c2 = sandAt(gc.xz); sp2 = vec4(float(sidx(c2.r)), float(sidx(c2.g)), c2.b, 0.0); }
    int gs = pickSand(sp2, cid.y, onObj ? q.y + (vn3(q * 0.6 + seed) - 0.5) * 0.8 : 0.0);
    vec3 gcol = grainCol(gs, cid.x);
    spark = sparkleOf(gs);
    float edge = smoothstep(0.0, 0.18, f2 - f1);
    vec3 gn = -cc / max(length(cc), 1e-3);
    vec3 tn = gn - n * dot(gn, n);
    // loose sand dusting the tops of sculptures; water filling the gaps of wet sand
    if (onObj) dust = smoothstep(0.55, 0.9, n.y) * smoothstep(0.35, 0.65, vn3(q * 1.3 + seed));
    float relief = (packed > 0.5 && dust < 0.5 ? 0.6 : 0.95) * (1.0 - 0.55 * wetv);
    n = normalize(n + tn * detail * relief * (1.0 - edge*0.4));
    // beyond grain size: speckle drawn from the same grain mix, so mixed sand stays salt-and-pepper
    vec3 sp3 = p / max(foot * 1.4, 0.02);
    vec3 hs = hash33(floor(sp3) + 3.1);
    vec4 sp4 = spec;
    if (!onObj) { vec4 c3 = sandAt((floor(sp3.xz) + 0.5) * max(foot * 1.4, 0.02)); sp4 = vec4(float(sidx(c3.r)), float(sidx(c3.g)), c3.b, 0.0); }
    vec3 scol = grainCol(pickSand(sp4, hs.y, onObj ? q.y : 0.0), hs.x);
    vec3 base = alb;
    alb = mix(base, scol, speck * 0.75);
    // packed, sculpted sand: fines fill the gaps and the grains read calmer than loose sand
    alb = mix(alb, mix(gcol, base, onObj && dust < 0.5 ? 0.4 : 0.0), detail);
    alb *= mix(1.0, 0.5 + 0.5*edge, detail * 0.75);
    if (packed > 0.5 && dust < 0.5) alb *= 0.88;
    if (dust > 0.0) alb *= 1.0 + 0.1 * dust;
    // heavy dark grains settle in the troughs of wind ripples
    if (!onObj && uRipAmp > 0.0 && packed < 0.5) {
      float rr = rip(p.xz) / max(uRipAmp, 1e-3);
      float trough = smoothstep(-0.2, -0.45, rr) * smoothstep(0.3, 0.7, vn3(vec3(p.xz * 0.35, 1.0)));
      alb = mix(alb, alb * vec3(0.55, 0.52, 0.5), trough * 0.6 * (detail > 0.5 ? step(0.55, cid.z) : 1.0));
    }
    // micro relief: pits and crumbs at 1-3 mm, lumps at 5 mm on packed sand
    for (int o = 0; o < 2; o++) {
      float sc = o == 0 ? 0.11 : 0.42;
      float amp = (o == 0 ? 0.5 : (packed > 0.5 ? 0.3 : 0.07)) * smoothstep(sc * 0.5, sc * 0.12, foot) * (1.0 - 0.5 * wetv);
      if (amp <= 0.0) continue;
      vec3 bp = vec3(0.8*p.x + 0.6*p.z, p.y, -0.6*p.x + 0.8*p.z) / sc + seed * 0.1; float e = 0.35;
      float b0 = vn3(bp);
      vec3 gr = vec3(vn3(bp + vec3(e,0,0)) - b0, vn3(bp + vec3(0,e,0)) - b0, vn3(bp + vec3(0,0,e)) - b0) / e;
      n = normalize(n - amp * (gr - n * dot(gr, n)));
      alb *= 1.0 - 0.12 * amp * (0.5 - b0);
    }
    if (onObj) {
      // carved stone blocks, planks
      if (mat == 1.0) {
        float row = floor(q.y / 0.85); float off = mod(row, 2.0) * 0.9;
        float bx = abs(fract((q.x + off) / 1.8) - 0.5) * 1.8, by = abs(fract(q.y / 0.85) - 0.5) * 0.85;
        float line = min(smoothstep(0.0, 0.07, 0.9 - bx), smoothstep(0.0, 0.06, 0.425 - by));
        alb *= mix(0.78, 1.0, line) * (0.95 + 0.1*h13(vec3(floor((q.x+off)/1.8), row, 3.0)));
      } else if (mat == 2.0) {
        float by = abs(fract(q.y / 0.62) - 0.5) * 0.62;
        alb *= mix(0.84, 1.0, smoothstep(0.0, 0.04, 0.31 - by)) * (0.97 + 0.06*h13(vec3(floor(q.y/0.62), 1.0, 2.0)));
      }
      // the lift lines of packed forms and the strokes of the scraper that cut them
      alb *= 0.96 + 0.05 * sin(q.y * 7.4 + vn3(q * 0.7) * 3.0);
      float ang = vn3(floor(q * 0.5) + seed) * 3.14;
      vec3 sd = normalize(vec3(cos(ang), 0.6 * sin(ang * 1.7), sin(ang)));
      float stroke = sin(dot(q, sd) * 34.0 + vn3(q * 2.0) * 4.0);
      float sm = smoothstep(0.45, 0.7, vn3(q * 0.45 + seed + 4.0)) * (1.0 - dust) * smoothstep(0.08, 0.02, foot);
      n = normalize(n + 0.06 * sm * stroke * normalize(sd - n * dot(sd, n)));
      // drying cracks where the packed sand has dried out
      if (wetv < 0.6 && dust < 0.5) {
        vec3 cc2; float c1, c2; vec3 cid2;
        grains(q * 0.5, 1.0, seed + 9.0, cc2, c1, c2, cid2);
        float crack = smoothstep(0.06, 0.0, c2 - c1) * smoothstep(0.55, 0.75, vn3(q * 0.3 + seed + 2.0)) * (1.0 - wetv / 0.6);
        alb *= 1.0 - 0.55 * crack * smoothstep(0.1, 0.03, foot);
      }
    }
  }
  // wet sand: darker and richer, with a sheen; very wet sand holds a film of water
  if (wetv > 0.0 && (sand || stone.x > 0.5)) { alb = pow(max(alb, 1e-4), vec3(1.0 + 0.45 * wetv)) * (1.0 - 0.3 * wetv); }

  // ---- light
  float sh = softShadow(p + n*0.02, L);
  float ao = ambOcc(p, n);
  float ndl = max(dot(n, L), 0.0);
  float diff = pow(ndl, 0.92) * (0.82 + 0.18*max(dot(-rd, L), 0.0));
  vec3 col = alb * uSunCol * diff * sh;
  col += alb * uSky * (0.55 + 0.45*n.y) * ao;
  col += alb * uBounce * (0.5 - 0.5*n.y) * ao;
  col += alb * uRimCol * pow(max(dot(n, normalize(uRimDir)), 0.0), 1.5) * ao;
  if (sand && detail > 0.0) {
    vec3 fn = normalize(n + (cid - 0.5) * 1.6);
    float sp = pow(max(dot(reflect(-L, fn), -rd), 0.0), 220.0);
    col += uSunCol * sp * step(1.0 - 0.15 * spark, cid.z) * 3.5 * sh * detail * (1.0 - 0.6 * wetv);
  }
  if (packed > 0.5 && sand) { vec3 hv = normalize(L - rd); col += uSunCol * 0.035 * pow(max(dot(n, hv), 0.0), 30.0) * sh; }
  {
    vec3 hv = normalize(L - rd); float fr = 0.04 + 0.96 * pow(1.0 - max(dot(n, -rd), 0.0), 5.0);
    float gloss = stone.x > 1.5 ? 0.5 : stone.x > 0.5 ? 0.25 : 0.0;
    float w = max(wetv, gloss);
    if (w > 0.0) {
      float pw = mix(40.0, 600.0, w * w);
      col += uSunCol * pow(max(dot(n, hv), 0.0), pw) * (pw * 0.012) * w * sh * (0.3 + fr);
      col += uSky * fr * w * 0.5 * ao;
    }
    if (wetv > 0.85 && !onObj) {
      // standing water: the surface turns to a mirror of the light
      float film = smoothstep(0.85, 0.98, wetv);
      vec3 nf = normalize(vec3(0, 1, 0) + 0.02 * (vec3(vn3(vec3(p.xz * 3.0, uTime)), 0, vn3(vec3(p.zx * 3.0, uTime))) - 0.5));
      vec3 hf = normalize(L - rd); float frf = 0.02 + 0.98 * pow(1.0 - max(dot(nf, -rd), 0.0), 5.0);
      col = mix(col, col * 0.6 + uSky * 1.4 * frf + uSunCol * pow(max(dot(nf, hf), 0.0), 900.0) * 6.0 * sh, film * 0.7);
    }
  }
  if (glow > 0.0 && which >= 0) {
    col += vec3(3.2, 1.1, 0.25) * glow * smoothstep(3.2, 0.0, q.y) * (0.7 + 0.3*vn3(q*6.0 + uTime*3.0));
  }
  if (uEmber > 0.0) col += alb * vec3(1.0, 0.36, 0.08) * uEmber * (0.6 + 0.4*n.y) * (0.75 + 0.25*sin(uTime*13.0 + p.x*0.5) * sin(uTime*7.0 + p.z*0.3));
  col = mix(col, uHazeCol, 1.0 - exp(-t * uHaze));
  outC = vec4(col, t);
  vec4 cl = uVP * vec4(p, 1.0);
  gl_FragDepth = clamp((cl.z / cl.w) * 0.5 + 0.5, 0.0, 1.0);
}
`;

const DOF = /* glsl */ `
precision highp float;
uniform sampler2D tScene; uniform vec2 uPx; uniform float uFocus, uAperture, uMaxR;
in vec2 vUv; out vec4 outC;
float coc(float z){ return clamp(abs(1.0/max(z,1.0) - 1.0/uFocus) * uAperture, 0.0, uMaxR); }
void main(){
  vec4 c0 = texture(tScene, vUv);
  float r0 = coc(c0.a);
  vec3 acc = c0.rgb; float wsum = 1.0;
  const int N = 64; const float GA = 2.39996;
  for (int i = 1; i < N; i++) {
    float rr = sqrt(float(i) / float(N)) * uMaxR;
    vec2 o = vec2(cos(float(i)*GA), sin(float(i)*GA)) * rr;
    vec4 s = texture(tScene, vUv + o * uPx);
    float rs = coc(s.a);
    float w = smoothstep(rr - 1.0, rr + 0.5, min(rs, s.a < c0.a + 2.0 ? rs : r0) );
    w = max(w, smoothstep(rr - 1.0, rr + 0.5, rs) * step(s.a, c0.a));
    acc += s.rgb * w; wsum += w;
  }
  outC = vec4(acc / wsum, c0.a);
}
`;
const BRIGHT = /* glsl */ `precision highp float; uniform sampler2D tIn; in vec2 vUv; out vec4 outC;
void main(){ vec3 c = texture(tIn, vUv).rgb; float l = dot(c, vec3(0.3,0.5,0.2)); outC = vec4(c * smoothstep(1.0, 2.2, l), 1.0); }`;
const BLUR = /* glsl */ `precision highp float; uniform sampler2D tIn; uniform vec2 uDir; in vec2 vUv; out vec4 outC;
void main(){ vec3 s = vec3(0); float w = 0.0; for (int i = -6; i <= 6; i++) { float k = exp(-float(i*i)/18.0); s += texture(tIn, vUv + uDir*float(i)).rgb * k; w += k; } outC = vec4(s/w, 1.0); }`;
const FINAL = /* glsl */ `precision highp float; uniform sampler2D tIn; uniform sampler2D tBloom; uniform float uExposure, uBloom, uVig, uNoise, uFade, uTime, uFlash; uniform vec3 uGrade;
in vec2 vUv; out vec4 outC;
float hh(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233)) + uTime*13.1) * 43758.5453); }
vec3 aces(vec3 x){ return clamp((x*(2.51*x+0.03))/(x*(2.43*x+0.59)+0.14), 0.0, 1.0); }
void main(){
  vec3 c = texture(tIn, vUv).rgb + texture(tBloom, vUv).rgb * uBloom;
  c *= uExposure * uFlash * uGrade;
  vec2 d = vUv - 0.5; d.x *= 1.6;
  c *= 1.0 - uVig * smoothstep(0.25, 0.95, length(d));
  c = aces(c);
  c = pow(c, vec3(1.0/2.2));
  c += (hh(vUv*1000.0) - 0.5) * uNoise;
  c *= 1.0 - uFade;
  outC = vec4(c, 1.0);
}`;

export class DuneRenderer {
  constructor(stage, terrain, { width = 1920, height = 1080, ss = 1.5, preserve = false } = {}) {
    this.T = terrain; this.W = width; this.H = height;
    const r = (this.renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: preserve }));
    r.setPixelRatio(1); r.setSize(width, height); stage.appendChild(r.domElement);
    r.getContext().getExtension('OES_texture_float_linear');
    r.getContext().getExtension('EXT_color_buffer_float');
    const T = terrain;
    this.tH = new THREE.DataTexture(T.H, T.nx, T.nz, THREE.RedFormat, THREE.FloatType);
    this.tC = new THREE.DataTexture(T.C, T.nx, T.nz, THREE.RGBAFormat, THREE.UnsignedByteType);
    this.tG = new THREE.DataTexture(T.G, T.nx, T.nz, THREE.RedFormat, THREE.UnsignedByteType);
    this.tM = new THREE.DataTexture(T.M, T.nx, T.nz, THREE.RGBAFormat, THREE.UnsignedByteType);
    const st = sandTable();
    this.tS = new THREE.DataTexture(st.data, st.width, st.height, THREE.RGBAFormat, THREE.FloatType);
    for (const t of [this.tH, this.tM]) { t.magFilter = t.minFilter = THREE.LinearFilter; t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; t.needsUpdate = true; }
    for (const t of [this.tG, this.tC, this.tS]) { t.magFilter = t.minFilter = THREE.NearestFilter; t.needsUpdate = true; }
    const SW = Math.round(width * ss), SH = Math.round(height * ss);
    const rt = (w, h, depth = false) => new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, format: THREE.RGBAFormat, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: depth });
    this.rtScene = rt(SW, SH, true); this.rtDof = rt(SW, SH); this.rtA = rt(width >> 2, height >> 2); this.rtB = rt(width >> 2, height >> 2);
    this.camera = new THREE.PerspectiveCamera(28, width / height, 1, 1000);
    this.view = { pos: new THREE.Vector3(30, 26, 58), target: new THREE.Vector3(30, 2, 22), fov: 28, focus: 0, aperture: 1 };
    this.look = {
      sunDir: new THREE.Vector3(-0.75, 0.55, -0.45), sunCol: new THREE.Vector3(3.0, 2.6, 2.1), sky: new THREE.Vector3(0.3, 0.34, 0.42),
      bounce: new THREE.Vector3(0.2, 0.15, 0.1), rimDir: new THREE.Vector3(0.4, 0.3, 0.8), rimCol: new THREE.Vector3(0.0, 0.0, 0.0), focus: 0,
      bg: new THREE.Vector3(0.012, 0.01, 0.009), hazeCol: new THREE.Vector3(0.1, 0.09, 0.08), grade: new THREE.Vector3(1, 1, 1),
      haze: 0.0015, shadowK: 9, ember: 0, exposure: 1.0, bloom: 0.25, vig: 0.42, noise: 0.025, fade: 0, flash: 1,
      ripAmp: 0.0, ripLen: 1.3, ripPhase: 0, ripDir: 0.3, aperture: 60, maxR: 14,
      swellAmp: 0, swellLen: 12, swellDir: 0, swellPhase: 0,
    };
    this.objects = [];
    const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
    this.quad = quad; this.qscene = new THREE.Scene(); this.qscene.add(quad); this.qcam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const sm = (frag, uniforms) => new THREE.ShaderMaterial({ vertexShader: FS_VERT, fragmentShader: frag, uniforms, glslVersion: THREE.GLSL3, depthTest: false, depthWrite: false });
    this.mMarch = new THREE.ShaderMaterial({
      vertexShader: FS_VERT, fragmentShader: MARCH, glslVersion: THREE.GLSL3, depthTest: true, depthWrite: true,
      uniforms: {
        tH: { value: this.tH }, tC: { value: this.tC }, tG: { value: this.tG }, tM: { value: this.tM }, tS: { value: this.tS }, uSize: { value: new THREE.Vector2(T.w, T.d) }, uTex: { value: new THREE.Vector2(T.dx, T.dx) }, uTexN: { value: new THREE.Vector2(T.nx, T.nz) },
        uInvVP: { value: new THREE.Matrix4() }, uVP: { value: new THREE.Matrix4() }, uCam: { value: new THREE.Vector3() }, uPix: { value: 0.001 },
        uSunDir: { value: new THREE.Vector3() }, uSunCol: { value: new THREE.Vector3() }, uSky: { value: new THREE.Vector3() }, uBounce: { value: new THREE.Vector3() },
        uRimDir: { value: new THREE.Vector3() }, uRimCol: { value: new THREE.Vector3() }, uBg: { value: new THREE.Vector3() }, uHazeCol: { value: new THREE.Vector3() },
        uHaze: { value: 0 }, uTime: { value: 0 }, uRipAmp: { value: 0 }, uRipLen: { value: 1 }, uRipPhase: { value: 0 }, uRipDir: { value: 0 }, uShadowK: { value: 9 }, uEmber: { value: 0 }, uSwAmp: { value: 0 }, uSwLen: { value: 12 }, uSwDir: { value: 0 }, uSwPhase: { value: 0 },
        uObjN: { value: 0 }, uObjInv: { value: Array.from({ length: MAXO }, () => new THREE.Matrix4()) },
        uObjA: { value: Array.from({ length: MAXO }, () => new THREE.Vector4()) }, uObjB: { value: Array.from({ length: MAXO }, () => new THREE.Vector4()) }, uObjS: { value: Array.from({ length: MAXO }, () => new THREE.Vector4()) }, uObjC: { value: Array.from({ length: MAXO }, () => new THREE.Vector4()) }, uObjP0: { value: Array.from({ length: MAXO }, () => new THREE.Vector4()) }, uObjP1: { value: Array.from({ length: MAXO }, () => new THREE.Vector4()) }, uObjP2: { value: Array.from({ length: MAXO }, () => new THREE.Vector4()) },
      },
    });
    this.mDof = sm(DOF, { tScene: { value: this.rtScene.texture }, uPx: { value: new THREE.Vector2(1 / SW, 1 / SH) }, uFocus: { value: 50 }, uAperture: { value: 60 }, uMaxR: { value: 14 } });
    this.mBright = sm(BRIGHT, { tIn: { value: null } });
    this.mBlur = sm(BLUR, { tIn: { value: null }, uDir: { value: new THREE.Vector2() } });
    this.mFinal = sm(FINAL, { tIn: { value: this.rtDof.texture }, tBloom: { value: this.rtA.texture }, uExposure: { value: 1 }, uBloom: { value: 0.25 }, uVig: { value: 0.4 }, uNoise: { value: 0.02 }, uFade: { value: 0 }, uTime: { value: 0 }, uFlash: { value: 1 }, uGrade: { value: new THREE.Vector3(1, 1, 1) } });
    this.extra = new THREE.Scene(); // particles and anything else drawn with the scene's depth
  }
  /** add a sculpture: { kind, pos:[x,y,z], rot (y, radians), scale, rise, erode, param, glow, seed, tilt:[x,z],
   *  sand: a sand name or { a, b, mix } or { a, b, layers: cm } (bands of a and b), wet: 0..1 } */
  addObject(o) { const ob = { rise: 1, erode: 0, scale: 1, rot: 0, param: 0, glow: 0, seed: Math.random() * 10, tilt: [0, 0], sand: 'beach', wet: 0.25, pose: new Array(12).fill(0), ...o }; this.objects.push(ob); return ob; }
  removeObject(ob) { this.objects = this.objects.filter((x) => x !== ob); }
  setView() {
    const v = this.view, c = this.camera;
    c.fov = v.fov; c.aspect = this.W / this.H; c.updateProjectionMatrix();
    c.position.copy(v.pos); c.lookAt(v.target); c.updateMatrixWorld();
  }
  render(t = 0) {
    const r = this.renderer, T = this.T, L = this.look, u = this.mMarch.uniforms;
    if (T.dirty) { this.tH.needsUpdate = true; this.tC.needsUpdate = true; this.tG.needsUpdate = true; this.tM.needsUpdate = true; T.dirty = false; }
    this.setView();
    const c = this.camera, vp = new THREE.Matrix4().multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse);
    u.uVP.value.copy(vp); u.uInvVP.value.copy(vp).invert(); u.uCam.value.copy(c.position);
    u.uPix.value = (2 * Math.tan((c.fov * Math.PI) / 360)) / this.rtScene.height;
    for (const k of ['sunCol', 'sky', 'bounce', 'rimCol', 'bg', 'hazeCol']) u['u' + k[0].toUpperCase() + k.slice(1)].value.copy(L[k]);
    u.uSunDir.value.copy(L.sunDir).normalize(); u.uRimDir.value.copy(L.rimDir);
    u.uHaze.value = L.haze; u.uTime.value = t; u.uRipAmp.value = L.ripAmp; u.uRipLen.value = L.ripLen; u.uRipPhase.value = L.ripPhase; u.uRipDir.value = L.ripDir; u.uShadowK.value = L.shadowK; u.uEmber.value = L.ember;
    u.uSwAmp.value = L.swellAmp; u.uSwLen.value = L.swellLen; u.uSwDir.value = L.swellDir; u.uSwPhase.value = L.swellPhase;
    const objs = this.objects.filter((o) => o.rise > 0.001 && o.erode < 0.999).slice(0, MAXO);
    u.uObjN.value = objs.length;
    objs.forEach((o, i) => {
      const m = new THREE.Matrix4().compose(new THREE.Vector3(...o.pos), new THREE.Quaternion().setFromEuler(new THREE.Euler(o.tilt[0], o.rot, o.tilt[1], 'YXZ')), new THREE.Vector3(1, 1, 1));
      u.uObjInv.value[i].copy(m).invert();
      u.uObjA.value[i].set(KIND[o.kind], o.scale, o.rise, o.erode);
      u.uObjB.value[i].set(o.seed, HEIGHT[o.kind] + 1.5, o.param, o.glow);
      const cen = new THREE.Vector3(0, (HEIGHT[o.kind] * o.scale) / 2, 0).applyMatrix4(m);
      u.uObjS.value[i].set(cen.x, cen.y, cen.z, (Math.hypot(RADIUS[o.kind], HEIGHT[o.kind] / 2) + 1) * o.scale);
      const sp = sandSpec(o.sand) || { a: 0, b: 0, mix: 0 };
      u.uObjC.value[i].set(sp.a, sp.b, o.sand && o.sand.layers ? -o.sand.layers : sp.mix, o.wet);
      const P = o.pose; u.uObjP0.value[i].set(P[0], P[1], P[2], P[3]); u.uObjP1.value[i].set(P[4], P[5], P[6], P[7]); u.uObjP2.value[i].set(P[8] || 0, P[9] || 0, P[10] || 0, P[11] || 0);
    });
    r.autoClear = false;
    r.setRenderTarget(this.rtScene); r.setClearColor(0x000000, 1); r.clear(true, true);
    this.quad.material = this.mMarch; r.render(this.qscene, this.qcam);
    this.onExtra?.(this.rtScene.height);
    r.render(this.extra, this.camera);
    const focus = L.focus ?? this.view.focus ?? 0;
    this.mDof.uniforms.uFocus.value = focus > 0 ? focus : this.view.pos.distanceTo(this.view.target);
    this.mDof.uniforms.uAperture.value = L.aperture * this.rtScene.height / 1080; this.mDof.uniforms.uMaxR.value = L.maxR * this.rtScene.height / 1080;
    this.pass(this.mDof, this.rtDof);
    this.mBright.uniforms.tIn.value = this.rtDof.texture; this.pass(this.mBright, this.rtA);
    for (let k = 0; k < 2; k++) {
      this.mBlur.uniforms.tIn.value = this.rtA.texture; this.mBlur.uniforms.uDir.value.set(1.5 / this.rtA.width, 0); this.pass(this.mBlur, this.rtB);
      this.mBlur.uniforms.tIn.value = this.rtB.texture; this.mBlur.uniforms.uDir.value.set(0, 1.5 / this.rtA.height); this.pass(this.mBlur, this.rtA);
    }
    const f = this.mFinal.uniforms;
    f.uExposure.value = L.exposure; f.uBloom.value = L.bloom; f.uVig.value = L.vig; f.uNoise.value = L.noise; f.uFade.value = L.fade; f.uTime.value = t; f.uFlash.value = L.flash; f.uGrade.value.copy(L.grade);
    this.pass(this.mFinal, null);
  }
  /** height of the sand sea's swell at x, z right now (to float a ship on it) */
  swellAt(x, z) {
    const L = this.look; if (L.swellAmp <= 0) return 0;
    const T = this.T, i = Math.min(T.nx - 1, Math.max(0, Math.round(x / T.dx))), j = Math.min(T.nz - 1, Math.max(0, Math.round(z / T.dx)));
    const mask = T.M[(j * T.nx + i) * 4 + 3] / 255;
    const dx = Math.cos(L.swellDir), dz = Math.sin(L.swellDir), a = ((x * dx + z * dz) / L.swellLen) * 6.2832 - L.swellPhase, b = -x * dz + z * dx;
    return mask * L.swellAmp * (0.6 * Math.sin(a + 0.35 * Math.sin(b * 0.21)) + 0.25 * Math.sin(a * 1.9 + b * 0.37 - L.swellPhase * 0.7) + 0.15 * Math.sin(a * 0.6 - b * 0.5 + 1.3));
  }
  pass(m, target) { this.quad.material = m; this.renderer.setRenderTarget(target); this.renderer.render(this.qscene, this.qcam); }
}
