// Sand types. Real sand is a mix of grains of different minerals and colours; craft sand is
// dyed grains that still vary a little. Each type lists up to six grain kinds with the share of
// grains each makes up, a grain size, and how much the grains sparkle.
// Colours are sRGB 0..1; the table is uploaded as linear values.
export const SANDS = [
  { name: 'beach', size: 0.3, sparkle: 0.5, grains: [[[0.80, 0.66, 0.45], 0.6], [[0.93, 0.88, 0.78], 0.16], [[0.70, 0.50, 0.31], 0.12], [[0.26, 0.24, 0.23], 0.06], [[0.96, 0.86, 0.82], 0.06]] },
  { name: 'desert', size: 0.22, sparkle: 0.25, grains: [[[0.77, 0.43, 0.24], 0.62], [[0.86, 0.57, 0.33], 0.2], [[0.45, 0.24, 0.14], 0.08], [[0.92, 0.77, 0.6], 0.07], [[0.25, 0.18, 0.14], 0.03]] },
  { name: 'coral', size: 0.42, sparkle: 0.3, grains: [[[0.95, 0.93, 0.88], 0.6], [[0.9, 0.85, 0.74], 0.22], [[0.96, 0.8, 0.78], 0.1], [[0.62, 0.62, 0.6], 0.05], [[0.8, 0.7, 0.55], 0.03]] },
  { name: 'volcanic', size: 0.36, sparkle: 1.0, grains: [[[0.08, 0.08, 0.09], 0.6], [[0.2, 0.2, 0.21], 0.24], [[0.3, 0.34, 0.16], 0.08], [[0.5, 0.5, 0.55], 0.06], [[0.45, 0.3, 0.2], 0.02]] },
  { name: 'silica', size: 0.24, sparkle: 0.9, grains: [[[0.95, 0.94, 0.9], 0.7], [[0.88, 0.86, 0.8], 0.2], [[0.99, 0.98, 0.96], 0.08], [[0.6, 0.58, 0.55], 0.02]] },
  { name: 'red', size: 0.26, sparkle: 0.2, dyed: true, grains: [[[0.78, 0.1, 0.08], 0.72], [[0.88, 0.2, 0.14], 0.16], [[0.6, 0.06, 0.06], 0.1], [[0.95, 0.9, 0.85], 0.02]] },
  { name: 'orange', size: 0.26, sparkle: 0.2, dyed: true, grains: [[[0.95, 0.42, 0.06], 0.72], [[1.0, 0.55, 0.15], 0.16], [[0.8, 0.32, 0.04], 0.1], [[0.95, 0.9, 0.85], 0.02]] },
  { name: 'yellow', size: 0.26, sparkle: 0.2, dyed: true, grains: [[[0.98, 0.8, 0.12], 0.72], [[1.0, 0.88, 0.3], 0.16], [[0.85, 0.66, 0.08], 0.1], [[0.95, 0.9, 0.85], 0.02]] },
  { name: 'green', size: 0.26, sparkle: 0.2, dyed: true, grains: [[[0.18, 0.55, 0.2], 0.72], [[0.3, 0.66, 0.28], 0.16], [[0.1, 0.4, 0.14], 0.1], [[0.95, 0.9, 0.85], 0.02]] },
  { name: 'turquoise', size: 0.26, sparkle: 0.2, dyed: true, grains: [[[0.1, 0.66, 0.68], 0.72], [[0.25, 0.76, 0.76], 0.16], [[0.06, 0.5, 0.55], 0.1], [[0.95, 0.9, 0.85], 0.02]] },
  { name: 'blue', size: 0.26, sparkle: 0.2, dyed: true, grains: [[[0.14, 0.36, 0.82], 0.72], [[0.26, 0.48, 0.9], 0.16], [[0.08, 0.24, 0.66], 0.1], [[0.95, 0.9, 0.85], 0.02]] },
  { name: 'navy', size: 0.26, sparkle: 0.2, dyed: true, grains: [[[0.08, 0.12, 0.36], 0.72], [[0.14, 0.2, 0.46], 0.16], [[0.05, 0.07, 0.24], 0.1], [[0.9, 0.9, 0.9], 0.02]] },
  { name: 'purple', size: 0.26, sparkle: 0.2, dyed: true, grains: [[[0.42, 0.16, 0.6], 0.72], [[0.52, 0.26, 0.7], 0.16], [[0.3, 0.1, 0.46], 0.1], [[0.95, 0.9, 0.85], 0.02]] },
  { name: 'pink', size: 0.26, sparkle: 0.2, dyed: true, grains: [[[0.95, 0.45, 0.62], 0.72], [[1.0, 0.58, 0.72], 0.16], [[0.82, 0.32, 0.5], 0.1], [[0.95, 0.9, 0.85], 0.02]] },
  { name: 'black', size: 0.26, sparkle: 0.3, dyed: true, grains: [[[0.05, 0.05, 0.05], 0.75], [[0.12, 0.12, 0.12], 0.17], [[0.02, 0.02, 0.02], 0.08]] },
  { name: 'swept', size: 0.26, sparkle: 0.25, dyed: true, grains: [[[0.05, 0.05, 0.06], 0.3], [[0.78, 0.1, 0.08], 0.17], [[0.98, 0.8, 0.12], 0.14], [[0.14, 0.36, 0.82], 0.15], [[0.18, 0.55, 0.2], 0.1], [[0.42, 0.16, 0.6], 0.14]] },
  { name: 'white', size: 0.26, sparkle: 0.4, dyed: true, grains: [[[0.96, 0.95, 0.93], 0.75], [[0.9, 0.89, 0.86], 0.17], [[1.0, 1.0, 1.0], 0.08]] },
];
export const SAND_ID = Object.fromEntries(SANDS.map((s, i) => [s.name, i]));
export const NSANDS = SANDS.length;

