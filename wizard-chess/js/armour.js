// The suits of armour that guard the walls: overlapping steel plates with engraved
// borders, each plate a curved sheet worked out from a few measured cross-sections.
//
// A suit is 1.85 tall, stands at y = 0 and faces +z. A cross-section ("ring") is
// [height, half width, depth in front, depth behind].

import * as THREE from 'three';
import { mergeGeometries } from '../vendor/BufferGeometryUtils.js';

const { PI, sin, cos, abs, min, max } = Math;
const V = (x, y, z) => new THREE.Vector3(x, y, z);

// ---------- sheets ----------

let detail = 1; // 1 up close; less for a suit seen from across the room
export function drawn(howFine, make) { // make something with more or less detail
  detail = howFine;
  make();
  detail = 1;
}
const some = (n, least) => Math.max(least, Math.round(n * detail));

// f(u, v) gives a point, shade(u, v) how light it is, uv(u, v) where the engraving lies.
export function sheet(f, nu, nv, shade = () => 1, uv) {
  if (detail < 1 && nu > 8) nu = some(nu, 8);
  const p = [], c = [], t = [], index = [];
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
    const q = f(i / nu, j / nv), s = shade(i / nu, j / nv);
    p.push(...q);
    c.push(s, s, s);
    t.push(...(uv ? uv(i / nu, j / nv) : [(q[0] + q[2] * 0.7) * 2, q[1] * 2]));
    if (i < nu && j < nv) {
      const a = j * (nu + 1) + i, b = a + nu + 1;
      index.push(a, b, a + 1, b, b + 1, a + 1);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(t, 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

// One of three.js's own shapes, made ready to join the sheets.
export function plain(g, shade = 1) {
  if (!g.index) g.setIndex([...Array(g.attributes.position.count).keys()]);
  g.setAttribute('color', new THREE.Float32BufferAttribute(new Array(g.attributes.position.count * 3).fill(shade), 3));
  return g;
}
export const at = (g, x, y, z, rx = 0, ry = 0, rz = 0) => g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz)).setPosition(x, y, z));
export const ball = (r, x, y, z, w = 10, h = 7) => at(plain(new THREE.SphereGeometry(r, some(w, 5), some(h, 3))), x, y, z);
export const lathe = (pairs, n = 24) => plain(new THREE.LatheGeometry(pairs.map(([r, y]) => new THREE.Vector2(r, y)), some(n, 8)));
export const between = (a, b, r1, r2 = r1, n = 10) => {
  const g = plain(new THREE.CylinderGeometry(r2, r1, a.distanceTo(b), some(n, 5), 1, detail < 1));
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), b.clone().sub(a).normalize()));
  return at(g, ...a.clone().add(b).multiplyScalar(0.5).toArray());
};

// The cross-section at any height, by a smooth curve through the measured ones.
function section(rings, y) {
  let i = 0;
  while (i < rings.length - 2 && y < rings[i + 1][0]) i++;
  const k = n => rings[max(0, min(rings.length - 1, n))], a = k(i), b = k(i + 1);
  const t = max(0, min(1, (y - a[0]) / (b[0] - a[0])));
  return [1, 2, 3].map(n => {
    const m0 = (b[n] - k(i - 1)[n]) / 2, m1 = (k(i + 2)[n] - a[n]) / 2, t2 = t * t, t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * a[n] + (t3 - 2 * t2 + t) * m0 + (3 * t2 - 2 * t3) * b[n] + (t3 - t2) * m1;
  });
}
// A point on a plate: `angle` 0 is the front, `out` how far it is lifted off.
function on(rings, angle, y, out = 0, ridge = 0) {
  const [w, front, back] = section(rings, y), crest = max(0, 1 - abs(angle) / 0.5);
  return [(w + out) * sin(angle), y, ((cos(angle) > 0 ? front : back) + out) * cos(angle) + ridge * crest * crest];
}

// A plate from rings (listed from the top down), its edges rolled over.
//   arc: from which angle to which      out: how far it lies above what is beneath
//   top, foot: an angle's own offset to the edge      lip: how thick the rolled edge is
function plate(rings, { from = rings[0][0], to = rings.at(-1)[0], arc = [-PI, PI], out = 0, flare = 0, ridge = 0, top = () => 0, foot = () => 0, lip = 0.004, n = 36, m = 8, dent = () => 0 } = {}) {
  const roll = detail < 1 ? [[0.9, 0.6], [0, -0.6]] : [[-1.2, 1.6], [0.6, 1.1], [1.1, 0.2], [0.7, -0.3], [0, 0]]; // out and along, in lips
  if (detail < 1) m = Math.ceil(m / 2);
  const rows = [...roll.map(r => [0, r]), ...Array.from({ length: m - 1 }, (_, i) => [(i + 1) / m, null]), ...roll.toReversed().map(r => [1, r])];
  return sheet((u, v) => {
    const [t, r] = rows[Math.round(v * (rows.length - 1))], a = arc[0] + (arc[1] - arc[0]) * u;
    const y0 = from + top(a), y1 = to + foot(a), y = y0 + (y1 - y0) * t, q = on(rings, a, y, out + flare * t * t + dent(a, t) + (r ? r[0] * lip : 0), ridge);
    if (r) q[1] += (t ? 1 : -1) * r[1] * lip;
    return q;
  }, n, rows.length - 1, (u, v) => {
    const [t, r] = rows[Math.round(v * (rows.length - 1))];
    return r && r[0] > 0.5 ? 1.25 : 0.62 + 0.38 * min(1, t * 4) - 0.12 * max(0, t * 5 - 4);
  });
}
// Narrow plates one over another, like the tail of a lobster.
const lames = (rings, count, opts = {}) => {
  const top = opts.from ?? rings[0][0], step = ((opts.to ?? rings.at(-1)[0]) - top) / count;
  return Array.from({ length: count }, (_, i) => plate(rings, { m: 3, lip: 0.003, ...opts, from: top + step * i, to: top + step * (i + 1.22), out: (opts.out ?? 0) + (opts.grow ?? -0.0025) * i, flare: 0.007 }));
};

