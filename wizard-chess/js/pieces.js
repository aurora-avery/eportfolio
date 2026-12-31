// Carves the six kinds of piece out of simple shapes.
//
// Every figure faces +z and is built from parts that can move on their own:
//   body, armL, armR, weapon (held in armR's hand), and the knight's riderArm
// A limb hangs straight down at rotation.x = 0, points forward at -90 degrees
// and straight up at -180 degrees. A weapon points forward out of the hand.
// The knight's armL and armR are the front legs of the horse.

import * as THREE from 'three';
import { mergeGeometries } from '../vendor/BufferGeometryUtils.js';

const { PI, sin, cos } = Math;
const SCALE = 1.08;
export const HEIGHT = { p: 1.0, r: 1.85, n: 1.6, b: 1.8, q: 1.75, k: 1.85 };
const FLOOR = 0.235; // the top of the plinth, where the feet stand

// ---------- shapes ----------

const vec = p => new THREE.Vector3(...p);
function place(geometry, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
  geometry.applyMatrix4(new THREE.Matrix4().compose(
    new THREE.Vector3(x, y, z),
    new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)),
    new THREE.Vector3(1, 1, 1)));
  return geometry;
}
const box = (w, h, d, ...at) => place(new THREE.BoxGeometry(w, h, d), ...at);
const ball = (r, ...at) => place(new THREE.SphereGeometry(r, 12, 9), ...at);
const egg = (rx, ry, rz, ...at) => place(new THREE.SphereGeometry(1, 16, 11).scale(rx, ry, rz), ...at);
const tube = (top, bottom, h, ...at) => place(new THREE.CylinderGeometry(top, bottom, h, 12), ...at);
const ring = (r, thick, ...at) => place(new THREE.TorusGeometry(r, thick, 6, 22), ...at);
const spike = (r, h, ...at) => place(new THREE.ConeGeometry(r, h, 7), ...at);
// A shape spun round the vertical axis from [radius, height] pairs.
const turned = (pairs, ...at) => {
  const line = pairs.map(([r, y]) => new THREE.Vector2(r, y));
  if (line[0].y > line.at(-1).y) line.reverse(); // from the bottom up, or it comes out inside out
  return place(new THREE.LatheGeometry(line, 20), ...at);
};
// Eight flat sides with crisp edges, one of them facing forward.
function octagon(top, bottom, h, y) {
  const g = new THREE.CylinderGeometry(top, bottom, h, 8).toNonIndexed();
  g.computeVertexNormals();
  return place(g, 0, y, 0, 0, PI / 8);
}
// A rounded rod from one point to another.
function bone(from, to, r1, r2 = r1) {
  const a = vec(from), b = vec(to), along = b.clone().sub(a);
  const g = new THREE.CylinderGeometry(r2, r1, along.length(), 10);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), along.normalize()));
  return place(g, ...a.add(b).multiplyScalar(0.5).toArray());
}

// A closed skin over rows of points: at(t, s) gives the point t of the way
// along (0 to 1) and s of the way around (0 to 1). Both ends are closed.
function skin(at, rows, around) {
  const points = [], faces = [];
  for (let i = 0; i < rows; i++) for (let j = 0; j < around; j++) points.push(vec(at(i / (rows - 1), j / around)));
  const middle = i => points.slice(i * around, (i + 1) * around).reduce((a, p) => a.add(p), new THREE.Vector3()).divideScalar(around);
  const first = points.length;
  points.push(middle(0), middle(rows - 1));
  for (let j = 0; j < around; j++) {
    const k = (j + 1) % around, last = (rows - 1) * around;
    for (let i = 0; i < rows - 1; i++) {
      const a = i * around + j, b = i * around + k;
      faces.push(a, b, a + around, b, b + around, a + around);
    }
    faces.push(first, k, j, first + 1, last + j, last + k);
  }
  let volume = 0; // negative when the skin is inside out
  for (let i = 0; i < faces.length; i += 3) volume += points[faces[i]].dot(points[faces[i + 1]].clone().cross(points[faces[i + 2]]));
  if (volume < 0) for (let i = 0; i < faces.length; i += 3) [faces[i], faces[i + 1]] = [faces[i + 1], faces[i]];
  const g = new THREE.BufferGeometry().setFromPoints(points).setIndex(faces);
  g.computeVertexNormals();
  return g;
}

// A body that follows a path. Each station is [x, y, z, half width, half depth].
function flesh(stations, rows = 18, around = 14) {
  const path = new THREE.CatmullRomCurve3(stations.map(s => vec(s)));
  const size = new THREE.CatmullRomCurve3(stations.map(s => new THREE.Vector3(s[3], s[4], 0)));
  const side = new THREE.Vector3(1, 0, 0);
  return skin((t, s) => {
    const p = path.getPoint(t), r = size.getPoint(t), a = s * PI * 2;
    const up = side.clone().cross(path.getTangent(t)).normalize();
    return p.addScaledVector(side, Math.max(0.004, r.x) * cos(a)).addScaledVector(up, Math.max(0.004, r.y) * sin(a)).toArray();
  }, rows, around);
}

