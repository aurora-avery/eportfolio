// The bronze coat of arms over each gate: a quartered shield with an H at its heart,
// under a knight's helm, with leaves curling out on both sides and a ribbon below.

import * as THREE from 'three';
import { mergeGeometries } from '../vendor/BufferGeometryUtils.js';
import { at, ball, lathe, plain, sheet } from './armour.js';

const { PI, sin, cos, abs } = Math;

const shapeOf = points => {
  const shape = new THREE.Shape();
  points.forEach(([x, y], i) => shape[i ? 'lineTo' : 'moveTo'](x, y));
  return shape;
};
const raised = (points, depth, bevel = 0.02) =>
  plain(new THREE.ExtrudeGeometry(shapeOf(points), { depth, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 2 }));

const outline = k => {
  const right = [[0, 0.62], [0.2, 0.66], [0.42, 0.62], [0.66, 0.74], [0.62, 0.45], [0.66, 0.2], [0.6, -0.12], [0.44, -0.42], [0.2, -0.68], [0, -0.86]];
  return [...right, ...right.slice(1, -1).reverse().map(([x, y]) => [-x, y])].map(([x, y]) => [x * k, y * k]);
};

// A leaf of metal that narrows as it curls up, from (x, y) at `turn`.
function leaf(side, x, y, long, wide, turn, curl) {
  const spine = [[x, y]];
  for (let i = 0, a = turn; i < 26; i++) {
    a += curl * 0.8 * (0.1 + (i / 26) ** 2 * 3) / 26;
    const step = long / 26;
    spine.push([spine[i][0] + cos(a) * step, spine[i][1] + sin(a) * step]);
  }
  return sheet((u, v) => {
    const i = Math.round(u * 26), [px, py] = spine[i], [ax, ay] = spine[Math.max(0, i - 1)], [bx, by] = spine[Math.min(26, i + 1)];
    const l = Math.hypot(bx - ax, by - ay), nx = -(by - ay) / l, ny = (bx - ax) / l;
    const w = wide * (0.35 + 0.65 * sin(PI * Math.min(1, u * 0.9 + 0.12))) * (1 - 0.75 * u ** 2) * (1 + 0.2 * cos(u * PI * 7)) * 1.5, k = (v - 0.5) * 2;
    return [side * (px + nx * w * k), py + ny * w * k, 0.06 + 0.13 * sin(PI * u) + 0.07 * (1 - k * k) - 0.03 * (abs(k) < 0.15)];
  }, 26, 8, (u, v) => 0.55 + 0.6 * (1 - abs(v - 0.5) * 2));
}

