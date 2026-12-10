// Renders the sand field as a photograph of a light table: light from below passing through
// grains (amber where one grain thick, near-black where piled), single grains visible at thin
// edges, a weak room light from above catching the relief and the odd quartz glint, dust on
// the glass, halation round bright areas, then a filmic tone curve, vignette and sensor noise.
import * as THREE from 'three';

const VS = /* glsl */`varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;

const SAND = /* glsl */`
precision highp float;
uniform sampler2D tS, tG;
uniform vec2 uField, uCenter, uRes;
uniform float uScale, uRot, uGrain, uTime;
uniform vec3 uLB, uGel, uTop;
uniform vec2 uGelCenter; uniform float uGelRadius; uniform vec3 uGel2;
varying vec2 vUv;

float h12(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
vec3 h32(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973)); p3 += dot(p3, p3.yxz + 33.33); return fract((p3.xxy + p3.yzz) * p3.zyx); }

vec2 toField(vec2 frag){
  vec2 d = (frag - 0.5 * uRes) * uScale;
  float c = cos(uRot), s = sin(uRot);
  return uCenter + vec2(c * d.x - s * d.y, s * d.x + c * d.y);
}
float H(vec2 p){ return texture2D(tS, p / uField).r; }

// grain cell lookup: nearest grain, the distance to its edge, its randoms. Cells are
// grain-sized; each cell's arrangement is re-rolled wherever the sand there was moved.
void grain(vec2 p, out float prof, out float mask, out vec3 rr){
  vec2 q = p * 10.0 / uGrain;
  vec2 ci = floor(q), cf = fract(q);
  float best = 9.0, second = 9.0; rr = vec3(0.5);
  for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
    vec2 o = vec2(float(i), float(j));
    vec2 cc = ci + o;
    float g = texture2D(tG, (cc + 0.5) * uGrain * 0.1 / uField).r;
    vec3 hr = h32(cc * 1.37 + floor(g * 251.0) * vec2(17.13, 31.71));
    vec2 fp = o + 0.2 + 0.6 * hr.xy;
    float rad = 0.5 + 0.32 * hr.z;
    vec2 dv = (fp - cf) / rad;
    float an = hr.y * 6.283;
    dv = mat2(cos(an), -sin(an), sin(an), cos(an)) * dv;
    dv.x *= 1.0 + 0.45 * hr.x;
    float d = length(dv);
    if (d < best) { second = best; best = d; rr = h32(cc * 3.11 + floor(g * 251.0)); } else if (d < second) second = d;
  }
  prof = clamp(1.0 - best * best, 0.0, 1.0);
  mask = smoothstep(1.0, 0.8, best);
}

vec3 transmit(vec2 p, float h, out float prof, out vec3 rr){
  float mask;
  grain(p, prof, mask, rr);
  float n = h / 0.26;                              // grain layers
  float cov = 1.0 - exp(-1.3 * n);                 // share of cells holding a grain on top
  float present = step(rr.x, cov);
  // light through one grain: dark at its rim (refraction), clearer through its middle
  float dg = 0.34 * (0.7 + 0.6 * rr.y) * (1.0 + 1.8 * pow(1.0 - prof, 2.0)) * (1.0 - 0.35 * pow(prof, 3.0));
  float hThin = present * mask * dg + max(0.0, n - 1.0) * 0.3 * (0.4 + 0.6 * mask);
  float hThick = h * (0.7 + 0.6 * mask * (1.0 - prof * 0.4)) * (0.85 + 0.3 * rr.y);
  float hj = mix(hThin, hThick, smoothstep(1.2, 3.6, n));
  vec3 K = vec3(2.0, 3.3, 5.6) * (0.85 + 0.3 * rr.z);
  if (rr.y > 0.95) K *= 3.0;          // dark mineral grains
  if (rr.y < 0.05) K *= 0.5;          // clear quartz
  return exp(-K * hj);
}