// Engraved borders. Along the plate from side to side, or up and down it.
const TILE = 0.17;
export const hem = (rings, y, high, { arc = [-PI, PI], out = 0.003, ridge = 0, edge = () => 0, n = 36 } = {}) => {
  const long = Math.round(section(rings, y)[0] * abs(arc[1] - arc[0]) / TILE) || 1;
  return sheet((u, v) => { const a = arc[0] + (arc[1] - arc[0]) * u; return on(rings, a, y + edge(a) - high * (v - 0.5), out + 0.004 * sin(v * PI), ridge); },
    n, 3, () => 1, (u, v) => [u * long, v]);
};
export const stripe = (rings, angle, wide, from, to, { out = 0.003, ridge = 0, lean = 0 } = {}) => {
  const long = Math.round(abs(from - to) / TILE) || 1;
  return sheet((u, v) => {
    const y = from + (to - from) * u, w = wide / section(rings, y)[0];
    return on(rings, angle * (1 + lean * (1 - u)) + (v - 0.5) * w, y, out + 0.004 * sin(v * PI), ridge);
  }, 18, 4, () => 1, (u, v) => [u * long, v]);
};

// Limbs are made hanging straight down from 0 to -length, then swung into place.
// `front` is roughly where the limb's front should face.
export function swing(parts, a, b, front) {
  const y = a.clone().sub(b).normalize(), x = y.clone().cross(front).normalize(), z = x.clone().cross(y);
  const m = new THREE.Matrix4().makeBasis(x, y, z).setPosition(a);
  parts.forEach(g => g.applyMatrix4(m));
  return parts;
}

// A scalloped fan, such as guards the side of a knee or an elbow. Faces +x.
const fan = (r, side, x, y, z) => at(sheet((u, v) => {
  const a = u * 2 * PI, k = v * r * (1 + 0.1 * abs(cos(a * 3)));
  return [side * (0.012 * cos(v * PI / 2) + 0.004 * v * abs(cos(a * 3))), sin(a) * k * 1.15, cos(a) * k];
}, 36, 5, (u, v) => 0.7 + v * 0.5), x, y, z);

// ---------- the parts ----------