/** A sand spec: a name, an index, or { a, b, mix } (grains of a and b mixed; mix = share of b). */
export function sandSpec(s) {
  if (s == null) return null;
  if (typeof s === 'string') return { a: SAND_ID[s], b: SAND_ID[s], mix: 0 };
  if (typeof s === 'number') return { a: s, b: s, mix: 0 };
  const a = typeof s.a === 'string' ? SAND_ID[s.a] : s.a, b = s.b == null ? a : typeof s.b === 'string' ? SAND_ID[s.b] : s.b;
  return { a, b, mix: s.mix ?? 0 };
}

const lin = (c) => c.map((v) => Math.pow(v, 2.2));
/** The type table as a float RGBA texture, 8 texels a row, one row per sand:
 *  0: mean colour (linear), size mm | 1..6: grain colour (linear), cumulative share | 7: sparkle, dyed */
export function sandTable() {
  const W = 8, data = new Float32Array(W * NSANDS * 4);
  SANDS.forEach((s, r) => {
    const tot = s.grains.reduce((a, g) => a + g[1], 0);
    let cum = 0; const mean = [0, 0, 0];
    s.grains.forEach(([c, f], k) => {
      cum += f / tot; const l = lin(c);
      for (let q = 0; q < 3; q++) mean[q] += (l[q] * f) / tot;
      data.set([...l, k === s.grains.length - 1 ? 1.0001 : cum], (r * W + 1 + k) * 4);
    });
    for (let k = s.grains.length; k < 6; k++) data.set([0, 0, 0, 2], (r * W + 1 + k) * 4);
    data.set([...mean, s.size], (r * W) * 4);
    data.set([s.sparkle, s.dyed ? 1 : 0, 0, 0], (r * W + 7) * 4);
  });
  return { data, width: W, height: NSANDS };
}
/** Mean sRGB 0..255 colour of a sand (for particles and previews). */
export function sandMean(name) {
  const s = SANDS[typeof name === 'string' ? SAND_ID[name] : name];
  const tot = s.grains.reduce((a, g) => a + g[1], 0), m = [0, 0, 0];
  for (const [c, f] of s.grains) for (let q = 0; q < 3; q++) m[q] += (Math.pow(c[q], 2.2) * f) / tot;
  return m; // linear
}
