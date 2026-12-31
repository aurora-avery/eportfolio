// Fits the plate armour of the great suits to the small stone warriors of the board.
// Everything comes back as a flat list of shapes, each marked with what it is made of.

import * as THREE from 'three';
import * as armour from './armour.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const FINE = 0.3; // these are small, so they need far fewer facets
const MADE_OF = { steel: 'trim', dark: 'trim', leather: 'trim', brass: 'etched', etched: 'etched', mail: 'mail' };
const TINT = { dark: 0.03, leather: 0.3 };

export function mark(slot, geometry) {
  geometry.userData.slot = slot;
  return geometry;
}
// Plain gold: every point looks at the same bright spot of the engraving.
export function gold(...shapes) {
  for (const g of shapes) {
    mark('etched', g).userData.own = true;
    const uv = g.attributes.uv ?? new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2);
    for (let i = 0; i < uv.count; i++) uv.setXY(i, 0.5, 0.055);
    g.setAttribute('uv', uv);
  }
  return shapes;
}

// Runs one of the armourer's functions and marks what comes out.
function fit(make, change = g => g) {
  const all = [];
  armour.drawn(FINE, () => make((name, ...shapes) => {
    if (name === 'brass') gold(...shapes);
    for (const g of shapes) {
      mark(MADE_OF[name], g).userData.own = true; // it comes with its own colours and engraving
      if (TINT[name]) g.attributes.color.array.fill(TINT[name]);
      all.push(change(g));
    }
  }));
  return all;
}
const scaled = k => g => g.scale(k, k, k);

// A closed helmet; r is about half its width.
export const helm = (y, z = 0, r = 0.09, crested = true) => {
  const k = r / 0.1;
  return fit(add => armour.helm(add, crested), g => g.translate(0, -1.675, 0).scale(k, k, k).translate(0, y, z));
};

export function pauldron(x, y, z, r) {
  const s = Math.sign(x), k = r / 0.118, at = V(x * 0.96, y, z).divideScalar(k);
  return fit(add => armour.shoulderCap(s, at, at.clone().add(V(s * 0.09, -0.3, 0.01)), add), scaled(k));
}

// A leg from hip to foot, bending wherever the knee is.
export function leg(hip, knee, foot, r = 0.055) {
  const k = r / 0.066, [a, b, c] = [hip, knee, foot].map(p => V(...p).divideScalar(k)), s = Math.sign(hip[0]) || 1;
  c.y += 0.085;
  const ahead = b.clone().sub(a.clone().add(c).multiplyScalar(0.5)).add(V(0, 0, 0.04)).normalize();
  return fit(add => {
    add('dark', armour.between(a, b, 0.07, 0.05), armour.between(b, c, 0.046, 0.034));
    armour.legPlates(s, a, b, c, ahead, s * 0.25, add);
  }, scaled(k));
}

// An arm in its own space: the shoulder at the origin. `along` is the way the held thing points.
export function arm(s, elbow, hand, along, out, r) {
  const k = r / 0.046, e = V(...elbow).divideScalar(k), h = V(...hand).divideScalar(k), o = V(0, 0, 0);
  const lead = h.clone().sub(e).normalize();
  if (along) lead.addScaledVector(along, -lead.dot(along)).normalize();
  if (lead.lengthSq() < 0.1) lead.copy(out);
  const back = along ? along.clone().cross(lead).normalize() : out.clone().addScaledVector(lead, -out.dot(lead)).normalize();
  if (back.dot(out) < 0) back.negate();
  const wrist = h.clone().addScaledVector(lead, -0.085).addScaledVector(back, 0.032);
  return fit(add => {
    add('dark', armour.ball(0.07, 0, 0, 0), armour.between(o, e, 0.05, 0.042), armour.between(e, wrist, 0.042, 0.03));
    armour.armPlates(s, o, e, wrist, lead, back, out, add);
  }, scaled(k));
}

// A breastplate from throat to waist, so wide and so deep at the chest.
export function breastplate(top, waist, wide, deep) {
  const a = V(...top), b = V(...waist), tall = a.distanceTo(b);
  return fit(armour.cuirass, g => armour.swing([g.translate(0, -1.43, 0).scale(wide / 0.17, tall / 0.44, deep / 0.16)], a, b, V(0, 0, 1))[0]);
}