// Hanging cloth. `profile` lists [radius, height] pairs from the top down; the
// cloth covers `open` to 1 - open of a turn, measured from the front.
function cloth(profile, { open = 0, folds = 9, depth = 0.05, flat = 1, thick = 0.018, lean = 0 } = {}) {
  const line = new THREE.CatmullRomCurve3(profile.map(([r, y]) => new THREE.Vector3(r, y, 0)));
  const half = 26;
  const spot = (t, u, inset) => {
    const p = line.getPoint(t), a = (open + u * (1 - open * 2)) * PI * 2;
    const r = p.x * (1 + depth * t * cos(u * folds * PI * 2)) - inset;
    return [sin(a) * r, p.y, cos(a) * r * flat - lean * t];
  };
  if (!open) return skin((t, s) => spot(t, s, 0), 9, half * 2);
  return skin((t, s) => {
    const j = Math.round(s * half * 2);
    return j < half ? spot(t, j / (half - 1), 0) : spot(t, (half * 2 - 1 - j) / (half - 1), thick);
  }, 9, half * 2);
}

// A knight's shield with a raised border, hanging from its top edge and facing +z.
function shield(w, h, ...at) {
  const plate = (scale, front, back) => skin((t, s) => {
    const n = 12, j = Math.round(s * n * 2), u = (j < n ? j / (n - 1) : (n * 2 - 1 - j) / (n - 1)) * 2 - 1;
    const wide = t < 0.35 ? 1 : Math.sqrt(Math.max(0, 1 - ((t - 0.35) / 0.65) ** 2)) ** 0.8;
    const y = -h / 2 - (t - 0.5) * h * scale + (t < 0.1 ? 0.03 * (1 - u * u) : 0);
    return [u * wide * w * scale, y, -0.35 * w * (u * wide) ** 2 + (j < n ? front : back)];
  }, 14, 24);
  return [plate(1, 0.012, -0.012), plate(0.8, 0.026, 0), box(0.016, h * 0.7, 0.02, 0, -h * 0.47, 0.026), box(w * 1.3, 0.016, 0.02, 0, -h * 0.3, 0.016),
    ball(w * 0.17, 0, -h * 0.3, 0.02)].map(g => place(g, ...at));
}

function blade(length, width) {
  const h = width / 2;
  const outline = new THREE.Shape([[-h, 0], [h, 0], [h, length - width * 1.6], [0, length], [-h, length - width * 1.6]]
    .map(([x, y]) => new THREE.Vector2(x, y)));
  const g = new THREE.ExtrudeGeometry(outline, { depth: 0.01, bevelEnabled: true, bevelSize: 0.007, bevelThickness: 0.01, bevelSegments: 1 });
  return place(g, 0, 0, 0.02, PI / 2, 0, 0); // point it forward
}
const sword = (length, width) => [
  blade(length, width),
  box(width * 4, 0.028, 0.032, 0, 0, 0.01), ball(0.02, width * 2, 0, 0.01), ball(0.02, -width * 2, 0, 0.01),
  tube(0.016, 0.016, 0.13, 0, 0, -0.06, PI / 2),
  ball(0.028, 0, 0, -0.135),
];

// ---------- pieces of armour ----------

// Two tiers of stone with a row of stubby columns between them.
function plinth(r = 0.31) {
  const columns = [];
  for (let i = 0; i < 8; i++) columns.push(tube(0.034, 0.034, 0.06, sin(i * PI / 4) * r * 0.68, 0.17, cos(i * PI / 4) * r * 0.68));
  return [octagon(r, r, 0.1, 0.05), octagon(r * 0.84, r * 0.98, 0.04, 0.12), tube(r * 0.6, r * 0.6, 0.07, 0, 0.17, 0), ...columns, octagon(r * 0.8, r * 0.84, 0.035, 0.217)];
}

// Overlapping shoulder plates.
const pauldron = (x, y, z, r) => [0, 1, 2].map(i =>
  place(new THREE.SphereGeometry(r * (1 - i * 0.07), 14, 6, 0, PI * 2, 0, PI * 0.5).scale(1, 0.85, 1.05),
    x + Math.sign(x) * r * 0.2 * i, y - r * 0.32 * i, z, 0, 0, -Math.sign(x) * (0.35 + i * 0.16)));