function leg(s, add) {
  const hip = V(s * 0.095, 0.93, 0), knee = V(s * 0.13, 0.52, 0.03), ankle = V(s * 0.145, 0.1, -0.015);
  add('mail', between(hip, knee, 0.07, 0.05), between(knee, ankle, 0.046, 0.034));
  legPlates(s, hip, knee, ankle, V(s * 0.3, 0, 1), s * 0.3, add);
}
export function legPlates(s, hip, knee, ankle, ahead, turn, add) {
  const thigh = hip.distanceTo(knee), shin = knee.distanceTo(ankle), f = shin / 0.42;
  const cuisse = [[0, 0.088, 0.094, 0.085], [-0.39 * thigh, 0.09, 0.098, 0.086], [-0.71 * thigh, 0.074, 0.084, 0.07], [-thigh, 0.06, 0.066, 0.056]];
  add('steel', ...swing([plate(cuisse, { to: -thigh + 0.07, ridge: 0.008 })], hip, knee, ahead));
  add('etched', ...swing([hem(cuisse, -thigh + 0.084, 0.022, { ridge: 0.008 })], hip, knee, ahead));

  const greave = [[0, 0.056, 0.06, 0.05], [-0.1 * f, 0.06, 0.058, 0.07], [-0.2 * f, 0.054, 0.052, 0.064], [-0.33 * f, 0.04, 0.044, 0.042], [-shin, 0.046, 0.052, 0.046]];
  add('steel', ...swing([plate(greave, { from: -0.05, ridge: 0.012, m: 14 })], knee, ankle, ahead));
  add('etched', ...swing([hem(greave, -0.075, 0.03, { ridge: 0.012 })], knee, ankle, ahead));

  // The knee: a domed cap with a fan on its outer side, on narrow plates that let it bend.
  const cop = [[0.075, 0.056, 0.064, 0.05], [0.03, 0.068, 0.088, 0.056], [0, 0.071, 0.098, 0.058], [-0.03, 0.068, 0.088, 0.056], [-0.075, 0.054, 0.06, 0.05]];
  const low = knee.clone().add(ankle).sub(hip);
  add('steel', ...swing([plate(cop, { arc: [-2, 2], ridge: 0.014, from: 0.045, to: -0.045 }), ...lames(cop, 2, { arc: [-1.9, 1.9], from: 0.095, to: 0.035, out: 0.003 }), ...lames(cop, 2, { arc: [-1.9, 1.9], from: -0.035, to: -0.09, out: -0.001 }),
    fan(0.062, s, s * 0.072, 0, 0.012)], knee, low, ahead));
  add('etched', ...swing([hem(cop, 0.044, 0.018, { arc: [-1.9, 1.9], out: 0.004, ridge: 0.012 }), hem(cop, -0.044, 0.018, { arc: [-1.9, 1.9], out: 0.004, ridge: 0.012 })], knee, low, ahead));
  add('brass', ...swing([ball(0.011, s * 0.086, 0, 0.012)], knee, low, ahead));

  // The shoe: eight plates down to a rounded toe, and a cup round the heel.
  const shoe = [];
  const across = (k, a, lift) => { // k: 0 at the ankle, 1 at the toe
    const w = (0.043 + 0.012 * sin(PI * min(1, k * 1.25))) * (k > 0.8 ? Math.sqrt(max(0, 1 - ((k - 0.8) / 0.2) ** 2)) * 0.8 + 0.2 * (1 - (k - 0.8) / 0.2) : 1);
    const h = 0.03 + 0.075 * (1 - k) ** 1.6;
    return [-cos(a) * (w + lift), (k > 0.93 ? h * (1 - ((k - 0.93) / 0.07) ** 2 * 0.8) : h) * sin(a) ** 0.75 + lift * sin(a), -0.045 + k * 0.29];
  };
  for (let i = 0; i < 8; i++) {
    const a = i / 8, b = min(1, (i + 1.2) / 8);
    shoe.push(sheet((u, v) => across(a + (b - a) * min(1, v), max(0.0001, u * PI * 0.9999), 0.0045 * (i < 7 ? v : 1 - v) + (v === 1 && i < 7 ? 0.002 : 0)), 20, 4, (u, v) => 0.6 + 0.5 * v));
  }
  shoe.push(plate([[0.115, 0.043, 0.02, 0.05], [0.05, 0.046, 0.02, 0.06], [0, 0.043, 0.02, 0.056]], { arc: [1.2, 2 * PI - 1.2], n: 20, m: 4, lip: 0.003 }));
  add('steel', ...shoe.map(g => at(g, ankle.x, ankle.y - 0.1, ankle.z + 0.02, 0, turn)));
}

const BODY = [[1.45, 0.075, 0.07, 0.07], [1.4, 0.13, 0.1, 0.098], [1.31, 0.17, 0.142, 0.125], [1.2, 0.176, 0.168, 0.128], [1.1, 0.155, 0.156, 0.112], [1.03, 0.137, 0.126, 0.102], [0.985, 0.146, 0.13, 0.11]];
const HIPS = [[1.02, 0.14, 0.128, 0.108], [0.96, 0.17, 0.145, 0.135], [0.86, 0.205, 0.172, 0.165], [0.7, 0.215, 0.185, 0.175]];

export function cuirass(add) {
  add('steel', plate(BODY, { from: 1.43, n: 72, m: 18, ridge: 0.016, dent: (a, t) => abs(a) < 1.2 ? 0.0025 * abs(cos(a * 7)) * t : 0 }),
    // A second plate rising to a point over the belly.
    plate(BODY, { from: 1.1, to: 0.995, arc: [-1.5, 1.5], out: 0.007, ridge: 0.016, top: a => 0.11 * max(0, 1 - abs(a) / 0.75) ** 1.4 - 0.02, n: 48 }));
  add('etched', stripe(BODY, 0, 0.05, 1.4, 1.02, { out: 0.009, ridge: 0.014 }),
    ...[-1, 1].flatMap(s => [stripe(BODY, s * 0.72, 0.036, 1.385, 1.02, { lean: 0.35, out: 0.008 })]),
    hem(BODY, 1.402, 0.032, { out: 0.006 }));

  for (let i = -5; i <= 5; i++) if (i) add('brass', ball(0.0055, ...on(BODY, i * 0.27, 1.028, 0.012), 6, 4));
}

function throat(add) {
  const throat = [[1.56, 0.074, 0.08, 0.074], [1.5, 0.076, 0.082, 0.078], [1.45, 0.1, 0.1, 0.095], [1.405, 0.15, 0.128, 0.118]];
  add('steel', ...lames(throat, 3, { out: 0.006, grow: 0.002, to: 1.412 }));
  add('etched', hem(throat, 1.413, 0.026, { out: 0.017 }));

}

