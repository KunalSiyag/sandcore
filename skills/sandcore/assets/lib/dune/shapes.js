// Sand sculptures as signed distance functions (GLSL), in centimetres, local space:
// origin on the sand at the sculpture's foot, y up, the front facing -z (toward the camera).
// Each returns the distance; `mat` gets the material (1 stone blocks, 2 planks, 3 smooth packed, 4 wood).
export const SHAPES = /* glsl */ `
float smin(float a, float b, float k){ float h = clamp(0.5 + 0.5*(b-a)/k, 0.0, 1.0); return mix(b, a, h) - k*h*(1.0-h); }
float smax(float a, float b, float k){ return -smin(-a, -b, k); }
float sdBox(vec3 p, vec3 b){ vec3 q = abs(p) - b; return length(max(q,0.0)) + min(max(q.x,max(q.y,q.z)),0.0); }
float sdRBox(vec3 p, vec3 b, float r){ return sdBox(p, b - r) - r; }
float sdCap(vec3 p, vec3 a, vec3 b, float r){ vec3 pa = p-a, ba = b-a; float h = clamp(dot(pa,ba)/dot(ba,ba), 0.0, 1.0); return length(pa - ba*h) - r; }
float sdCone2(vec3 p, vec3 a, vec3 b, float ra, float rb){ vec3 pa = p-a, ba = b-a; float h = clamp(dot(pa,ba)/dot(ba,ba), 0.0, 1.0); return length(pa - ba*h) - mix(ra, rb, h); }
float sdCyl(vec3 p, float r, float h){ vec2 d = abs(vec2(length(p.xz), p.y)) - vec2(r, h); return min(max(d.x,d.y),0.0) + length(max(d,0.0)); }
float sdEll(vec3 p, vec3 r){ float k0 = length(p/r); float k1 = length(p/(r*r)); return k0*(k0-1.0)/k1; }
float sdTor(vec3 p, vec2 t){ vec2 q = vec2(length(p.xz)-t.x, p.y); return length(q)-t.y; }
mat2 rot2(float a){ float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }
float h13(vec3 p){ p = fract(p*0.1031); p += dot(p, p.zyx+31.32); return fract((p.x+p.y)*p.z); }
float vn3(vec3 p){ vec3 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
  return mix(mix(mix(h13(i), h13(i+vec3(1,0,0)), f.x), mix(h13(i+vec3(0,1,0)), h13(i+vec3(1,1,0)), f.x), f.y),
             mix(mix(h13(i+vec3(0,0,1)), h13(i+vec3(1,0,1)), f.x), mix(h13(i+vec3(0,1,1)), h13(i+vec3(1,1,1)), f.x), f.y), f.z); }

// ---- Troy: a wall with four towers and a gate, 46 cm long
float sdTower(vec3 p, float h){
  float d = sdCone2(p, vec3(0,0,0), vec3(0,h,0), 2.6, 2.3);
  d = max(d, p.y - h);
  d = smin(d, max(sdCyl(p - vec3(0,h+0.15,0), 2.65, 0.25), -sdCyl(p - vec3(0,h+0.6,0), 2.1, 0.9)), 0.1);
  vec3 q = p; float a = atan(q.z, q.x); float sec = 6.2832/12.0; a = mod(a + sec*0.5, sec) - sec*0.5; float r = length(q.xz); q.xz = vec2(cos(a), sin(a))*r;
  float mer = sdBox(q - vec3(2.4, h+0.85, 0), vec3(0.3, 0.45, 0.36));
  d = min(d, mer);
  float slit = sdBox(p - vec3(0, h*0.62, -2.4), vec3(0.13, 0.75, 0.6));
  d = max(d, -slit);
  d = max(d, -sdBox(p - vec3(0, h*0.32, -2.5), vec3(0.11, 0.5, 0.6)));
  return d;
}
float sdTroy(vec3 p, out float mat){
  mat = 1.0;
  float H = 5.2;
  float bat = 0.16*max(0.0, H - p.y);
  float wall = sdBox(p - vec3(0, H*0.5, 0), vec3(23.0, H*0.5, 1.05 + bat*0.5));
  vec3 q = p; q.x = mod(q.x + 0.65, 1.3) - 0.65;
  float mer = sdBox(q - vec3(0, H + 0.42, -0.75), vec3(0.36, 0.42, 0.3));
  wall = min(wall, max(mer, abs(p.x) - 23.0));
  float arch = min(sdBox(p - vec3(0, 1.4, 0), vec3(1.25, 1.4, 3.0)), length(p.xy - vec2(0, 2.8)) - 1.25);
  wall = max(wall, -max(arch, abs(p.z) - 3.0));
  float d = wall;
  d = min(d, sdTower(p - vec3(-17.0, 0, 0.2), 8.6));
  d = min(d, sdTower(p - vec3(-3.3, 0, 0.2), 9.4));
  d = min(d, sdTower(p - vec3(3.3, 0, 0.2), 9.4));
  d = min(d, sdTower(p - vec3(17.0, 0, 0.2), 8.6));
  return d;
}

// ---- the wooden horse on its wheeled platform, facing -x, 17 cm long
float sdHorse(vec3 p, out float mat){
  mat = 2.0;
  float d = sdRBox(p - vec3(0.3, 1.75, 0), vec3(6.8, 0.42, 2.6), 0.12);
  for (int i = 0; i < 2; i++) for (int j = 0; j < 2; j++) {
    vec3 c = vec3(i == 0 ? -4.6 : 5.0, 1.05, j == 0 ? -2.85 : 2.85);
    vec3 w = p - c; w = w.xzy;
    d = min(d, max(length(w.xz) - 1.05, abs(w.y) - 0.28));
    d = min(d, length(p - c - vec3(0,0,(j==0)?-0.32:0.32)) - 0.28);
  }
  for (int i = 0; i < 2; i++) for (int j = 0; j < 2; j++) {
    vec3 c = vec3(i == 0 ? -3.9 : 4.0, 4.3, j == 0 ? -1.35 : 1.35);
    d = min(d, sdRBox(p - c, vec3(0.62, 2.25, 0.62), 0.15));
    d = min(d, sdRBox(p - c + vec3(0, 2.0, 0), vec3(0.78, 0.3, 0.78), 0.12));
  }
  d = smin(d, sdRBox(p - vec3(0.2, 7.9, 0), vec3(5.4, 1.75, 2.05), 0.55), 0.25);
  vec3 n = p - vec3(-4.6, 10.2, 0); n.xy = rot2(0.62) * n.xy;
  d = smin(d, sdRBox(n, vec3(1.05, 2.6, 1.0), 0.35), 0.4);
  vec3 h = p - vec3(-7.1, 12.6, 0); h.xy = rot2(-0.38) * h.xy;
  d = smin(d, sdRBox(h, vec3(2.05, 0.92, 0.9), 0.32), 0.3);
  d = min(d, sdRBox(p - vec3(-6.0, 13.85, -0.5), vec3(0.22, 0.55, 0.18), 0.08));
  d = min(d, sdRBox(p - vec3(-6.0, 13.85, 0.5), vec3(0.22, 0.55, 0.18), 0.08));
  vec3 m = p - vec3(-4.0, 10.9, 0); m.xy = rot2(0.62) * m.xy;
  d = smin(d, sdRBox(m - vec3(0.95, 0, 0), vec3(0.35, 2.4, 0.4), 0.15), 0.15);
  d = smin(d, sdCone2(p, vec3(5.5, 9.0, 0), vec3(6.6, 5.6, 0), 0.6, 0.25), 0.3);
  d = max(d, -sdBox(p - vec3(0.2, 7.6, -2.05), vec3(1.4, 1.0, 0.18)));
  d = max(d, -(length(p - vec3(-8.0, 12.9, -0.85)) - 0.2));
  return d;
}

// ---- a Greek galley, 18 cm long, facing -x; the sail faces the camera
float sdShip(vec3 p, vec4 P, out float mat){
  mat = 2.0;
  vec3 q = p - vec3(0, 0.9, 0);
  float hull = sdEll(q, vec3(8.4, 2.4, 2.3));
  hull = smax(hull, q.y - 0.7, 0.2);
  hull = smax(hull, -sdEll(q - vec3(0, 0.95, 0), vec3(7.4, 1.0, 1.6)), 0.12);
  float d = hull;
  vec3 s = p - vec3(8.2, 1.6, 0); s.xy = rot2(0.5) * s.xy;
  d = smin(d, sdTor(s.xzy, vec2(1.55, 0.32)) + 0.0, 0.2);
  d = max(d, -(sdBox(p - vec3(8.2, 0.0, 0), vec3(1.6, 1.6, 2.0))));
  d = smin(d, sdTor((p - vec3(8.0, 2.4, 0)).xzy, vec2(1.2, 0.3)) , 0.2);
  d = smin(d, sdCone2(p, vec3(-7.4, 1.2, 0), vec3(-9.8, 3.6, 0), 0.5, 0.22), 0.3);
  d = smin(d, sdCone2(p, vec3(-8.0, 0.7, 0), vec3(-9.6, 0.1, 0), 0.4, 0.2), 0.2);
  d = min(d, sdCyl(p - vec3(0, 6.4, 0.2), 0.24, 5.6));
  d = min(d, sdCap(p, vec3(-5.0, 11.0, 0.05), vec3(5.0, 11.0, 0.05), 0.2));
  vec3 sl = p - vec3(0, 7.6, -0.15);
  float bil = (0.85 + P.z) * (1.0 - (sl.x*sl.x)/(4.8*4.8)) * (0.6 + 0.4*(1.0 - pow((sl.y)/3.3, 2.0)));
  sl.z += bil;
  float sail = sdBox(sl, vec3(4.7, 3.3, 0.1));
  float sailMat = sail;
  d = min(d, sail);
  for (int i = 0; i < 7; i++) {
    float x = -5.2 + float(i) * 1.7;
    float ph = P.x - float(i) * 0.15;
    d = min(d, sdCap(p, vec3(x, 1.5, -2.1), vec3(x - 0.9 + 1.4 * P.y * sin(ph), -0.3 + 0.9 * P.y * max(0.0, cos(ph)), -4.0), 0.12));
    d = min(d, max(length((p - vec3(x + 0.85, 1.75, -2.15)).xy) - 0.55, abs(p.z + 2.15) - 0.12));
  }
  d = max(d, -(length(p - vec3(-8.6, 2.2, -0.9)) - 0.3));
  if (sailMat <= d + 0.001) mat = 3.0;
  return d;
}

// ---- the Cyclops: a head rising out of the sand, one eye; blind 0..1 puts the eye out
float sdHead(vec3 p, float blind, vec4 P, out float mat){
  mat = 3.0;
  vec3 q = p - vec3(0, 7.0, 0);
  q.xz = rot2(P.z) * q.xz; q.yz = rot2(P.w) * q.yz;
  // the jaw drops: everything below the lip line is pulled down
  float jw = P.x * 1.8 * smoothstep(-5.7, -6.6, q.y);
  q.y += jw;
  vec3 qa = vec3(abs(q.x), q.yz);
  // skull and jaw: broad, heavy
  float d = sdEll(q - vec3(0, 1.2, 0.4), vec3(6.6, 7.4, 6.0));
  d = smin(d, sdEll(q - vec3(0, -3.6, -1.0), vec3(5.6, 4.6, 5.0)), 1.6);
  // a flatter face plane
  d = smax(d, -(q.z + 6.0) * 1.0 - 0.0, 0.0) ;
  // brow ridge, a single heavy band, frowning to the middle
  d = smin(d, sdCap(qa, vec3(0.0, 2.9, -5.5), vec3(4.4, 3.7, -3.9), 0.85), 1.7);
  // the socket, then the eye in it: big, bulging, with a carved iris and pupil
  float sock = sdEll(q - vec3(0, 1.2, -6.2), vec3(3.1, 2.0, 2.2));
  d = smax(d, -sock, 0.3);
  float eR = 1.75 * (1.0 - 0.7*blind);
  vec3 ec = vec3(0, 1.15, -4.75);
  float eye = length(q - ec) - eR;
  float iris = length(q - (ec + vec3(0.25, 0.05, -eR))) - 0.95;
  eye = smax(eye, -(iris + 0.0) * 1.0 + -0.0, 0.0);
  eye = min(eye, max(length(q - ec) - eR + 0.12, iris));
  float pupil = length(q - (ec + vec3(0.25, 0.05, -eR - 0.1))) - 0.42;
  eye = max(eye, -pupil);
  d = min(d, eye + blind * 0.6);
  // lids: an upper lid hooding the eye, a lower lid
  vec3 l = q - ec; float lr = length(l.xz);
  float up = max(abs(length(l) - eR - 0.25) - 0.28, -(l.y - mix(0.35, -eR - 0.2, P.y)));
  up = max(up, l.z + 0.4);
  float lo = max(abs(length(l) - eR - 0.18) - 0.2, l.y + 0.75);
  lo = max(lo, l.z + 0.6);
  d = smin(d, min(up, lo), 0.25);
  // the wound
  d = max(d, -(sdEll(q - vec3(0, 1.1, -6.3), vec3(1.9, 1.4, 1.9)) + (1.0 - blind) * 3.0 + 0.25 * vn3(q * 3.0) * blind));
  // nose: starts below the eye, broad at the base
  d = smin(d, sdCone2(q, vec3(0, -1.2, -6.4), vec3(0, -3.6, -7.5), 0.55, 1.05), 0.6);
  d = smin(d, length(qa - vec3(1.05, -3.8, -6.6)) - 0.72, 0.45);
  d = smax(d, -(length(qa - vec3(0.55, -4.3, -7.15)) - 0.3), 0.12);
  // cheekbones and the folds from nose to mouth
  d = smin(d, length(qa - vec3(3.8, -1.6, -4.6)) - 1.7, 1.2);
  d = smax(d, -sdCap(qa, vec3(1.9, -3.4, -6.4), vec3(2.9, -5.9, -5.7), 0.16), 0.12);
  // mouth: lips with a deep line, turned down
  vec3 m = q - vec3(0, -6.0, -5.7);
  d = smin(d, sdEll(m - vec3(0, 0.35, -0.1), vec3(2.5, 0.6, 0.75)), 0.5);
  d = smin(d, sdEll(m - vec3(0, -0.55, -0.05), vec3(2.1, 0.55, 0.7)), 0.5);
  float line = sdCap(vec3(abs(m.x), m.yz), vec3(0.0, 0.0, -0.7), vec3(2.6, -0.5, -0.35), 0.13);
  d = smax(d, -line, 0.1);
  // the open mouth: a dark cavity between the lips
  d = smax(d, -sdEll(m - vec3(0, -0.15 - 0.9 * P.x, -0.4), vec3(1.7, 0.05 + 0.95 * P.x, 1.6)), 0.25);
  // ears
  d = smin(d, sdEll(qa - vec3(6.3, 0.2, 0.4), vec3(0.9, 2.2, 1.5)), 0.5);
  // hair: thick carved locks over the crown and down the sides
  float hz = smoothstep(4.2, 6.5, q.y + 0.35 * q.z) + smoothstep(-0.5, 2.5, q.z) * smoothstep(-2.0, 2.0, q.y) * 0.8;
  float locks = vn3(q * 1.3) * 0.65 + vn3(q * 2.9 + 4.0) * 0.35;
  d -= hz * (0.15 + 0.55 * locks);
  // beard of curls under the lip line
  float bz = smoothstep(-6.8, -8.2, q.y) * smoothstep(1.0, -3.0, q.z);
  d -= bz * (0.5 + 0.35 * sin(q.x * 2.6 + 1.0) * sin(q.y * 2.6) );
  return d * (1.0 - 0.45 * P.x);
}

// ---- a stake: a sharpened olive pole, its point glowing
float sdStake(vec3 p, out float mat){
  mat = 4.0;
  float d = sdCone2(p, vec3(0, 0, 0), vec3(0, 26.0, 0), 0.06, 0.62);
  d = min(d, sdCone2(p, vec3(0, 3.0, 0), vec3(0, 26.0, 0), 0.5, 0.66));
  return d;
}

// ---- Ithaca: a house, an olive tree and the dog Argos, around the origin
float sdHouse(vec3 p, out float mat){
  mat = 1.0;
  float d = sdBox(p - vec3(0, 1.9, 0), vec3(2.6, 1.9, 2.0));
  vec3 r = p - vec3(0, 3.8, 0);
  float roof = max(abs(r.z) * 0.62 + r.y - 1.35, -r.y);
  roof = max(roof, abs(r.x) - 2.9);
  d = min(d, roof - 0.05);
  d = max(d, -sdBox(p - vec3(-0.9, 1.05, -2.0), vec3(0.55, 1.05, 0.3)));
  d = max(d, -sdBox(p - vec3(1.2, 2.4, -2.0), vec3(0.42, 0.45, 0.25)));
  d = min(d, sdBox(p - vec3(1.6, 5.1, 0.6), vec3(0.35, 0.8, 0.35)));
  d = min(d, sdBox(p - vec3(-0.9, 0.12, -2.6), vec3(1.0, 0.12, 0.6)));
  return d;
}
float sdTree(vec3 p, out float mat){
  mat = 3.0;
  vec3 a = vec3(0, 0, 0), b = vec3(0.7, 3.0, 0.2), c = vec3(-0.4, 5.6, -0.1), e = vec3(0.3, 7.2, 0.0);
  float d = sdCone2(p, a, b, 0.95, 0.7);
  d = smin(d, sdCone2(p, b, c, 0.7, 0.5), 0.3);
  d = smin(d, sdCone2(p, c, e, 0.5, 0.4), 0.2);
  d = smin(d, sdCone2(p, c, vec3(-2.4, 7.6, 0.4), 0.35, 0.25), 0.2);
  d = smin(d, sdCone2(p, b + vec3(0,0.8,0), vec3(2.6, 7.0, -0.2), 0.35, 0.25), 0.2);
  float can = sdEll(p - vec3(0, 8.6, 0), vec3(4.6, 2.2, 3.4));
  can = smin(can, sdEll(p - vec3(-3.0, 7.8, 0.4), vec3(2.2, 1.5, 2.0)), 0.9);
  can = smin(can, sdEll(p - vec3(3.2, 7.9, -0.2), vec3(2.3, 1.5, 2.0)), 0.9);
  can += 0.35 * (vn3(p * 1.6) - 0.5) + 0.18 * (vn3(p * 4.0) - 0.5);
  return smin(d, can, 0.4);
}
float sdDog(vec3 p, out float mat){
  mat = 3.0;
  // Argos sits, facing -x (the sea)
  float d = sdEll(p - vec3(0.4, 1.5, 0), vec3(1.6, 1.3, 1.05));
  d = smin(d, sdEll(p - vec3(-0.7, 2.6, 0), vec3(0.95, 1.4, 0.95)), 0.5);
  d = smin(d, length(p - vec3(-1.25, 4.1, 0)) - 0.82, 0.35);
  d = smin(d, sdCap(p, vec3(-1.6, 4.0, 0), vec3(-2.6, 3.75, 0), 0.38), 0.2);
  d = smin(d, sdCap(vec3(p.x, p.y, abs(p.z)), vec3(-1.0, 4.6, 0.45), vec3(-0.6, 5.3, 0.55), 0.2), 0.12);
  d = smin(d, sdCap(vec3(p.x, p.y, abs(p.z)), vec3(-1.0, 2.0, 0.55), vec3(-1.3, 0.2, 0.6), 0.3), 0.2);
  d = smin(d, sdCap(p, vec3(1.9, 1.0, 0), vec3(2.9, 0.25, -0.5), 0.22), 0.15);
  return d;
}


// ---- figures: jointed sand puppets posed every frame. Limbs swing about x (0 = hanging down,
// positive = forward, toward -z). P0, P1, P2 are the pose (see figures.js).
vec3 swing(float a, float l){ return vec3(0.0, -cos(a), -sin(a)) * l; }
float sdPerson(vec3 p, vec4 P0, vec4 P1, vec4 P2, float kind, out float mat){
  mat = 3.0;
  p.y -= P2.w;
  vec3 hip = vec3(0, 2.9, 0);
  vec3 u = p - hip; u.yz = rot2(P2.x) * u.yz; vec3 pu = hip + u;
  float d = 1e5;
  for (int s = 0; s < 2; s++) {
    float sx = s == 0 ? -0.4 : 0.4;
    float ah = s == 0 ? P0.x : P0.z, ak = s == 0 ? P0.y : P0.w;
    vec3 a = vec3(sx, 2.95, 0);
    vec3 k = a + swing(ah, 1.45);
    vec3 f = k + swing(ah - ak, 1.4);
    float leg = sdCone2(p, a, k, 0.31, 0.2);
    leg = smin(leg, sdCone2(p, k, f, 0.2, 0.13), 0.08);
    vec3 fq = p - f; fq.yz = rot2(-(ah - ak) * 0.6) * fq.yz;
    leg = smin(leg, sdRBox(fq - vec3(0, -0.06, -0.22), vec3(0.15, 0.1, 0.36), 0.08), 0.1);
    d = smin(d, leg, 0.1);
  }
  // tunic: a body that flares into a short skirt, a belt
  // waist, chest, shoulders; a short tunic flaring from the belt
  float body = sdCone2(pu, vec3(0, 3.0, 0), vec3(0, 4.25, 0), 0.5, 0.55);
  body = smin(body, sdEll(pu - vec3(0, 4.05, 0.02), vec3(0.72, 0.5, 0.4)), 0.3);
  body = smin(body, sdEll(pu - vec3(0, 3.0, 0), vec3(0.58, 0.35, 0.4)), 0.25);
  float skirt = sdCone2(pu, vec3(0, 3.25, 0), vec3(0, 2.35, 0), 0.52, 0.7);
  skirt = max(skirt, abs(pu.y - 2.8) - 0.45);
  body = smin(body, skirt, 0.1);
  body = smax(body, -sdTor(pu - vec3(0, 3.2, 0), vec2(0.54, 0.05)), 0.04);
  d = smin(d, body, 0.15);
  // head and neck; the head turns
  vec3 hq = pu - vec3(0, 5.25, 0); hq.xz = rot2(P2.y) * hq.xz;
  d = smin(d, sdCap(pu, vec3(0, 4.4, 0.02), vec3(0, 4.85, 0.0), 0.19), 0.12);
  float head = sdEll(hq, vec3(0.42, 0.52, 0.48));
  head = smin(head, sdEll(hq - vec3(0, -0.3, -0.12), vec3(0.3, 0.3, 0.34)), 0.15);           // jaw
  head = smin(head, sdCone2(hq, vec3(0, 0.02, -0.44), vec3(0, -0.14, -0.58), 0.1, 0.06), 0.06); // nose
  head = smax(head, -sdEll(vec3(abs(hq.x), hq.yz) - vec3(0.17, 0.1, -0.45), vec3(0.1, 0.06, 0.08)), 0.04); // eyes
  head = smin(head, sdEll(vec3(abs(hq.x), hq.yz) - vec3(0.42, 0.0, 0.0), vec3(0.06, 0.14, 0.1)), 0.04);  // ears
  if (kind > 0.5) { // a hero: a crested helmet and a beard
    head = smin(head, max(sdEll(hq - vec3(0, 0.12, 0.03), vec3(0.47, 0.5, 0.53)), -(hq.y + 0.02 - 0.2 * max(0.0, -hq.z))), 0.03);
    head = smin(head, sdEll(hq - vec3(0, 0.62, 0.08), vec3(0.07, 0.25, 0.55)), 0.06);
    head = smin(head, sdEll(hq - vec3(0, -0.45, -0.22), vec3(0.28, 0.25, 0.24)), 0.1);
  } else { // hair gathered in a knot
    head = smin(head, sdEll(hq - vec3(0, 0.12, 0.08), vec3(0.45, 0.47, 0.5)) + 0.04 * sin(hq.x * 30.0 + hq.y * 6.0), 0.04);
    head = smin(head, length(hq - vec3(0, 0.3, 0.5)) - 0.19, 0.08);
  }
  d = smin(d, head, 0.1);
  // arms: shoulder swing, elbow bend; they hang a little out from the body
  vec3 hand = vec3(0);
  for (int s = 0; s < 2; s++) {
    float sx = s == 0 ? -0.72 : 0.72;
    float as_ = s == 0 ? P1.x : P1.z, ae = s == 0 ? P1.y : P1.w;
    vec3 a = vec3(sx, 4.25, 0);
    vec3 e = a + swing(as_, 1.05) + vec3(sx * 0.12, 0, 0);
    vec3 h = e + swing(as_ + ae, 0.95) + vec3(sx * 0.04, 0, 0);
    float arm = sdCone2(pu, a, e, 0.2, 0.14);
    arm = smin(arm, sdCone2(pu, e, h, 0.14, 0.11), 0.06);
    arm = smin(arm, sdEll(pu - h - vec3(0, -0.12, 0), vec3(0.12, 0.2, 0.14)), 0.06);
    d = smin(d, arm, 0.1);
    if (s == 1) hand = h;
  }
  // a spear or an oar in the right hand
  if (P2.z > 0.5) {
    float st = sdCap(pu, hand + vec3(0, -2.4, 0.5), hand + vec3(0, 4.2, -0.9), 0.09);
    if (P2.z > 1.5) st = smin(st, sdCone2(pu, hand + vec3(0, 4.2, -0.9), hand + vec3(0, 5.0, -1.06), 0.2, 0.0), 0.05);
    if (st < d) { d = st; mat = 4.0; }
  }
  return d;
}
// four-legged: species 0 dog, 1 sheep, 2 horse. P0 front legs (hipL, kneeL, hipR, kneeR),
// P1 back legs, P2 (neck pitch, tail, head turn, bob). Facing -z.
float sdBeast(vec3 p, vec4 P0, vec4 P1, vec4 P2, float sp, out float mat){
  mat = 3.0;
  p.y -= P2.w;
  float L = sp < 0.5 ? 1.7 : sp < 1.5 ? 1.8 : 2.7;       // half body length
  float H = sp < 0.5 ? 2.0 : sp < 1.5 ? 2.4 : 4.3;       // body height
  float R = sp < 0.5 ? 0.8 : sp < 1.5 ? 1.25 : 1.15;    // body radius
  float l1 = sp < 0.5 ? 0.85 : sp < 1.5 ? 0.85 : 1.9, l2 = sp < 0.5 ? 0.8 : sp < 1.5 ? 0.85 : 1.6;
  float lr = sp < 0.5 ? 0.25 : sp < 1.5 ? 0.18 : 0.32;
  float d = sdEll(p - vec3(0, H, 0), vec3(R * 0.95, R, L));
  if (sp > 0.5 && sp < 1.5) d -= 0.22 * vn3(p * 3.2) + 0.1 * vn3(p * 7.0);  // wool
  for (int k = 0; k < 4; k++) {
    float sx = (k == 0 || k == 2) ? -R * 0.55 : R * 0.55;
    float sz = k < 2 ? -L * 0.72 : L * 0.72;
    float ah = k == 0 ? P0.x : k == 1 ? P0.z : k == 2 ? P1.x : P1.z;
    float ak = k == 0 ? P0.y : k == 1 ? P0.w : k == 2 ? P1.y : P1.w;
    vec3 a = vec3(sx, H - R * 0.3, sz);
    float bend = k < 2 ? -1.0 : 1.0;  // front knees bend back, hocks forward
    vec3 kn = a + swing(ah, l1);
    vec3 f = kn + swing(ah + bend * ak, l2);
    float leg = sdCone2(p, a, kn, lr * 1.35, lr);
    leg = smin(leg, sdCone2(p, kn, f, lr, lr * 0.8), 0.08);
    leg = smin(leg, length(p - f - vec3(0, 0.05, -0.08)) - lr * 1.05, 0.08);
    d = smin(d, leg, 0.25);
  }
  // neck and head
  vec3 nb = vec3(0, H + R * 0.4, -L * 0.85);
  float nl = sp < 0.5 ? 0.75 : sp < 1.5 ? 0.9 : 2.6;
  vec3 dir = normalize(sp < 0.5 ? vec3(0, 0.75, -1.0) : vec3(0, 1.0, -0.7)); dir.yz = rot2(-P2.x) * dir.yz; dir.xz = rot2(P2.z) * dir.xz;
  vec3 hc = nb + dir * nl;
  d = smin(d, sdCone2(p, nb, hc, R * (sp > 1.5 ? 0.55 : 0.5), R * 0.38), 0.35);
  vec3 hq = p - hc; hq.xz = rot2(P2.z) * hq.xz; hq.yz = rot2(-P2.x * 0.5) * hq.yz;
  float hs = sp < 0.5 ? 0.66 : sp < 1.5 ? 0.5 : 0.62;
  float head = sdEll(hq, vec3(hs * 0.8, hs * 0.85, hs));
  float sn = sp < 0.5 ? 0.6 : sp < 1.5 ? 0.6 : 1.55;
  head = smin(head, sdCone2(hq, vec3(0, -0.05, -hs * 0.5), vec3(0, -0.15 - (sp > 1.5 ? 0.25 : 0.0), -hs * 0.5 - sn), hs * 0.55, hs * 0.38), 0.15);
  vec3 eq = vec3(abs(hq.x), hq.yz);
  if (sp < 0.5) head = smin(head, sdEll(eq - vec3(0.5, 0.0, 0.2), vec3(0.14, 0.5, 0.3)), 0.06);       // ears flopped down
  else if (sp < 1.5) head = smin(head, sdEll(eq - vec3(0.55, 0.05, 0.1), vec3(0.4, 0.12, 0.2)), 0.06);    // ears out
  else head = smin(head, sdCone2(eq, vec3(0.25, 0.45, 0.25), vec3(0.3, 0.95, 0.3), 0.14, 0.03), 0.05);   // ears up
  d = smin(d, head, 0.2);
  if (sp > 1.5) d = smin(d, sdEll(p - (nb + dir * nl * 0.5) - vec3(0, 0.45, 0.25), vec3(0.15, nl * 0.5, 0.35)) + 0.1 * vn3(p * 5.0), 0.15); // mane
  // tail
  vec3 tb = vec3(0, H + R * 0.25, L * 0.95);
  vec3 td = sp < 0.5 ? vec3(0, 0.6, 0.8) : sp < 1.5 ? vec3(0, -0.3, 0.3) : vec3(0, -1.0, 0.35);
  td.yz = rot2(P2.y * (sp > 1.5 ? 0.4 : 1.0)) * td.yz; td.x += P2.y * 0.6;
  if (sp > 1.5) { // a horse's tail: a thick switch of hair that hangs
    float tl = sdCone2(p, tb, tb + td * 2.4, 0.42, 0.22) - 0.12 * vn3(p * vec3(6.0, 1.2, 6.0));
    d = smin(d, tl, 0.2);
  } else d = smin(d, sdCone2(p, tb, tb + td * 1.3, 0.2, 0.08), 0.15);
  return d;
}
// a gull: P0.x wing flap (-1 down .. 1 up), P0.y fold 0..1. Facing -z.
float sdBird(vec3 p, vec4 P0, out float mat){
  mat = 3.0;
  vec3 b = p - vec3(0, 0.6, 0);
  float d = sdEll(b, vec3(0.42, 0.38, 1.1));
  d = smin(d, length(b - vec3(0, 0.3, -1.0)) - 0.3, 0.2);
  d = smin(d, sdCone2(b, vec3(0, 0.28, -1.25), vec3(0, 0.22, -1.7), 0.1, 0.02), 0.05);
  d = smin(d, sdEll(b - vec3(0, 0.05, 1.2), vec3(0.3, 0.06, 0.45)), 0.1);
  vec3 w = vec3(abs(b.x), b.yz) - vec3(0.3, 0.15, -0.15);
  float span = mix(2.6, 0.9, P0.y);
  w.xy = rot2(-P0.x * 0.7) * w.xy;
  float inner = sdEll(w - vec3(span * 0.3, 0, 0.05), vec3(span * 0.32, 0.06, 0.55));
  vec3 w2 = w - vec3(span * 0.6, 0, 0); w2.xy = rot2(-P0.x * 0.5) * w2.xy;
  float outer = sdEll(w2 - vec3(span * 0.25, 0, 0.2), vec3(span * 0.32, 0.05, 0.38));
  d = smin(d, min(inner, outer), 0.15);
  return d;
}
// a single sandcastle tower on a base
float sdCastle(vec3 p, out float mat){
  mat = 1.0;
  float d = sdTower(p * 1.25, 6.0) / 1.25;
  d = smin(d, sdCyl(p - vec3(0, 0.25, 0), 3.4, 0.35) - 0.1, 0.3);
  return d;
}

float sculpt(int kind, vec3 p, vec4 B, vec4 P0, vec4 P1, vec4 P2, out float mat){
  if (kind == 1) return sdTroy(p, mat);
  if (kind == 2) return sdHorse(p, mat);
  if (kind == 3) return sdShip(p, P0, mat);
  if (kind == 4) return sdHead(p, B.z, P0, mat);
  if (kind == 5) return sdStake(p, mat);
  if (kind == 6) return sdHouse(p, mat);
  if (kind == 7) return sdTree(p, mat);
  if (kind == 8) return sdDog(p, mat);
  if (kind == 9) return sdPerson(p, P0, P1, P2, B.z, mat);
  if (kind == 10) return sdBeast(p, P0, P1, P2, B.z, mat);
  if (kind == 11) return sdBird(p, P0, mat);
  if (kind == 12) return sdCastle(p, mat);
  mat = 3.0; return 1e5;
}
`;
export const KIND = { troy: 1, horse: 2, ship: 3, head: 4, stake: 5, house: 6, tree: 7, dog: 8, person: 9, beast: 10, bird: 11, castle: 12 };
export const HEIGHT = { troy: 10.8, horse: 14.5, ship: 14.0, head: 17.0, stake: 27, house: 6.0, tree: 11.0, dog: 5.6, person: 6.4, beast: 7.5, bird: 1.4, castle: 9.6 };
export const RADIUS = { troy: 25, horse: 11, ship: 12, head: 12, stake: 14, house: 5, tree: 7, dog: 4, person: 3, beast: 5, bird: 3.2, castle: 4.5 };