// An armoured arm from a shoulder to a hand, both given in the body's space.
// `grip` is the angle of whatever the hand holds, seen from the body.
function limb(at, hand, { r = 0.045, elbow, grip } = {}) {
  const a = vec(at), reach = vec(hand).sub(a), length = reach.length(), side = Math.sign(at[0]);
  const splay = Math.asin(reach.x / length), rest = Math.atan2(-reach.z, -reach.y);
  const turn = new THREE.Quaternion().setFromEuler(new THREE.Euler(rest, 0, splay)), back = turn.clone().invert();
  const bend = elbow ? vec(elbow) : a.clone().add(reach.clone().multiplyScalar(0.5)).add(new THREE.Vector3(side * 0.07, -0.05, -0.05));
  const e = bend.sub(a).applyQuaternion(back).toArray(), h = [0, -length, 0];
  const part = { at, rest, splay, stone: [ball(r * 1.3), bone([0, 0, 0], e, r * 1.15, r), bone(e, h, r * 1.05, r * 0.75), ball(r * 1.1, ...h)],
    trim: [ball(r * 1.3, ...e), ring(r, r * 0.3, 0, -length + r * 1.6, 0, PI / 2)] };
  if (grip !== undefined) {
    // Undo the arm's own angles, so the thing in the hand points where asked.
    part.hold = { at: h, turn: back.multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(grip, 0, 0))) };
  }
  return part;
}
const held = (arm, trim) => {
  const angles = new THREE.Euler().setFromQuaternion(arm.hold.turn);
  return { at: arm.hold.at, rest: angles.x, yaw: angles.y, splay: angles.z, trim };
};
const fix = (arm, geometries) => { // something that never leaves this hand
  geometries.forEach(g => arm.trim.push(place(g.applyQuaternion(arm.hold.turn), ...arm.hold.at)));
  return arm;
};

// An armoured leg through hip, knee and foot.
const leg = (hip, knee, foot, r = 0.055) => [bone(hip, knee, r * 1.25, r), ball(r * 1.15, ...knee), bone(knee, foot, r, r * 0.7),
  egg(r * 0.85, r * 0.7, r * 1.7, foot[0], foot[1] + 0.02, foot[2] + r * 0.8)];

// A closed helmet with a pointed visor and slits to see through.
const helm = (y, z = 0, r = 0.09) => ({
  stone: [egg(r, r * 1.15, r * 1.08, 0, y, z), tube(r * 0.85, r * 1.05, 0.05, 0, y - r * 1.05, z)],
  trim: [flesh([[0, y + r * 0.5, z + r * 0.75, r * 0.5, 0.01], [0, y + r * 0.1, z + r * 0.85, r * 0.8, r * 0.45], [0, y - r * 0.45, z + r * 0.75, r * 0.6, r * 0.35], [0, y - r * 0.9, z + r * 0.55, r * 0.3, 0.01]], 8, 12),
    ring(r * 1.06, 0.012, 0, y + r * 0.35, z, PI / 2 - 0.12), box(0.014, r * 1.1, r * 2, 0, y + r * 0.72, z - r * 0.1)],
});

// The hall and its fires are built from these too.
export const shapes = { place, box, ball, egg, tube, ring, spike, turned, octagon, bone, flesh, shield, leg, helm, pauldron };

// ---------- the six figures ----------
// stone: the figure itself. trim: polished plates and weapons. mail: chain mail.