// Hoops round the hips from `top` down, and plates over the thighs if asked for.
export const skirt = (top, tall, wide, deep, thighs) =>
  fit(add => armour.hips((name, ...shapes) => { if (name !== 'mail') add(name, ...shapes); }, thighs), g => g.translate(0, -1.012, 0).scale(wide / 0.2, tall / 0.34, deep / 0.17).translate(0, top, 0));

// An engraved strip laid on any surface: f(u, v) runs along it and across it.
export const engraved = (f, long, n = 24) => {
  const tiles = Math.max(1, Math.round(long / 0.14));
  const g = mark('etched', armour.sheet(f, n, 2, () => 1, (u, v) => [u * tiles, v]));
  g.userData.own = true;
  return g;
};

// Darkens the crevices. The whole figure is dropped into a grid of little boxes, and
// each point looks around itself to see how many of them are in its way.
export function shade(pieces) { // [{ geometry, matrix }]
  const S = 0.022, NX = 72, NY = 100, NZ = 72, full = new Uint8Array(NX * NY * NZ);
  const slot = (x, y, z) => {
    const i = Math.floor(x / S) + NX / 2, j = Math.floor(y / S) + 4, k = Math.floor(z / S) + NZ / 2;
    return i < 0 || j < 0 || k < 0 || i >= NX || j >= NY || k >= NZ ? -1 : (j * NZ + k) * NX + i;
  };
  const world = pieces.map(({ geometry, matrix }) => [geometry.attributes.position.clone().applyMatrix4(matrix), geometry.attributes.normal.clone().transformDirection(matrix)]);
  const [a, b, c, q] = [V(), V(), V(), V()];
  for (const [p] of world) for (let i = 0; i < p.count; i += 3) {
    a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1); c.fromBufferAttribute(p, i + 2);
    const n = Math.min(12, Math.ceil(Math.max(a.distanceTo(b), b.distanceTo(c), c.distanceTo(a)) / S));
    for (let u = 0; u <= n; u++) for (let v = 0; v <= n - u; v++) {
      q.set(0, 0, 0).addScaledVector(a, u / n).addScaledVector(b, v / n).addScaledVector(c, (n - u - v) / n);
      const at = slot(q.x, q.y, q.z);
      if (at >= 0) full[at] = 1;
    }
  }
  const ways = Array.from({ length: 22 }, (_, i) => { // spread evenly over a ball
    const y = 1 - (i + 0.5) / 11, r = Math.sqrt(1 - y * y), t = i * 2.4;
    return [Math.cos(t) * r, y, Math.sin(t) * r];
  });
  pieces.forEach(({ geometry }, w) => {
    const [p, n] = world[w], color = geometry.attributes.color;
    const openness = (i, side) => {
      const nx = n.getX(i) * side, ny = n.getY(i) * side, nz = n.getZ(i) * side, x = p.getX(i) + nx * S * 1.6, y = p.getY(i) + ny * S * 1.6, z = p.getZ(i) + nz * S * 1.6;
      let open = 0, all = 0;
      for (const [dx, dy, dz] of ways) {
        const facing = dx * nx + dy * ny + dz * nz;
        if (facing < 0.15) continue;
        all += facing;
        let clear = 1;
        for (const far of [1.6, 3, 5, 8]) {
          const at = slot(x + dx * far * S, y + dy * far * S, z + dz * far * S);
          if (at >= 0 && full[at]) { clear = far / 11; break; }
        }
        open += facing * clear;
      }
      return all ? open / all : 1;
    };
    for (let i = 0; i < p.count; i++) {
      let open = openness(i, 1);
      if (open < 0.35) open = Math.max(open, openness(i, -1)); // a thin sheet is seen from its better side
      const light = 0.24 + 0.76 * open ** 1.15;
      color.setXYZ(i, color.getX(i) * light, color.getY(i) * light, color.getZ(i) * light);
    }
  });
}
