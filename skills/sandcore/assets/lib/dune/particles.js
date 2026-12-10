// Falling and blowing grains, drawn as small lit points with the scene's depth.
import * as THREE from 'three';

const MAX = 120000;
export class Particles {
  constructor(R, T) {
    this.R = R; this.T = T; this.n = 0; this.emitters = [];
    this.pos = new Float32Array(MAX * 3); this.vel = new Float32Array(MAX * 3); this.life = new Float32Array(MAX); this.col = new Float32Array(MAX * 3); this.size = new Float32Array(MAX);
    const g = new THREE.BufferGeometry();
    this.aPos = new THREE.BufferAttribute(this.pos, 3); this.aCol = new THREE.BufferAttribute(this.col, 3); this.aSize = new THREE.BufferAttribute(this.size, 1);
    for (const a of [this.aPos, this.aCol, this.aSize]) a.setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('position', this.aPos); g.setAttribute('color', this.aCol); g.setAttribute('size', this.aSize);
    g.setDrawRange(0, 0);
    this.geo = g;
    const m = new THREE.ShaderMaterial({
      glslVersion: THREE.GLSL3, depthTest: true, depthWrite: true, transparent: false,
      uniforms: { uScale: { value: 1 }, uSun: { value: R.look.sunCol }, uSky: { value: R.look.sky } },
      vertexShader: /* glsl */ `in vec3 color; in float size; uniform float uScale; out vec3 vCol; out float vDist;
        void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv; vDist = -mv.z;
          gl_PointSize = max(1.0, size * 0.75 * uScale / vDist); vCol = color; }`,
      fragmentShader: /* glsl */ `precision highp float; in vec3 vCol; in float vDist; uniform vec3 uSun; uniform vec3 uSky; out vec4 outC;
        void main(){ vec2 d = gl_PointCoord - 0.5; float r = dot(d, d); if (r > 0.25) discard;
          float lit = 0.55 + 0.45 * (0.5 - d.x - d.y);
          outC = vec4(vCol * (uSun * 0.3 * lit + uSky * 0.45), vDist); }`,
    });
    this.mat = m;
    this.points = new THREE.Points(g, m); this.points.frustumCulled = false;
    R.extra.add(this.points);
  }
  clear() { this.n = 0; this.emitters = []; }
  /** emitter: { rate (per frame), frames, spawn() -> {p:[x,y,z], v:[x,y,z], c:[r,g,b] linear, s, life}, gravity, drag, wind:[x,y,z] } */
  emit(e) { this.emitters.push({ n: 0, frames: Infinity, gravity: 0.11, drag: 0.02, wind: [0, 0, 0], ...e }); }
  step() {
    const P = this.pos, V = this.vel, Lf = this.life, C = this.col, S = this.size;
    for (const e of this.emitters) {
      const k = typeof e.rate === 'function' ? e.rate(e.n) : e.rate;
      for (let q = 0; q < k && this.n < MAX; q++) {
        const s = e.spawn(e.n), i = this.n++;
        P.set(s.p, i * 3); V.set(s.v, i * 3); C.set(s.c, i * 3); S[i] = s.s ?? 0.06; Lf[i] = s.life ?? 200;
        this.meta = this.meta || []; this.meta[i] = e;
      }
      e.n++;
    }
    this.emitters = this.emitters.filter((e) => e.n < e.frames);
    let w = 0;
    for (let i = 0; i < this.n; i++) {
      const e = this.meta[i];
      const o = i * 3;
      V[o] = (V[o] + e.wind[0] * 0.02) * (1 - e.drag); V[o + 1] = (V[o + 1] - e.gravity + e.wind[1] * 0.02) * (1 - e.drag); V[o + 2] = (V[o + 2] + e.wind[2] * 0.02) * (1 - e.drag);
      if (e.swirl) e.swirl(P, V, o);
      P[o] += V[o]; P[o + 1] += V[o + 1]; P[o + 2] += V[o + 2];
      Lf[i]--;
      const g = this.T.hAt(P[o], P[o + 2]);
      const out = P[o] < -1.5 || P[o] > this.T.w + 1 || P[o + 2] < -1 || P[o + 2] > this.T.d + 1;
      const dead = Lf[i] <= 0 || P[o + 1] < g - 0.05 || P[o + 1] < -6 || (out && P[o] > 0);
      if (dead) continue;
      if (w !== i) { P.copyWithin(w * 3, o, o + 3); V.copyWithin(w * 3, o, o + 3); C.copyWithin(w * 3, o, o + 3); S[w] = S[i]; Lf[w] = Lf[i]; this.meta[w] = e; }
      w++;
    }
    this.n = w;
    this.geo.setDrawRange(0, this.n);
    for (const a of [this.aPos, this.aCol, this.aSize]) a.needsUpdate = true;
  }
  prepare(heightPx) { this.mat.uniforms.uScale.value = heightPx / (2 * Math.tan((this.R.camera.fov * Math.PI) / 360)); }
}