const FIGURES = {
  // A foot soldier down on one knee under a broad helmet, a shield on his back.
  p: () => {
    const ribs = [];
    for (let i = 0; i < 8; i++) ribs.push(place(box(0.014, 0.012, 0.115, 0, 0.05, 0.075, 0.3), 0, 0, 0, 0, i * PI / 4));
    const back = [turned([[0, 0.055], [0.06, 0.05], [0.13, 0.02], [0.165, -0.015], [0.15, -0.025], [0, 0.02]]), ring(0.158, 0.014, 0, -0.01, 0, PI / 2), ball(0.035, 0, 0.055, 0), ...ribs]
      .map(g => place(g, 0, 0.62, -0.14, -0.95));
    const armR = limb([-0.155, 0.62, 0.03], [-0.12, 0.45, 0.23], { r: 0.038, grip: -0.6 });
    const armL = limb([0.155, 0.62, 0.03], [0.11, 0.46, 0.23], { r: 0.038, grip: -0.25 });
    return {
      body: {
        stone: [...plinth(0.29),
          ...leg([0.08, 0.43, -0.05], [0.13, 0.45, 0.13], [0.12, FLOOR, 0.1], 0.05), ...leg([-0.08, 0.42, -0.05], [-0.11, 0.29, 0.1], [-0.1, FLOOR, -0.14], 0.05),
          egg(0.075, 0.085, 0.08, 0, 0.745, 0.1),
          turned([[0, 0.125], [0.045, 0.118], [0.088, 0.08], [0.102, 0.025], [0.165, -0.012], [0.17, -0.024], [0.1, -0.005], [0, 0.01]], 0, 0.785, 0.1, 0.22),
          ...pauldron(0.15, 0.655, 0.02, 0.092), ...pauldron(-0.15, 0.655, 0.02, 0.092)],
        mail: [flesh([[0, 0.36, -0.08, 0.1, 0.08], [0, 0.46, -0.07, 0.15, 0.13], [0, 0.58, -0.03, 0.155, 0.13], [0, 0.68, 0.04, 0.13, 0.1], [0, 0.74, 0.08, 0.06, 0.05]], 12),
          cloth([[0.13, 0.47], [0.17, 0.4], [0.19, 0.3]], { folds: 7, depth: 0.09 })],
        trim: [...back, place(new THREE.TorusGeometry(0.1, 0.014, 6, 14, PI), 0, 0.8, 0.095, -0.0, PI / 2, 0), ring(0.105, 0.012, 0, 0.812, 0.105, PI / 2 + 0.22), ring(0.145, 0.016, 0, 0.47, -0.06, PI / 2)],
      },
      armL: fix(armL, sword(0.2, 0.034)), armR, weapon: held(armR, sword(0.34, 0.044)),
    };
  },

  // A tower of brick with a warrior standing guard at the top.
  r: () => {
    const bricks = [], merlons = [], courses = 11;
    for (let i = 0; i < courses; i++) {
      const t = i / (courses - 1), y = 0.27 + i * 0.075, r = 0.232 - 0.07 * t, face = 2 * r * Math.tan(PI / 8);
      for (let j = 0; j < 8; j++) {
        const wide = i % 2 ? [[0, 0.93]] : [[-0.26, 0.42], [0.26, 0.42]];
        for (const [shift, w] of wide) bricks.push(place(box(face * w, 0.064, 0.03, face * shift, y, r, -0.09), 0, 0, 0, 0, j * PI / 4));
      }
    }
    for (let j = 0; j < 8; j++) merlons.push(place(box(0.1, 0.1, 0.05, 0, 1.3, 0.205), 0, 0, 0, 0, j * PI / 4), place(box(0.05, 0.07, 0.07, 0, 1.12, 0.185, 0.25), 0, 0, 0, 0, j * PI / 4));
    const head = helm(1.67, 0.01, 0.085);
    const armL = limb([0.14, 1.52, 0], [0.13, 1.4, 0.2], { r: 0.042, elbow: [0.24, 1.38, 0.05], grip: 0 });
    return {
      body: {
        stone: [...plinth(0.33), octagon(0.17, 0.245, 0.88, 0.65), octagon(0.25, 0.17, 0.12, 1.13), octagon(0.25, 0.25, 0.06, 1.22), ...bricks, ...merlons,
          flesh([[0, 1.2, 0, 0.1, 0.09], [0, 1.32, 0, 0.115, 0.095], [0, 1.45, 0.005, 0.145, 0.11], [0, 1.54, 0, 0.12, 0.08], [0, 1.59, 0, 0.05, 0.05]], 12), ...head.stone],
        trim: [...pauldron(0.15, 1.53, 0, 0.082), ...pauldron(-0.15, 1.53, 0, 0.082), ...head.trim, ring(0.118, 0.014, 0, 1.33, 0, PI / 2),
          flesh([[0, 1.75, 0.07, 0.012, 0.012], [0, 1.81, 0.02, 0.022, 0.03], [0, 1.79, -0.08, 0.028, 0.035], [0, 1.68, -0.13, 0.024, 0.03], [0, 1.58, -0.13, 0.008, 0.01]], 12, 8)],
      },
      armL: fix(armL, shield(0.16, 0.52, 0.01, 0.16, 0.05, 0, 0.35)),
      armR: limb([-0.14, 1.52, 0], [-0.2, 1.6, 0.15], { r: 0.042, elbow: [-0.26, 1.44, 0.05] }),
    };
  },

  // An armoured war horse, reared up, with a rider swinging a mace.
  n: () => {
    const front = () => ({
      stone: [ball(0.075), bone([0, 0, 0], [0, -0.2, 0.01], 0.066, 0.042), ball(0.046, 0, -0.2, 0.01), bone([0, -0.2, 0.01], [0, -0.27, -0.13], 0.036, 0.027), bone([0, -0.27, -0.13], [0, -0.255, -0.2], 0.032, 0.05)],
      trim: [ring(0.05, 0.012, 0, -0.15, 0.007, PI / 2)],
    });
    const hind = x => [egg(0.075, 0.13, 0.11, x * 0.95, 0.57, -0.1, -0.5), bone([x, 0.56, -0.08], [x * 1.15, 0.45, 0.02], 0.08, 0.05), bone([x * 1.15, 0.45, 0.02], [x * 1.05, 0.35, -0.13], 0.046, 0.032),
      ball(0.036, x * 1.05, 0.35, -0.13), bone([x * 1.05, 0.35, -0.13], [x * 1.05, 0.27, -0.08], 0.03, 0.03), bone([x * 1.05, 0.285, -0.085], [x * 1.05, FLOOR, -0.065], 0.034, 0.052)];
    const mane = [];
    for (let i = 0; i < 9; i++) {
      const t = i / 8, x = i % 2 ? 0.018 : -0.018;
      mane.push(egg(0.024, 0.075, 0.045, x, 1.49 - t * 0.4, 0.1 - sin(t * PI) * 0.035 - t * 0.05, 0.55 - t * 0.35));
    }
    const plates = [0, 1, 2].map(i => place(new THREE.TorusGeometry(0.088 + i * 0.016, 0.016, 6, 16, PI * 1.1).scale(0.85, 1.12, 1.3), 0, 1.3 - i * 0.09, 0.155 - i * 0.01, PI / 2 - 0.1, 0, -PI * 0.05));
    const arm = limb([-0.135, 1.17, -0.15], [-0.25, 1.35, -0.19], { r: 0.036, elbow: [-0.26, 1.2, -0.2], grip: -2.0 });
    const flanges = [];
    for (let i = 0; i < 6; i++) flanges.push(place(box(0.014, 0.05, 0.09, 0, 0.045, 0.29), 0, 0, 0, 0, 0, i * PI / 3));
    const head = helm(1.33, -0.13, 0.068);
    return {
      body: {
        stone: [...plinth(0.32),
          flesh([[0, 0.49, -0.24, 0.03, 0.03], [0, 0.54, -0.19, 0.115, 0.125], [0, 0.65, -0.11, 0.14, 0.15], [0, 0.79, -0.01, 0.13, 0.135], [0, 0.93, 0.07, 0.13, 0.15],
            [0, 1.05, 0.12, 0.105, 0.14], [0, 1.17, 0.14, 0.075, 0.115], [0, 1.29, 0.145, 0.06, 0.095], [0, 1.39, 0.165, 0.056, 0.08], [0, 1.45, 0.2, 0.04, 0.04]], 24, 16),
          flesh([[0, 1.49, 0.12, 0.02, 0.02], [0, 1.45, 0.18, 0.06, 0.075], [0, 1.39, 0.27, 0.052, 0.064], [0, 1.32, 0.35, 0.036, 0.042], [0, 1.27, 0.4, 0.042, 0.04], [0, 1.25, 0.43, 0.02, 0.018]], 14, 12),
          spike(0.024, 0.1, 0.038, 1.55, 0.15, -0.15), spike(0.024, 0.1, -0.038, 1.55, 0.15, -0.15), ...hind(0.1), ...hind(-0.1), ...mane,
          flesh([[0, 0.54, -0.22, 0.03, 0.03], [0, 0.62, -0.31, 0.04, 0.04], [0, 0.54, -0.4, 0.05, 0.045], [0, 0.4, -0.38, 0.05, 0.05], [0, 0.29, -0.31, 0.035, 0.035], [0, 0.26, -0.24, 0.008, 0.008]], 16, 10),
          ...leg([0.09, 0.88, -0.14], [0.19, 0.83, 0.03], [0.175, 0.64, -0.01], 0.04), ...leg([-0.09, 0.88, -0.14], [-0.19, 0.83, 0.03], [-0.175, 0.64, -0.01], 0.04), ...head.stone],
        mail: [flesh([[0, 0.84, -0.17, 0.09, 0.08], [0, 0.94, -0.17, 0.1, 0.085], [0, 1.08, -0.16, 0.125, 0.09], [0, 1.18, -0.15, 0.1, 0.07], [0, 1.25, -0.14, 0.045, 0.045]], 10)],
        trim: [...plates, ...head.trim, ...pauldron(0.13, 1.18, -0.15, 0.07), ...pauldron(-0.13, 1.18, -0.15, 0.07),
          flesh([[0, 1.5, 0.21, 0.03, 0.012], [0, 1.45, 0.28, 0.045, 0.03], [0, 1.38, 0.35, 0.03, 0.026], [0, 1.33, 0.395, 0.02, 0.012]], 8, 10),
          egg(0.105, 0.13, 0.06, 0, 0.98, 0.215, 0.55), ball(0.028, 0, 1.0, 0.28), egg(0.15, 0.05, 0.14, 0, 0.84, -0.11, -0.9),
          ...shield(0.125, 0.42, 0.235, 1.13, -0.08, 0, PI / 2 - 0.25, 0.12)],
      },
      armL: { at: [0.085, 0.93, 0.13], rest: -1.45, ...front() },
      armR: { at: [-0.085, 0.93, 0.13], rest: -1.05, ...front() },
      riderArm: fix(arm, [tube(0.013, 0.013, 0.38, 0, 0, 0.12, PI / 2), ball(0.045, 0, 0, 0.29), spike(0.02, 0.06, 0, 0, 0.36, PI / 2), ...flanges]),
    };
  },

  // A bishop in a tall mitre and long cloak, one hand raised in blessing.
  b: () => {
    const mitre = turned([[0.088, 0], [0.105, 0.05], [0.1, 0.13], [0.06, 0.23], [0.012, 0.3], [0, 0.305]]).scale(1, 1, 0.85);
    const diamonds = [];
    for (let i = 0; i < 7; i++) diamonds.push(box(0.042, 0.042, 0.014, 0, 0.4 + i * 0.105, 0.213 - i * 0.0095, -0.09, 0, PI / 4));
    const armR = limb([-0.165, 1.25, 0], [-0.265, 1.2, 0.17], { r: 0.042, elbow: [-0.28, 1.08, 0.03], grip: -PI / 2 });
    const curl = [];
    for (let i = 0; i <= 22; i++) { const t = i / 22, a = -t * PI * 3.1, r = 0.085 * (1 - t * 0.78); curl.push(new THREE.Vector3(0.085 - r * cos(a), 0, 0.42 - r * sin(a))); }
    return {
      body: {
        stone: [...plinth(0.31),
          flesh([[0, 0.8, 0, 0.12, 0.09], [0, 0.95, 0, 0.125, 0.095], [0, 1.12, 0.005, 0.155, 0.11], [0, 1.25, 0, 0.14, 0.085], [0, 1.32, 0, 0.055, 0.05]], 12),
          cloth([[0.12, 0.92], [0.15, 0.7], [0.18, 0.45], [0.205, FLOOR]], { folds: 11, depth: 0.05, flat: 0.88 }),
          cloth([[0.09, 1.33], [0.19, 1.27], [0.225, 1.0], [0.235, 0.6], [0.265, FLOOR]], { open: 0.17, folds: 8, depth: 0.06, flat: 0.86 }),
          egg(0.075, 0.09, 0.08, 0, 1.4, 0), place(mitre, 0, 1.43, 0), flesh([[0, 1.36, 0.06, 0.05, 0.02], [0, 1.29, 0.09, 0.045, 0.025], [0, 1.19, 0.11, 0.008, 0.008]], 8, 10)],
        trim: [place(box(0.105, 0.72, 0.022, 0, 0, 0), 0, 0.68, 0.178, -0.09), ...diamonds, box(0.115, 0.035, 0.03, 0, 1.03, 0.142), ring(0.102, 0.014, 0, 1.455, 0, PI / 2),
          box(0.022, 0.25, 0.02, 0, 1.585, 0.07, -0.22), box(0.09, 0.02, 0.02, 0, 1.56, 0.082, -0.2), box(0.022, 0.25, 0.02, 0, 1.585, -0.07, 0.22),
          ring(0.155, 0.018, 0, 1.275, 0, PI / 2), ball(0.024, 0, 1.76, 0), ...pauldron(0.165, 1.26, 0, 0.078), ...pauldron(-0.165, 1.26, 0, 0.078)],
      },
      armL: (() => { // two fingers raised
        const arm = limb([0.165, 1.25, 0], [0.27, 1.4, 0.12], { r: 0.042, elbow: [0.3, 1.18, 0.04], grip: -PI / 2 });
        return fix(arm, [bone([0.012, 0, 0], [0.014, 0, 0.095], 0.013, 0.01), bone([-0.012, 0, 0], [-0.014, 0, 0.095], 0.013, 0.01)]);
      })(),
      armR,
      // Upright in the hand: its length runs along the hand's "forward".
      weapon: held(armR, [tube(0.015, 0.015, 1.35, 0, 0, -0.255, PI / 2), place(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(curl), 40, 0.015, 7)),
        ball(0.03, 0, 0, 0.38), ball(0.022, 0, 0, 0.3), ball(0.025, 0.085, 0, 0.42)]),
    };
  },

  // A queen in a visored helm and a long skirt of mail, arms crossed over her sword.
  q: () => {
    const points = [];
    for (let i = 0; i < 8; i++) {
      const a = i / 8 * PI * 2, tall = i % 2 ? 0.075 : 0.125;
      points.push(spike(0.02, tall, sin(a) * 0.1, 1.5 + tall / 2, cos(a) * 0.1 - 0.005, cos(a) * 0.2, 0, -sin(a) * 0.2));
    }
    const plates = [];
    for (let i = 0; i < 3; i++) plates.push(turned([[0.112 + i * 0.012, 0.06], [0.142 + i * 0.013, 0], [0.13 + i * 0.013, 0]], 0, 0.86 - i * 0.048, 0));
    const head = helm(1.42, 0, 0.088);
    const armR = limb([-0.155, 1.23, 0.01], [0.03, 1.13, 0.185], { r: 0.038, elbow: [-0.225, 1.05, 0.11], grip: PI / 2 - 0.05 });
    return {
      body: {
        stone: [...plinth(0.31),
          flesh([[0, 0.82, 0, 0.105, 0.09], [0, 0.93, 0, 0.095, 0.08], [0, 1.08, 0.01, 0.13, 0.115], [0, 1.2, 0, 0.135, 0.085], [0, 1.31, 0, 0.045, 0.045]], 14),
          cloth([[0.09, 1.32], [0.17, 1.27], [0.2, 1.0], [0.225, 0.6], [0.27, FLOOR]], { open: 0.2, folds: 7, depth: 0.09, flat: 0.95, lean: 0.015 }), ...head.stone],
        mail: [cloth([[0.11, 0.9], [0.15, 0.7], [0.185, 0.45], [0.225, FLOOR]], { folds: 12, depth: 0.09 })],
        trim: [...head.trim.slice(0, 2), ...points, tube(0.103, 0.097, 0.035, 0, 1.49, -0.005), ...plates, ring(0.1, 0.014, 0, 0.93, 0, PI / 2),
          ...pauldron(0.155, 1.235, 0, 0.077), ...pauldron(-0.155, 1.235, 0, 0.077), ring(0.225, 0.013, 0, FLOOR + 0.02, 0, PI / 2)],
      },
      armL: limb([0.155, 1.23, 0.01], [-0.07, 1.16, 0.2], { r: 0.038, elbow: [0.225, 1.06, 0.12] }),
      armR, weapon: held(armR, sword(0.68, 0.045)),
    };
  },

  // A bearded king in full plate, both hands on the pommel of his greatsword.
  k: () => {
    const crown = [], plates = [];
    for (let i = 0; i < 8; i++) {
      const a = i / 8 * PI * 2, x = sin(a) * 0.115, z = cos(a) * 0.115;
      crown.push(box(0.05, 0.07, 0.018, x, 1.56, z, 0, a), box(0.036, 0.036, 0.018, x * 1.03, 1.605, z * 1.03, 0, a, PI / 4));
    }
    for (let i = 0; i < 4; i++) plates.push(turned([[0.125 + i * 0.014, 0.07], [0.158 + i * 0.015, 0], [0.145 + i * 0.015, 0]], 0, 0.86 - i * 0.05, 0));
    const beard = [-2, -1, 0, 1, 2].map(i => { // five wavy locks
      const x = i * 0.03, end = 1.2 + Math.abs(i) * 0.035;
      return flesh([[x * 1.1, 1.385, 0.07 - Math.abs(i) * 0.008, 0.02, 0.02], [x * 1.25, 1.33, 0.115 - Math.abs(i) * 0.012, 0.024, 0.024],
        [x * 1.05, 1.27, 0.15 - Math.abs(i) * 0.012, 0.022, 0.02], [x * 0.7, end, 0.155 - Math.abs(i) * 0.008, 0.006, 0.006]], 8, 7);
    });
    const armR = limb([-0.2, 1.22, 0.01], [-0.012, 0.99, 0.235], { r: 0.05, elbow: [-0.29, 1.02, 0.09], grip: PI / 2 });
    return {
      body: {
        stone: [...plinth(0.33),
          ...leg([0.085, 0.8, 0], [0.1, 0.53, 0.05], [0.1, FLOOR, 0.02], 0.064), ...leg([-0.085, 0.8, 0], [-0.1, 0.53, 0.05], [-0.1, FLOOR, 0.02], 0.064),
          flesh([[0, 0.78, 0, 0.14, 0.11], [0, 0.92, 0, 0.13, 0.1], [0, 1.1, 0.01, 0.18, 0.135], [0, 1.23, 0, 0.17, 0.1], [0, 1.33, 0, 0.06, 0.055]], 14),
          cloth([[0.1, 1.35], [0.22, 1.28], [0.255, 1.0], [0.265, 0.6], [0.3, FLOOR]], { open: 0.25, folds: 7, depth: 0.08, flat: 0.85 }),
          egg(0.088, 0.105, 0.09, 0, 1.43, 0), ball(0.017, 0, 1.425, 0.095),
          egg(0.08, 0.045, 0.055, 0, 1.365, 0.055), ...beard],
        mail: [cloth([[0.13, 0.86], [0.17, 0.7], [0.19, 0.55]], { folds: 9, depth: 0.06 })],
        trim: [...plates, ring(0.135, 0.018, 0, 0.93, 0, PI / 2), ...pauldron(0.2, 1.235, 0, 0.105), ...pauldron(-0.2, 1.235, 0, 0.105),
          tube(0.112, 0.104, 0.055, 0, 1.505, 0), ...crown, turned([[0.1, 0], [0.09, 0.07], [0.045, 0.13], [0.012, 0.155], [0, 0.16]], 0, 1.52, 0), spike(0.018, 0.13, 0, 1.735, 0), ball(0.022, 0, 1.68, 0),
          ...shield(0.13, 0.46, 0.275, 0.98, 0.03, 0, PI / 2 - 0.35, 0.05), box(0.05, 0.02, 0.02, 0, 1.47, 0.085)],
      },
      armL: limb([0.2, 1.22, 0.01], [0.02, 1.035, 0.225], { r: 0.05, elbow: [0.29, 1.05, 0.08] }),
      armR, weapon: held(armR, sword(0.7, 0.062)),
    };
  },
};

