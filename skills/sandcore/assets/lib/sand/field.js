// The sand on the light table: thickness in mm over the glass, plus a "stir" value per texel
// that changes wherever sand was moved, so the grains there are rearranged, not slid.
// Positions are in cm; the field covers the table area that the camera sees.
export class Field {
  constructor({ w = 48, h = 27, res = 3072 } = {}) {
    this.W = w; this.Hh = h;
    this.nx = res; this.ny = Math.round(res * h / w);
    this.dx = w / res;            // cm per texel
    this.dmm = this.dx * 10;      // mm per texel
    const n = this.nx * this.ny;
    this.S = new Float32Array(n);
    this.G = new Float32Array(n);
    for (let i = 0; i < n; i++) this.G[i] = Math.random();
    this.SU = new Float32Array(n).fill(9);
    this.SS = new Float32Array(n);
    this.SL = new Float32Array(n);
    this.SR = new Float32Array(n);
    this.dirty = true;
    this._r = 12345;
  }

  rand() { this._r = (this._r * 1664525 + 1013904223) >>> 0; return this._r / 4294967296; }

  clear() { this.S.fill(0); this.dirty = true; }

  box(x0, y0, x1, y1) {
    const d = this.dx;
    return [Math.max(0, Math.floor(x0 / d)), Math.max(0, Math.floor(y0 / d)),
      Math.min(this.nx - 1, Math.ceil(x1 / d)), Math.min(this.ny - 1, Math.ceil(y1 / d))];
  }

  snap(b) {
    const [i0, j0, i1, j1] = b, w = i1 - i0 + 1, h = j1 - j0 + 1;
    const S = new Float32Array(w * h), G = new Float32Array(w * h);
    for (let j = 0; j < h; j++) {
      const s = (j0 + j) * this.nx + i0;
      S.set(this.S.subarray(s, s + w), j * w);
      G.set(this.G.subarray(s, s + w), j * w);
    }
    return { b, S, G };
  }

  restore(s) {
    const [i0, j0, i1, j1] = s.b, w = i1 - i0 + 1, h = j1 - j0 + 1;
    for (let j = 0; j < h; j++) {
      const d = (j0 + j) * this.nx + i0;
      this.S.set(s.S.subarray(j * w, (j + 1) * w), d);
      this.G.set(s.G.subarray(j * w, (j + 1) * w), d);
    }
    this.dirty = true;
  }

  /** Stamp capsules along a path into the stroke buffer (nearest centre-line wins). */
  stampPath(pts, rad, upto = Infinity) {
    const { dx, nx, SU, SS, SL, SR } = this;
    let bx0 = 1e9, by0 = 1e9, bx1 = -1, by1 = -1, L = 0;
    for (let k = 0; k < pts.length - 1; k++) {
      if (L >= upto) break;
      const ax = pts[k][0], ay = pts[k][1];
      let bx = pts[k + 1][0], by = pts[k + 1][1];
      let sl = Math.hypot(bx - ax, by - ay);
      if (sl < 1e-6) continue;
      const ra = rad[k];
      let rb = rad[k + 1];
      if (L + sl > upto) { const f = (upto - L) / sl; bx = ax + (bx - ax) * f; by = ay + (by - ay) * f; rb = ra + (rb - ra) * f; sl *= f; }
      const r = Math.max(ra, rb);
      const [i0, j0, i1, j1] = this.box(Math.min(ax, bx) - r, Math.min(ay, by) - r, Math.max(ax, bx) + r, Math.max(ay, by) + r);
      bx0 = Math.min(bx0, i0); by0 = Math.min(by0, j0); bx1 = Math.max(bx1, i1); by1 = Math.max(by1, j1);
      const ex = bx - ax, ey = by - ay, ee = ex * ex + ey * ey;
      for (let j = j0; j <= j1; j++) {
        const py = (j + 0.5) * dx;
        for (let i = i0; i <= i1; i++) {
          const px = (i + 0.5) * dx;
          const qx = px - ax, qy = py - ay;
          let t = (qx * ex + qy * ey) / ee; t = t < 0 ? 0 : t > 1 ? 1 : t;
          const cx = qx - ex * t, cy = qy - ey * t;
          const rr = ra + (rb - ra) * t;
          const u = Math.sqrt(cx * cx + cy * cy) / rr;
          const idx = j * nx + i;
          if (u < 1 && u < SU[idx]) {
            SU[idx] = u; SS[idx] = (ex * qy - ey * qx) >= 0 ? 1 : -1; SL[idx] = L + t * sl; SR[idx] = rr;
          }
        }
      }
      L += sl;
    }
    return bx1 < 0 ? null : [bx0, by0, bx1, by1];
  }

  /** Visit stroke texels; clear the buffer only when `clear` is true (last pass). */
  eachStroke(b, fn, clear = true) {
    if (!b) return;
    const { dx, nx, SU, SS, SL, SR } = this;
    for (let j = b[1]; j <= b[3]; j++) {
      const y = (j + 0.5) * dx;
      for (let i = b[0]; i <= b[2]; i++) {
        const idx = j * nx + i;
        if (SU[idx] < 1) { fn(idx, SU[idx] * SS[idx], SL[idx], SR[idx], (i + 0.5) * dx, y); if (clear) SU[idx] = 9; }
      }
    }
    this.dirty = true;
  }

  eachBox(bb, fn) {
    const b = this.box(...bb), { dx, nx } = this;
    for (let j = b[1]; j <= b[3]; j++) { const y = (j + 0.5) * dx; for (let i = b[0]; i <= b[2]; i++) fn(j * nx + i, (i + 0.5) * dx, y); }
    this.dirty = true;
  }

  /** Let steep sand slump to its angle of repose, inside a cm box. */
  relax(bb, iters = 3) {
    const b = this.box(bb[0] - 0.2, bb[1] - 0.2, bb[2] + 0.2, bb[3] + 0.2);
    const { nx, S } = this, thr = 0.62 * this.dmm;   // max height step per texel (mm) ~ 32 degrees
    for (let it = 0; it < iters; it++) {
      for (let j = Math.max(1, b[1]); j <= Math.min(this.ny - 2, b[3]); j++) {
        for (let i = Math.max(1, b[0]); i <= Math.min(nx - 2, b[2]); i++) {
          const k = j * nx + i, s = S[k];
          if (s < thr) continue;
          const ns = [k - 1, k + 1, k - nx, k + nx];
          for (const q of ns) {
            const d = S[k] - S[q];
            if (d > thr) { const m = (d - thr) * 0.22; S[k] -= m; S[q] += m; this.G[q] = this.rand(); }
          }
        }
      }
    }
    this.dirty = true;
  }

  sAt(x, y) {
    const i = Math.min(this.nx - 1, Math.max(0, Math.floor(x / this.dx)));
    const j = Math.min(this.ny - 1, Math.max(0, Math.floor(y / this.dx)));
    return this.S[j * this.nx + i];
  }
}