void main(){
  vec2 frag = vUv * uRes;
  vec3 acc = vec3(0.0);
  float prof0 = 0.0; vec3 rr0 = vec3(0.0);
  vec2 p0 = toField(frag);
  bool inside = p0.x >= 0.0 && p0.y >= 0.0 && p0.x <= uField.x && p0.y <= uField.y;
  if (!inside) {
    // the light table's dark frame
    float e = min(min(-p0.x, -p0.y), min(p0.x - uField.x, p0.y - uField.y));
    vec3 fr = vec3(0.018, 0.016, 0.014) * (0.8 + 0.4 * h12(floor(p0 * 40.0)));
    fr += uLB * 0.05 * exp(e * 3.0);
    gl_FragColor = vec4(fr, 1.0);
    return;
  }
  float h0 = H(p0);
  // four sub-pixel samples: grains are about one pixel wide in a full-table shot
  vec2 offs[4];
  offs[0] = vec2(-0.25, -0.125); offs[1] = vec2(0.125, -0.25); offs[2] = vec2(0.25, 0.125); offs[3] = vec2(-0.125, 0.25);
  for (int k = 0; k < 4; k++) {
    vec2 p = toField(frag + offs[k]);
    float pr; vec3 rr;
    vec3 T = transmit(p, H(p), pr, rr);
    acc += T;
    if (k == 0) { prof0 = pr; rr0 = rr; }
  }
  vec3 T = acc * 0.25;

  // the light box: warm white, a little brighter in the middle, a coloured gel if one is set
  vec2 c = (p0 - uField * 0.5) / (uField * 0.5);
  float fall = 1.0 - 0.2 * smoothstep(0.25, 1.15, length(c * vec2(1.0, 1.15)));
  vec3 gel = uGel;
  if (uGelRadius > 0.0) gel = mix(uGel2, uGel, smoothstep(uGelRadius * 0.4, uGelRadius, length(p0 - uGelCenter)));
  vec3 lb = uLB * fall * gel;
  // dust and fibres on the glass, only visible where the sand is thin
  float dust = step(0.9965, h12(floor(p0 * 22.0))) * 0.55 + step(0.99985, h12(floor(p0 * 6.0))) * 0.35;
  lb *= 1.0 - dust * exp(-h0 * 3.0);

  vec3 col = lb * T;

  // room light from above: the relief of piles and ridges, grain by grain
  float e = 0.03;
  float hx = (H(p0 + vec2(e, 0.0)) - H(p0 - vec2(e, 0.0))) / (2.0 * e * 10.0);
  float hy = (H(p0 + vec2(0.0, e)) - H(p0 - vec2(0.0, e))) / (2.0 * e * 10.0);
  vec3 n = normalize(vec3(-hx * 2.2, -hy * 2.2, 1.0));
  vec3 L = normalize(vec3(-0.55, 0.62, 0.56));
  float lum = dot(T, vec3(0.3, 0.5, 0.2));
  float cover = 1.0 - exp(-h0 * 2.5);
  vec3 alb = vec3(0.46, 0.36, 0.24) * (0.65 + 0.7 * prof0) * (0.85 + 0.3 * rr0.z);
  col += alb * uTop * (0.3 + 0.7 * max(dot(n, L), 0.0)) * cover * (1.0 - lum);
  // quartz glints
  float glint = step(0.985, rr0.x) * step(0.4, prof0) * cover;
  col += uTop * 2.5 * glint * pow(max(dot(n, normalize(L + vec3(0.0, 0.0, 1.0))), 0.0), 8.0);

  gl_FragColor = vec4(col, 1.0);
}`;

const BRIGHT = /* glsl */`
precision highp float; uniform sampler2D tSrc; uniform vec2 uTexel; varying vec2 vUv;
void main(){
  vec3 s = vec3(0.0);
  for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) s += texture2D(tSrc, vUv + vec2(float(i), float(j)) * uTexel * 1.5).rgb;
  s /= 9.0;
  gl_FragColor = vec4(max(s - vec3(1.1), 0.0), 1.0);
}`;
const BLUR = /* glsl */`
precision highp float; uniform sampler2D tSrc; uniform vec2 uDir; varying vec2 vUv;
void main(){
  float w[7]; w[0] = 0.196; w[1] = 0.175; w[2] = 0.121; w[3] = 0.065; w[4] = 0.028; w[5] = 0.009; w[6] = 0.002;
  vec3 s = texture2D(tSrc, vUv).rgb * w[0];
  for (int k = 1; k < 7; k++) { s += texture2D(tSrc, vUv + uDir * float(k)).rgb * w[k]; s += texture2D(tSrc, vUv - uDir * float(k)).rgb * w[k]; }
  gl_FragColor = vec4(s, 1.0);
}`;
const FINAL = /* glsl */`
precision highp float;
uniform sampler2D tSrc, tBloom, tBloom2; uniform vec2 uRes; uniform float uTime, uExposure, uBloom, uVig, uNoise, uFade;
varying vec2 vUv;
float h12(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
vec3 film(vec3 x){ // a soft filmic shoulder, so the light box glows instead of clipping hard
  x = max(x, 0.0);
  vec3 a = x * (2.51 * x + 0.03), b = x * (2.43 * x + 0.59) + 0.14;
  return clamp(a / b, 0.0, 1.0);
}
void main(){
  vec3 c = texture2D(tSrc, vUv).rgb;
  vec3 bl = texture2D(tBloom, vUv).rgb * 0.6 + texture2D(tBloom2, vUv).rgb * 0.8;
  c += bl * uBloom * vec3(1.05, 0.95, 0.8);
  c *= uExposure;
  vec2 q = vUv - 0.5;
  c *= 1.0 - uVig * smoothstep(0.15, 0.75, dot(q, q) * 2.2);
  c = film(c);
  c = pow(c, vec3(1.0 / 2.2));
  float lum = dot(c, vec3(0.3, 0.55, 0.15));
  float g = h12(gl_FragCoord.xy + fract(uTime * 7.31) * 913.0) - 0.5;
  c += g * uNoise * (0.4 + 0.9 * (1.0 - lum));
  c *= 1.0 - uFade;
  gl_FragColor = vec4(clamp(c, 0.0, 1.0), 1.0);
}`;

export class SandRenderer {
  constructor(stage, field, { width = 1920, height = 1080, preserve = false } = {}) {
    this.field = field; this.W = width; this.H = height;
    this.renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: preserve });
    this.renderer.setPixelRatio(1); this.renderer.setSize(width, height);
    stage.appendChild(this.renderer.domElement);
    const { nx, ny } = field;
    this.texS = new THREE.DataTexture(field.S, nx, ny, THREE.RedFormat, THREE.FloatType);
    this.texS.magFilter = this.texS.minFilter = THREE.LinearFilter; this.texS.needsUpdate = true;
    this.texG = new THREE.DataTexture(field.G, nx, ny, THREE.RedFormat, THREE.FloatType);
    this.texG.magFilter = this.texG.minFilter = THREE.NearestFilter; this.texG.needsUpdate = true;
    const hf = { type: THREE.HalfFloatType, depthBuffer: false };
    this.rtMain = new THREE.WebGLRenderTarget(width, height, hf);
    this.rtA = new THREE.WebGLRenderTarget(width / 4, height / 4, hf);
    this.rtB = new THREE.WebGLRenderTarget(width / 4, height / 4, hf);
    this.rtC = new THREE.WebGLRenderTarget(width / 16, height / 16, hf);
    this.rtD = new THREE.WebGLRenderTarget(width / 16, height / 16, hf);
    this.view = { center: new THREE.Vector2(field.W / 2, field.Hh / 2), height: field.Hh, rot: 0 };
    this.look = {
      lb: new THREE.Vector3(2.6, 2.45, 2.15), gel: new THREE.Vector3(1, 1, 1), gel2: new THREE.Vector3(1, 1, 1), gelCenter: new THREE.Vector2(24, 13.5), gelRadius: 0,
      top: new THREE.Vector3(0.16, 0.14, 0.12), flashMul: 1, exposure: 1.0, bloom: 0.22, vig: 0.38, noise: 0.028, fade: 0,
    };
    this.sandMat = new THREE.ShaderMaterial({
      vertexShader: VS, fragmentShader: SAND, depthTest: false,
      uniforms: {
        tS: { value: this.texS }, tG: { value: this.texG }, uField: { value: new THREE.Vector2(field.W, field.Hh) },
        uCenter: { value: this.view.center }, uRes: { value: new THREE.Vector2(width, height) }, uScale: { value: 1 }, uRot: { value: 0 },
        uGrain: { value: 0.27 }, uTime: { value: 0 }, uLB: { value: this.look.lb }, uGel: { value: this.look.gel }, uGel2: { value: this.look.gel2 },
        uGelCenter: { value: this.look.gelCenter }, uGelRadius: { value: 0 }, uTop: { value: this.look.top },
      },
    });
    this.brightMat = new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: BRIGHT, depthTest: false, uniforms: { tSrc: { value: null }, uTexel: { value: new THREE.Vector2(1 / width, 1 / height) } } });
    this.blurMat = new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: BLUR, depthTest: false, uniforms: { tSrc: { value: null }, uDir: { value: new THREE.Vector2() } } });
    this.finalMat = new THREE.ShaderMaterial({
      vertexShader: VS, fragmentShader: FINAL, depthTest: false,
      uniforms: { tSrc: { value: this.rtMain.texture }, tBloom: { value: this.rtA.texture }, tBloom2: { value: this.rtC.texture }, uRes: { value: new THREE.Vector2(width, height) },
        uTime: { value: 0 }, uExposure: { value: 1 }, uBloom: { value: 0.5 }, uVig: { value: 0.35 }, uNoise: { value: 0.03 }, uFade: { value: 0 } },
    });
    this.scene = new THREE.Scene();
    this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.sandMat);
    this.quad.frustumCulled = false;
    this.scene.add(this.quad);
  }

  _pass(mat, target) { this.quad.material = mat; this.renderer.setRenderTarget(target); this.renderer.render(this.scene, this.cam); }

  render(time = 0) {
    const r = this.renderer, F = this.field, L = this.look, u = this.sandMat.uniforms;
    if (F.dirty) { this.texS.needsUpdate = true; this.texG.needsUpdate = true; F.dirty = false; }
    u.uScale.value = this.view.height / this.H; u.uRot.value = this.view.rot; u.uTime.value = time;
    u.uGelRadius.value = L.gelRadius;
    this._pass(this.sandMat, this.rtMain);
    this.brightMat.uniforms.tSrc.value = this.rtMain.texture; this.brightMat.uniforms.uTexel.value.set(1 / this.W, 1 / this.H);
    this._pass(this.brightMat, this.rtA);
    const blur = (src, dst, tmp, w, h) => {
      this.blurMat.uniforms.tSrc.value = src.texture; this.blurMat.uniforms.uDir.value.set(1.6 / w, 0); this._pass(this.blurMat, tmp);
      this.blurMat.uniforms.tSrc.value = tmp.texture; this.blurMat.uniforms.uDir.value.set(0, 1.6 / h); this._pass(this.blurMat, dst);
    };
    blur(this.rtA, this.rtA, this.rtB, this.W / 4, this.H / 4);
    this.blurMat.uniforms.tSrc.value = this.rtA.texture; this.blurMat.uniforms.uDir.value.set(0, 0); this._pass(this.blurMat, this.rtC);
    blur(this.rtC, this.rtC, this.rtD, this.W / 16, this.H / 16);
    const f = this.finalMat.uniforms;
    f.uTime.value = time; f.uExposure.value = L.exposure * (L.flashMul ?? 1); f.uBloom.value = L.bloom; f.uVig.value = L.vig; f.uNoise.value = L.noise; f.uFade.value = L.fade;
    this._pass(this.finalMat, null);
  }
}