export function hips(add, thighs = true) {
  // Hoops round the hips, then a skirt of chain mail, and a layered plate over each thigh.
  add('steel', ...lames(HIPS, 3, { from: 1.012, to: 0.9, out: 0.006, grow: 0.002, foot: a => -0.012 * max(0, cos(a)) }));
  add('mail', sheet((u, v) => { const a = u * 2 * PI; return on(HIPS, a, 0.93 - v * 0.2, -0.012 + 0.006 * v * cos(a * 11)); }, 72, 6));
  for (const s of thighs ? [-1, 1] : []) {
    const arc = s > 0 ? [0.12, 1.75] : [-1.75, -0.12], shape = a => -0.045 * sin(PI * (abs(a) - 0.12) / 1.63) + 0.012;
    add('steel', ...lames(HIPS, 5, { arc, from: 0.9, to: 0.7, out: 0.014, grow: 0.0035, foot: shape, top: a => shape(a) * 0.6, n: 24 }));
    add('etched', hem(HIPS, 0.668, 0.024, { arc, out: 0.04, edge: shape, n: 24 }), stripe(HIPS, s * 0.2, 0.026, 0.89, 0.685, { out: 0.034 }));
    for (const a of [0.45, 0.95]) { // the straps that hold it
      add('leather', stripe(HIPS, s * a, 0.024, 0.965, 0.875, { out: 0.021 }));
      add('brass', at(plain(new THREE.TorusGeometry(0.015, 0.0035, 5, 4)), ...on(HIPS, s * a, 0.915, 0.03), 0, s * a, PI / 4));
    }
  }
  add('leather', plate(HIPS, { from: 1.008, to: 0.982, out: 0.017, lip: 0.002, m: 2 }));
  add('brass', at(plain(new THREE.TorusGeometry(0.02, 0.005, 6, 4)), 0, 0.994, 0.158, 0, 0, PI / 4));
}

const SKULL = [[1.835, 0.012, 0.014, 0.014], [1.825, 0.04, 0.045, 0.05], [1.79, 0.075, 0.084, 0.092], [1.735, 0.094, 0.108, 0.114], [1.67, 0.098, 0.12, 0.12], [1.6, 0.088, 0.112, 0.11], [1.545, 0.079, 0.094, 0.096]];

export function helm(add, crested = true) {
  const face = [[1.7, 0.1, 0.124, 0.12], [1.66, 0.102, 0.138, 0.12], [1.61, 0.096, 0.136, 0.115], [1.55, 0.082, 0.108, 0.1]];
  add('dark', plate(SKULL, { from: 1.72, to: 1.62, arc: [-1.5, 1.5], out: 0.002, m: 2 })); // what shows through the slits
  add('steel', plate(SKULL, { from: 1.832, to: 1.552, m: 18, n: 44, arc: [1.45, 2 * PI - 1.45] }), plate(SKULL, { from: 1.832, to: 1.712, m: 9, arc: [-1.5, 1.5] }),
    plate(SKULL, { from: 1.752, to: 1.713, arc: [-1.65, 1.65], out: 0.009, m: 3, foot: a => -0.008 * max(0, 1 - abs(a) / 0.4) }),   // brow
    plate(face, { from: 1.692, to: 1.562, arc: [-1.6, 1.6], out: 0.006, ridge: 0.026, m: 10, n: 44 }),                             // visor
    plate(face, { from: 1.59, to: 1.545, arc: [-1.9, 1.9], out: 0.001, ridge: 0.01, m: 3 }));                                      // chin
  // Slots to breathe through, either side of the engraved strip.
  for (const s of [-1, 1]) for (let i = 0; i < 5; i++) for (const y of [1.655, 1.615]) {
    const a = s * (0.3 + i * 0.13);
    add('dark', sheet((u, v) => on(face, a + (u - 0.5) * 0.045, y + (0.5 - v) * 0.027 * sin(PI * (0.15 + 0.7 * u)), 0.0072, 0.026), 2, 2, () => 1));
  }
  add('etched', stripe(face, 0, 0.036, 1.69, 1.566, { out: 0.008, ridge: 0.026 }), stripe(face, 1.2, 0.03, 1.688, 1.572, { out: 0.008 }), stripe(face, -1.2, 0.03, 1.688, 1.572, { out: 0.008 }),
    hem(SKULL, 1.553, 0.026, { out: 0.013 }), hem(SKULL, 1.746, 0.016, { arc: [-1.6, 1.6], out: 0.012 }));
  // A tall comb from brow to nape.
  const comb = high => (u, v) => {
    const a = 0.45 + u * 2.25, across = (v - 0.5) * 2, r = 1 + (high * sin(PI * min(1, 0.1 + u * 0.88)) ** 0.6 * (1 - abs(across) ** 1.6) - 0.004) / 0.125;
    return [across * 0.012, 1.702 + sin(a) * 0.131 * r, cos(a) * 0.117 * r];
  };
  if (crested) add('steel', sheet(comb(0.05), 24, 8, (u, v) => 0.7 + 0.6 * (1 - abs(v - 0.5) * 2)));
  for (const s of [-1, 1]) {
    add('steel', at(lathe([[0, 0.012], [0.012, 0.012], [0.016, 0.006], [0.026, 0.005], [0.028, 0]], 20), s * 0.105, 1.688, 0.012, 0, 0, -s * PI / 2));
    add('brass', ball(0.008, s * 0.118, 1.688, 0.012));
  }
}