// ---------- stone and metal ----------

function stoneTexture(base, vein, seed) {
  const size = 256, canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const c = canvas.getContext('2d');
  let n = seed;
  const random = () => (n = (n * 16807) % 2147483647) / 2147483647;
  c.fillStyle = base;
  c.fillRect(0, 0, size, size);
  for (let i = 0; i < 2600; i++) { // grain
    c.fillStyle = random() < 0.5 ? 'rgba(255,255,255,.05)' : 'rgba(0,0,0,.08)';
    const r = random() * 3;
    c.fillRect(random() * size, random() * size, r, r);
  }
  for (let i = 0; i < 9; i++) { // veins
    c.strokeStyle = vein;
    c.lineWidth = 0.4 + random() * 1.3;
    c.beginPath();
    let x = random() * size, y = random() * size;
    c.moveTo(x, y);
    for (let k = 0; k < 9; k++) c.lineTo(x += (random() - 0.5) * 50, y += random() * 30);
    c.stroke();
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

// Rows of overlapping links, used only for its bumps.
function mailTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 64;
  const c = canvas.getContext('2d');
  c.fillStyle = '#222';
  c.fillRect(0, 0, 64, 64);
  c.lineWidth = 6;
  for (let row = -1; row < 5; row++) for (let i = -1; i < 5; i++) {
    c.strokeStyle = row % 2 ? '#fff' : '#bbb';
    c.beginPath();
    c.arc(i * 16 + (row % 2 ? 8 : 0), row * 16, 9, 0, PI);
    c.stroke();
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(11, 11);
  return texture;
}

const light = stoneTexture('#c9bda6', 'rgba(110,90,70,.4)', 11);
const dark = stoneTexture('#5d5766', 'rgba(200,190,225,.25)', 29);
const pale = stoneTexture('#cdd1d1', 'rgba(120,115,105,.18)', 7);
const black = stoneTexture('#585862', 'rgba(190,190,205,.12)', 17);
const links = mailTexture();
const suit = (map, trim, shine) => ({
  stone: new THREE.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 0.8, roughness: 0.72 - shine }),
  trim: new THREE.MeshStandardMaterial({ map, color: trim, roughness: 0.5 - shine, metalness: 0.12 + shine }), // the same stone, polished
  mail: new THREE.MeshStandardMaterial({ map, bumpMap: links, bumpScale: 3, roughness: 0.6 - shine }),
});
export const STONE = { w: suit(pale, '#ffffff', 0), b: suit(black, '#c9c9d6', 0.16) };
export const boardTextures = { light, dark };

