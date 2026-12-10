import { finger, sweep, pour, spread, sprinkle, soften, rect, circle } from '../sand/ops.js';
export function test() {
  const ops = [];
  ops.push(spread({ sdf: rect(20, 2, 46, 25), bb: [20, 2, 46, 25], thick: 1.3, dir: 0, poses: 12 }));
  const wave = (y, a) => Array.from({ length: 60 }, (_, k) => [22 + k * 0.38, y + a * Math.sin(k * 0.35)]);
  ops.push(finger({ pts: wave(20, 0.8), r: 0.22, poses: 20 }));
  ops.push(finger({ pts: wave(16, 1.2), r: 0.12, poses: 20 }));
  ops.push(finger({ pts: [[30, 5], [30.2, 12], [31, 14]], r: 0.35, poses: 14 }));
  ops.push(sweep({ pts: Array.from({ length: 30 }, (_, k) => [36 + 6 * Math.cos(k * 0.08), 4 + 6 * Math.sin(k * 0.08)]), r: 1.3, side: 1, poses: 14 }));
  ops.push(finger({ pts: [[40, 20], [40.01, 20]], r: 0.5, poses: 2 }));
  ops.push(pour({ pts: Array.from({ length: 40 }, (_, k) => [3 + k * 0.4, 6 + 2 * Math.sin(k * 0.3)]), w: 0.18, amt: 2.6, poses: 16 }));
  ops.push(pour({ pts: Array.from({ length: 40 }, (_, k) => [3 + k * 0.4, 12 + 1 * Math.sin(k * 0.3)]), w: 0.5, amt: 1.0, poses: 16 }));
  ops.push(spread({ sdf: circle(10, 20, 3.5), bb: [6, 16, 14, 24], thick: 0.7, poses: 8 }));
  ops.push(soften({ bb: [5, 15, 15, 25], sdf: circle(10, 20, 3.5), rad: 0.3 }));
  ops.push(sprinkle({ list: [{ x: 16, y: 20, r: 1.2, n: 400 }, { x: 16, y: 14, r: 0.8, n: 900 }] }));
  return { ops, closeups: [[33, 18, 5], [10, 7, 4]] };
}