// `reach` is what the hand holds: the point, which way the fingers lead, and the back of the hand.
function arm(s, elbow, wrist, reach, add) {
  const shoulder = V(s * 0.192, 1.362, -0.005), out = V(s, 0, 0.15);
  add('mail', ball(0.075, ...shoulder.toArray()), between(shoulder, elbow, 0.05, 0.042), between(elbow, wrist, 0.042, 0.03));

  const fore = V(0, 0, 1), drop = V(shoulder.x + (elbow.x - shoulder.x) * 0.7, elbow.y, shoulder.z + (elbow.z - shoulder.z) * 0.4);
  shoulderCap(s, shoulder, drop, add);
  armPlates(s, shoulder, elbow, wrist, reach[1], reach[2], out, add);
}

// The shoulder: a broad cap that wraps over the chest, and four plates running down the arm.
export function shoulderCap(s, shoulder, drop, add) {
  const cap = [[0.085, 0.016, 0.016, 0.016], [0.078, 0.062, 0.064, 0.062], [0.045, 0.102, 0.114, 0.108], [0, 0.116, 0.142, 0.13], [-0.045, 0.113, 0.146, 0.13], [-0.1, 0.09, 0.1, 0.096], [-0.2, 0.066, 0.068, 0.068]];
  const wrap = [s * PI / 2 - 2.15, s * PI / 2 + 2.15], fore = V(0, 0, 1);
  const breast = a => -0.035 * max(0, cos(a));
  add('steel', ...swing([plate(cap, { from: 0.084, to: -0.045, arc: wrap, foot: breast, m: 12, n: 44 }), ...lames(cap, 4, { from: -0.035, to: -0.155, arc: wrap, out: -0.002 })], shoulder, drop, fore));
  add('etched', ...swing([hem(cap, -0.038, 0.026, { arc: wrap, edge: breast, out: 0.004 }), hem(cap, 0.036, 0.02, { arc: wrap, out: 0.002 })], shoulder, drop, fore));

}

// `lead` is which way the fingers go, `back` where the back of the hand faces, `out` away from the body.
export function armPlates(s, shoulder, elbow, wrist, lead, back, out, add) {
  const L = shoulder.distanceTo(elbow), upper = [[0, 0.06, 0.06, 0.06], [-0.55 * L, 0.056, 0.058, 0.056], [-L, 0.046, 0.048, 0.048]];
  add('steel', ...swing([plate(upper, { from: -0.42 * L, to: -L + 0.03, n: 26 })], shoulder, elbow, back));

  const bend = elbow.clone().sub(shoulder.clone().add(wrist).multiplyScalar(0.5)).normalize(), across = elbow.clone().add(wrist.clone().sub(shoulder));
  const cop = [[0.06, 0.044, 0.048, 0.04], [0.025, 0.055, 0.068, 0.045], [0, 0.058, 0.076, 0.046], [-0.025, 0.055, 0.068, 0.045], [-0.06, 0.042, 0.046, 0.04]];
  const flank = bend.clone().cross(across.clone().sub(elbow)).dot(out) > 0 ? 1 : -1;
  add('steel', ...swing([plate(cop, { arc: [-2, 2], ridge: 0.012, n: 26 }), fan(0.046, flank, flank * 0.058, 0, 0.005), fan(0.036, -flank, -flank * 0.056, 0, 0.005)], elbow, across, bend));
  add('etched', ...swing([hem(cop, 0.05, 0.014, { arc: [-1.9, 1.9], n: 20 }), hem(cop, -0.05, 0.014, { arc: [-1.9, 1.9], n: 20 })], elbow, across, bend));

  const F = elbow.distanceTo(wrist);
  const lower = [[0, 0.05, 0.052, 0.05], [-0.08, 0.053, 0.056, 0.052], [-F, 0.034, 0.036, 0.034]];
  const cuff = [[-F + 0.13, 0.066, 0.068, 0.064], [-F + 0.07, 0.05, 0.052, 0.05], [-F + 0.01, 0.036, 0.038, 0.036], [-F - 0.02, 0.038, 0.036, 0.034]];
  add('steel', ...swing([plate(lower, { from: -0.045, to: -F + 0.04, n: 26 }), plate(cuff, { n: 28, ridge: 0.006 })], elbow, wrist, back));
  add('etched', ...swing([hem(cuff, -F + 0.12, 0.02, { n: 28 })], elbow, wrist, back));

  // The gauntlet: plates over the back of the hand, and fingers closed round the grip.
  const steel = [], palm = [[0.02, 0.036, 0.03, 0.022], [-0.03, 0.042, 0.03, 0.02], [-0.085, 0.045, 0.026, 0.016]];
  steel.push(...lames(palm, 4, { arc: [-1.75, 1.75], n: 18, grow: 0.0005 }), plain(new THREE.BoxGeometry(0.07, 0.09, 0.022).translate(0, -0.035, 0), 0.5));
  for (let i = 0; i < 4; i++) {
    let p = V((i - 1.5) * 0.0215, -0.082, 0.008), a = 0.55;
    [0.036, 0.028, 0.022].forEach((long, k) => {
      const q = p.clone().add(V(0, -cos(a) * long, -sin(a) * long));
      steel.push(between(p, q, 0.0125 - k * 0.001, 0.0112 - k * 0.001, 8), ball(0.0135 - k * 0.001, ...p.toArray(), 8, 6));
      p = q;
      a += 1.05;
    });
    steel.push(ball(0.0095, ...p.toArray(), 8, 6));
  }
  const thumb = [V(s * 0.03, -0.02, -0.01), V(s * 0.04, -0.06, -0.034), V(s * 0.018, -0.088, -0.05)];
  steel.push(between(thumb[0], thumb[1], 0.014, 0.0125, 8), between(thumb[1], thumb[2], 0.0125, 0.01, 8), ball(0.0135, ...thumb[1].toArray(), 8, 6));
  add('steel', ...swing(steel, wrist, wrist.clone().add(lead), back));
}
// Where the wrist must be for the hand to close on `grip`.
const holding = (grip, lead, back) => grip.clone().addScaledVector(lead, -0.098).addScaledVector(back, 0.032);