// ---------- putting a figure together ----------

const SLOTS = ['stone', 'trim', 'mail'];

// Lay the stone's grain on each face from whichever side it faces most.
export function grain(geometry) {
  const g = geometry.index ? geometry.toNonIndexed() : geometry;
  const p = g.attributes.position, uv = new Float32Array(p.count * 2);
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  for (let i = 0; i < p.count; i += 3) {
    a.fromBufferAttribute(p, i);
    b.fromBufferAttribute(p, i + 1).sub(a);
    c.fromBufferAttribute(p, i + 2).sub(a);
    const n = b.cross(c), x = Math.abs(n.x), y = Math.abs(n.y), z = Math.abs(n.z);
    for (let k = i; k < i + 3; k++) {
      uv[k * 2] = x > y && x > z ? p.getZ(k) : p.getX(k);
      uv[k * 2 + 1] = y > x && y > z ? p.getZ(k) : p.getY(k);
    }
  }
  return new THREE.BufferGeometry().setAttribute('position', p).setAttribute('normal', g.attributes.normal).setAttribute('uv', new THREE.BufferAttribute(uv, 2));
}

const carved = {}; // each kind is carved once and its geometry shared

function carve(kind) {
  if (carved[kind]) return carved[kind];
  const parts = FIGURES[kind]();
  for (const part of Object.values(parts)) {
    for (const slot of SLOTS) {
      if (part[slot]) part[slot] = mergeGeometries(part[slot].map(grain));
    }
  }
  return carved[kind] = parts;
}