export function crest() {
  const bronze = [], gold = [];
  bronze.push(at(raised(outline(1), 0.1, 0.03), 0, 0, 0));
  gold.push(...[1, -1].flatMap(s => [at(raised([[0.03, 0.07], [0.56, 0.07], [0.56, 0.1], [0.03, 0.1]].map(([x, y]) => [x * s, y]), 0.03, 0.008), 0, 0, 0.12)]),
    at(raised([[-0.02, -0.76], [0.02, -0.76], [0.02, 0.58], [-0.02, 0.58]], 0.03, 0.008), 0, 0, 0.12));
  // The H on its own small plate.
  bronze.push(at(raised([[-0.17, -0.12], [0.17, -0.12], [0.17, 0.28], [-0.17, 0.28]], 0.05, 0.02), 0, 0, 0.13));
  const serif = (x, y) => [[x - 0.05, y], [x + 0.05, y], [x + 0.05, y + 0.025], [x - 0.05, y + 0.025]];
  gold.push(...[[[-0.095, -0.06], [-0.05, -0.06], [-0.05, 0.22], [-0.095, 0.22]], [[0.05, -0.06], [0.095, -0.06], [0.095, 0.22], [0.05, 0.22]], [[-0.06, 0.06], [0.06, 0.06], [0.06, 0.1], [-0.06, 0.1]],
    serif(-0.072, -0.075), serif(0.072, -0.075), serif(-0.072, 0.21), serif(0.072, 0.21)].map(p => at(raised(p, 0.03, 0.006), 0, 0, 0.2)));
  // One emblem to a quarter: a star, a moon, a flame and a key.
  const star = [...Array(16)].map((_, i) => { const a = i / 16 * 2 * PI, r = i % 2 ? 0.055 : 0.15; return [sin(a) * r, cos(a) * r]; });
  const moon = [...[...Array(15)].map((_, i) => { const a = -2.1 + i / 14 * 4.2; return [cos(a) * 0.14, sin(a) * 0.14]; }), ...[...Array(13)].map((_, i) => { const a = 1.75 - i / 12 * 3.5; return [cos(a) * 0.115 - 0.055, sin(a) * 0.115]; })];
  const flame = [[0, 0.17], [0.05, 0.08], [0.1, 0.1], [0.11, -0.02], [0.07, -0.12], [0, -0.15], [-0.08, -0.11], [-0.1, 0], [-0.05, 0.04], [-0.04, 0.12]];
  gold.push(at(raised(star, 0.02, 0.01), -0.38, 0.36, 0.13), at(raised(moon, 0.02, 0.01), 0.39, 0.36, 0.13), at(raised(flame, 0.02, 0.01), -0.32, -0.2, 0.13),
    at(plain(new THREE.TorusGeometry(0.05, 0.016, 8, 18)), 0.32, -0.09, 0.14), at(raised([[-0.012, -0.32], [0.012, -0.32], [0.012, -0.14], [-0.012, -0.14]], 0.02, 0.006), 0.32, 0, 0.13),
    at(raised([[0, -0.31], [0.07, -0.31], [0.07, -0.25], [0, -0.27]], 0.02, 0.006), 0.32, 0, 0.13));

  // The helm, its bars, and a small crown beneath it.
  bronze.push(at(lathe([[0.2, 0], [0.215, 0.05], [0.18, 0.1], [0.2, 0.2], [0.195, 0.3], [0.15, 0.41], [0.07, 0.48], [0, 0.5]]), 0, 0.76, 0.12));
  for (let i = -2; i <= 2; i++) gold.push(at(plain(new THREE.TorusGeometry(0.115, 0.011, 5, 14, PI)), sin(i * 0.36) * 0.1, 1.0, 0.13 + cos(i * 0.36) * 0.1, 0, i * 0.36 - PI / 2, -PI / 2));
  gold.push(at(plain(new THREE.TorusGeometry(0.205, 0.018, 6, 28)), 0, 0.82, 0.12, PI / 2));
  for (let i = -3; i <= 3; i++) gold.push(ball(0.026, sin(i * 0.45) * 0.21, 0.87, 0.12 + cos(i * 0.45) * 0.21, 8, 6));
  for (const s of [-1, 1]) {
    bronze.push(leaf(s, 0.05, 1.2, 0.62, 0.07, 1.35, -3.4), leaf(s, 0.02, 1.22, 0.42, 0.055, 1.6, -2.6),
      leaf(s, 0.2, 0.98, 0.95, 0.12, 0.55, -3.0), leaf(s, 0.2, 0.86, 0.95, 0.12, 0.0, 2.6), leaf(s, 0.6, 0.6, 0.8, 0.11, 0.2, 3.0), leaf(s, 0.62, 0.45, 0.95, 0.12, -0.5, 2.9),
      leaf(s, 0.62, 0.15, 0.9, 0.12, -0.3, -3.2), leaf(s, 0.58, -0.1, 0.95, 0.12, -0.9, 3.1), leaf(s, 0.45, -0.38, 0.75, 0.1, -0.9, 3.3));
  }
  // The ribbon, folded back at both ends.
  bronze.push(sheet((u, v) => {
    const k = (u - 0.5) * 2, a = k * 1.05;
    return [sin(a) * 1.2, -1.2 + (1 - cos(a)) * 1.25 + (v - 0.5) * 0.2, 0.2 - 0.08 * abs(k) + 0.03 * sin(k * 9)];
  }, 40, 2, (u, v) => 0.8 + 0.3 * abs(v - 0.5)));
  for (const s of [-1, 1]) bronze.push(sheet((u, v) => [s * (0.98 + u * 0.36), -0.66 + u * 0.12 + (v - 0.5) * 0.2 + (u === 1 ? abs(v - 0.5) * 0.02 : 0), 0.05 + 0.04 * sin(u * 5)], 8, 2, () => 0.6));
  return { bronze: mergeGeometries(bronze), gold: mergeGeometries(gold) };
}