function sword(z, add) {
  const half = [[0.03, 0.02], [0.022, 0.09], [0.019, 0.5], [0.015, 0.95]], blade = [];
  const w = y => { let i = 0; while (i < 2 && y > half[i + 1][1]) i++; const [a, b] = [half[i], half[i + 1]]; return a[0] + (b[0] - a[0]) * max(0, min(1, (y - a[1]) / (b[1] - a[1]))); };
  // A diamond section with a groove down the middle; the point is at the bottom.
  blade.push(sheet((u, v) => {
    const y = 0.93 - v * 0.93, k = min(1, y / 0.07), a = u * 2 * PI, c = cos(a), wide = w(0.97 - y) * k;
    return [c * wide, y, z + Math.sign(sin(a)) * (0.0075 * (1 - abs(c)) - (abs(c) < 0.3 && y > 0.4 ? 0.0035 : 0)) * k];
  }, 24, 40, (u) => 0.85 + 0.4 * abs(cos(u * 2 * PI))));
  const bar = (s) => between(V(0, 0.945, z), V(s * 0.12, 0.93, z), 0.013, 0.01);
  add('steel', ...blade, bar(1), bar(-1), between(V(0.12, 0.93, z), V(0.155, 0.9, z), 0.01, 0.015), between(V(-0.12, 0.93, z), V(-0.155, 0.9, z), 0.01, 0.015));
  add('brass', ball(0.018, 0.157, 0.897, z), ball(0.018, -0.157, 0.897, z), at(plain(new THREE.CylinderGeometry(0.022, 0.028, 0.03, 8)), 0, 0.945, z),
    at(lathe([[0, 0], [0.014, 0.002], [0.03, 0.02], [0.034, 0.034], [0.03, 0.048], [0.012, 0.062], [0.01, 0.07], [0, 0.072]]), 0, 1.205, z));
  const grip = [];
  for (let i = 0; i < 16; i++) grip.push(at(plain(new THREE.TorusGeometry(0.0135, 0.0045, some(5, 3), some(10, 6))), 0, 0.968 + i * 0.0152, z, PI / 2 + 0.2));
  add('leather', ...grip, between(V(0, 0.955, z), V(0, 1.21, z), 0.013));
}

function halberd(x, z, add) {
  const flat = (points, depth) => {
    const shape = new THREE.Shape();
    points.forEach(([a, b], i) => shape[i ? 'lineTo' : 'moveTo'](a, b));
    return at(plain(new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelThickness: 0.005, bevelSize: 0.012, bevelSegments: 1 })), x, 0, z - depth / 2);
  };
  const edge = [...Array(13)].map((_, i) => { const a = -0.75 + i / 12 * 1.5; return [-0.05 - cos(a) * 0.15, 1.98 + sin(a) * 0.19]; });
  add('wood', between(V(x, 0.03, z), V(x, 1.9, z), 0.016));
  add('steel', flat([[0, 1.92], [-0.06, 1.93], ...edge, [-0.06, 2.03], [0, 2.05]], 0.004), flat([[0, 2.03], [0.07, 2.02], [0.16, 1.95], [0.09, 1.96], [0, 1.94]], 0.004),
    at(lathe([[0.021, 0], [0.021, 0.02], [0.024, 0.03], [0.022, 0.2], [0.028, 0.21], [0.02, 0.225], [0.013, 0.25], [0.02, 0.3], [0.002, 0.52]], 8), x, 1.88, z),
    at(lathe([[0, 0], [0.012, 0.03], [0.02, 0.08], [0.02, 0.1], [0.016, 0.1]], 8), x, 0, z));
  add('brass', ball(0.007, x, 1.94, z + 0.022, 6, 4), ball(0.007, x, 2.03, z + 0.022, 6, 4), at(plain(new THREE.TorusGeometry(0.022, 0.004, 5, 12)), x, 1.87, z, PI / 2));
}