export function makePiece(letter) {
  const kind = letter.toLowerCase(), side = letter === kind ? 'b' : 'w';
  const piece = new THREE.Group();
  const parts = {};
  for (const [name, spec] of Object.entries(carve(kind))) {
    const part = new THREE.Group();
    for (const slot of SLOTS) {
      if (!spec[slot]) continue;
      const mesh = new THREE.Mesh(spec[slot], STONE[side][slot]);
      mesh.castShadow = mesh.receiveShadow = true;
      part.add(mesh);
    }
    if (spec.at) part.position.set(...spec.at);
    const { rest = 0, yaw = 0, splay = 0 } = spec;
    part.rotation.set(rest, yaw, splay);
    part.userData = { rest, yaw, splay };
    parts[name] = part;
  }
  // Limbs belong to the body, so the whole figure can lean and rear.
  for (const name of ['armL', 'armR', 'riderArm']) if (parts[name]) parts.body.add(parts[name]);
  if (parts.weapon) parts.armR.add(parts.weapon);
  piece.add(parts.body);
  piece.userData = { letter, kind, side, parts,
    // Horses stand at a slant, because a knight seen from behind is hard to make out.
    home: (side === 'w' ? PI : 0) + (kind === 'n' ? (side === 'w' ? -0.75 : 0.75) : 0) };
  piece.scale.setScalar(SCALE);
  piece.rotation.y = piece.userData.home;
  return piece;
}