// ---------- a whole suit ----------

// weapon: 'sword' (point down, both hands on the grip) or 'halberd'.
export function suitOfArmour(weapon, howFine = 1) {
  detail = howFine;
  const lists = {}, add = (name, ...parts) => (lists[name] ??= []).push(...parts);
  leg(1, add);
  leg(-1, add);
  cuirass(add);
  throat(add);
  hips(add);
  // The helm, a little larger than life and set down on the collar.
  helm((name, ...parts) => add(name, ...parts.map(g => g.translate(0, -1.545, 0).scale(1.13, 1.1, 1.13).translate(0, 1.532, 0))));
  if (weapon === 'sword') {
    const z = 0.3;
    sword(z, add);
    for (const s of [-1, 1]) {
      const grip = V(0, s < 0 ? 1.155 : 1.065, z), lead = V(-s * 0.66, -0.05, 0.75).normalize(), back = V(s * 0.75, 0, 0.66);
      arm(s, V(s * 0.315, 1.1, 0.015), holding(grip, lead, back), [grip, lead, back], add);
    }
  } else {
    const grip = V(-0.33, 1.2, 0.24), lead = V(0.3, 0, 0.95).normalize(), back = V(-0.95, 0, 0.3);
    halberd(grip.x, grip.z, add);
    arm(-1, V(-0.335, 1.1, -0.05), holding(grip, lead, back), [grip, lead, back], add);
    arm(1, V(0.305, 1.09, -0.03), V(0.29, 0.86, 0.075), [null, V(-0.05, -1, 0.15), V(0.95, 0, 0.3)], add);
  }
  detail = 1;
  return Object.fromEntries(Object.entries(lists).map(([name, parts]) => [name, mergeGeometries(parts)]));
}

// ---------- what they are made of ----------

const canvasOf = (w, h, draw) => {
  const canvas = document.createElement('canvas');
  Object.assign(canvas, { width: w, height: h });
  draw(canvas.getContext('2d'), w, h);
  return canvas;
};
const texture = (canvas, color) => {
  const t = new THREE.CanvasTexture(canvas);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  if (color) t.colorSpace = THREE.SRGBColorSpace;
  return t;
};
// Light is high and dark is low; the result tells the light which way each spot leans.
function relief(canvas, depth) {
  const { width: w, height: h } = canvas, from = canvas.getContext('2d').getImageData(0, 0, w, h).data;
  const up = (x, y) => from[(((y + h) % h) * w + ((x + w) % w)) * 4] / 255 * depth;
  return canvasOf(w, h, c => {
    const image = c.createImageData(w, h);
    for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i += 4) {
      const nx = up(x - 1, y) - up(x + 1, y), ny = up(x, y + 1) - up(x, y - 1), n = 127 / Math.hypot(nx, ny, 1);
      image.data.set([128 + nx * n, 128 + ny * n, 128 + n, 255], i);
    }
    c.putImageData(image, 0, 0);
  });
}

let made;
export function surfaces() {
  if (made) return made;
  // Leafy scrolls between two raised lines, joining end to end.
  const scroll = canvasOf(512, 128, (c, w, h) => {
    c.fillStyle = '#6a6a6a';
    c.fillRect(0, 0, w, h);
    c.strokeStyle = c.fillStyle = '#e8e8e8';
    c.lineCap = 'round';
    c.lineWidth = 9;
    for (const y of [7, h - 7]) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); }
    for (let i = -1; i < 5; i++) {
      const s = i % 2 ? 1 : -1, x = i * 128 + 64, y = h / 2 + s * 4;
      c.lineWidth = 8;
      c.beginPath();
      for (let k = 0; k <= 40; k++) { const a = k / 40 * PI * 3.1, r = 36 * (1 - k / 52); c.lineTo(x + cos(a + PI) * r, y + s * sin(a) * r); }
      c.stroke();
      c.beginPath(); c.moveTo(x - 92, y + s * 8); c.quadraticCurveTo(x - 60, y - s * 40, x - 36, y); c.stroke();
      for (const [dx, dy, turn] of [[-66, -30, 0.7], [52, 26, 2.4], [58, -20, -0.6], [-50, 32, 2]]) { c.beginPath(); c.ellipse(x + dx, y + s * dy, 15, 6, turn * s, 0, 2 * PI); c.fill(); }
      c.beginPath(); c.arc(x, y, 7, 0, 2 * PI); c.fill();
    }
  });
  // Fine scratches and smudges from years of polishing.
  const worn = canvasOf(512, 512, (c, w, h) => {
    c.fillStyle = '#a8a8a8';
    c.fillRect(0, 0, w, h);
    for (let i = 0; i < 70; i++) {
      const x = Math.random() * w, y = Math.random() * h, r = 20 + Math.random() * 70, g = c.createRadialGradient(x, y, 0, x, y, r), v = Math.random() < 0.5 ? 255 : 90;
      g.addColorStop(0, `rgba(${v},${v},${v},.22)`);
      g.addColorStop(1, `rgba(${v},${v},${v},0)`);
      c.fillStyle = g;
      c.fillRect(x - r, y - r, r * 2, r * 2);
    }
    for (let i = 0; i < 900; i++) {
      const x = Math.random() * w, y = Math.random() * h, a = Math.random() * PI, l = 6 + Math.random() * 40, v = Math.random() < 0.6 ? 235 : 110;
      c.strokeStyle = `rgba(${v},${v},${v},${0.1 + Math.random() * 0.25})`;
      c.beginPath(); c.moveTo(x, y); c.lineTo(x + cos(a) * l, y + sin(a) * l); c.stroke();
    }
  });
  const links = canvasOf(128, 128, (c, w) => {
    c.fillStyle = '#101010';
    c.fillRect(0, 0, w, w);
    c.lineWidth = 5;
    for (let y = -1; y < 9; y++) for (let x = -1; x < 9; x++) {
      c.strokeStyle = y % 2 ? '#d0d0d0' : '#a0a0a0';
      c.beginPath(); c.arc(x * 16 + (y % 2 ? 8 : 0), y * 16, 9, 0, 2 * PI); c.stroke();
    }
  });
  const mail = texture(links, true), knit = texture(relief(links, 1.4)), scratches = texture(worn);
  mail.repeat.set(7, 7);
  knit.repeat.set(7, 7);
  return made = { scroll: texture(scroll, true), scrollRelief: texture(relief(scroll, 2.2)), mail, knit, scratches };
}

export function metals(reflections) {
  const { scroll, scrollRelief, mail, knit, scratches } = surfaces();
  const metal = options => new THREE.MeshStandardMaterial({ envMap: reflections, vertexColors: true, side: THREE.DoubleSide, metalness: 1, ...options });
  return {
    steel: metal({ color: '#a9adb3', roughness: 0.42, roughnessMap: scratches, envMapIntensity: 1.5 }),
    etched: metal({ color: '#b9b4a8', map: scroll, normalMap: scrollRelief, roughness: 0.4, envMapIntensity: 1.7 }),
    brass: metal({ color: '#b98a3e', roughness: 0.35, envMapIntensity: 1.4 }),
    mail: metal({ color: '#8b8d90', map: mail, normalMap: knit, roughness: 0.5, metalness: 0.8, envMapIntensity: 1.2 }),
    leather: metal({ color: '#3a2417', roughness: 0.7, metalness: 0 }),
    wood: metal({ color: '#3d2a1a', roughness: 0.65, metalness: 0 }),
    bronze: metal({ color: '#9a7c4e', metalness: 0.75, roughness: 0.62, roughnessMap: scratches, envMapIntensity: 1.5 }),
    dark: new THREE.MeshBasicMaterial({ color: '#030303', side: THREE.DoubleSide }),
  };
}

// The dungeon as polished things see it: dark stone, four fires, green windows.
export function reflectionsOf(renderer) {
  const room = new THREE.Scene(), glow = (color, power, w, h, x, y, z) => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 8).scale(w, h, w), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(power) }));
    m.position.set(x, y, z);
    room.add(m);
  };
  const shell = new THREE.Mesh(new THREE.SphereGeometry(20, 32, 16), new THREE.ShaderMaterial({
    side: THREE.BackSide,
    vertexShader: 'varying vec3 p; void main() { p = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `varying vec3 p; void main() {
      vec3 wall = mix(vec3(.10, .075, .05), vec3(.05, .065, .062), smoothstep(-.1, .7, p.y));
      gl_FragColor = vec4(mix(vec3(.05, .042, .035), wall, smoothstep(-.25, .05, p.y)), 1.); }`,
  }));
  room.add(shell);
  for (const x of [-9, 9]) for (const z of [-9, 9]) glow('#ffa866', 5, 1.2, 1.8, x, 1.5, z);
  for (const [x, z] of [[0, -14], [0, 14], [-14, 0], [14, 0]]) glow('#5f9f92', 0.55, 2.6, 2.6, x, 2, z);
  glow('#dfe9e4', 5, 2.4, 1.4, -5, 13, 4);
  for (const x of [-15, 15]) for (const z of [-6, 6]) glow('#c9d6dc', 0.9, 1.6, 5, x, 6, z); // pale light that keeps steel looking like steel
  const maker = new THREE.PMREMGenerator(renderer), made = maker.fromScene(room, 0.02).texture;
  room.traverse(o => { o.geometry?.dispose(); o.material?.dispose(); });
  maker.dispose();
  return made;
}
