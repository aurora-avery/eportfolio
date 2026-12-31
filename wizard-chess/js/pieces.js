// Carves the six kinds of piece out of simple shapes.
//
// Every figure faces +z and is built from parts that can move on their own:
//   body, armL, armR, and weapon (held in armR's hand)
// An arm hangs straight down at rotation.x = 0, points forward at -90 degrees
// and straight up at -180 degrees. A weapon points forward out of the hand.

import * as THREE from 'three';
import { mergeGeometries } from '../vendor/BufferGeometryUtils.js';

const { PI } = Math;
const SCALE = 1.12;
export const HEIGHT = { p: 1.0, r: 1.25, n: 1.4, b: 1.65, q: 1.75, k: 1.9 };

// ---------- shapes ----------

function place(geometry, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
  geometry.applyMatrix4(new THREE.Matrix4().compose(
    new THREE.Vector3(x, y, z),
    new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)),
    new THREE.Vector3(1, 1, 1)));
  return geometry;
}
const box = (w, h, d, ...at) => place(new THREE.BoxGeometry(w, h, d), ...at);
const ball = (r, ...at) => place(new THREE.SphereGeometry(r, 16, 12), ...at);
const tube = (top, bottom, h, ...at) => place(new THREE.CylinderGeometry(top, bottom, h, 14), ...at);
const ring = (r, thick, ...at) => place(new THREE.TorusGeometry(r, thick, 8, 24), ...at);
// A shape spun round the vertical axis from [radius, height] pairs.
const turned = (pairs, sides = 28) =>
  new THREE.LatheGeometry(pairs.map(([r, y]) => new THREE.Vector2(r, y)), sides);

const plinth = (r = 0.35) => turned([[0, 0], [r, 0], [r, 0.05], [r - 0.03, 0.07], [r - 0.03, 0.1], [r - 0.07, 0.13], [0, 0.13]]);

function blade(length, width) {
  const h = width / 2;
  const outline = new THREE.Shape([[-h, 0], [h, 0], [h, length - width * 1.4], [0, length], [-h, length - width * 1.4]]
    .map(([x, y]) => new THREE.Vector2(x, y)));
  const g = new THREE.ExtrudeGeometry(outline, { depth: 0.012, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.01, bevelSegments: 1 });
  return place(g, 0, 0, 0.02, PI / 2, 0, 0); // point it forward
}
const sword = (length, width) => [
  blade(length, width),
  box(width * 3.4, 0.03, 0.035, 0, 0, 0.01),
  tube(0.017, 0.017, 0.14, 0, 0, -0.07, PI / 2),
  ball(0.03, 0, 0, -0.15),
];
const arm = (length, r = 0.05) => [
  ball(r * 1.35), tube(r, r * 0.85, length, 0, -length / 2, 0), ball(r * 1.05, 0, -length, 0),
];

// ---------- the six figures ----------
// stone: carved from the army's own stone. trim: metal fittings.

const FIGURES = {
  // A foot soldier with a round shield and a short sword.
  p: () => ({
    body: {
      stone: [plinth(0.31),
        turned([[0, 0.12], [0.2, 0.12], [0.19, 0.2], [0.13, 0.4], [0.15, 0.52], [0.16, 0.58], [0.07, 0.64], [0, 0.65]]),
        ball(0.095, 0, 0.71, 0)],
      trim: [place(new THREE.SphereGeometry(0.118, 18, 10, 0, PI * 2, 0, PI * 0.52), 0, 0.72, 0),
        ring(0.118, 0.016, 0, 0.72, 0, PI / 2), box(0.022, 0.1, 0.022, 0, 0.7, 0.112),
        place(new THREE.TorusGeometry(0.115, 0.024, 6, 14, PI), 0, 0.745, 0, 0, PI / 2),
        ring(0.142, 0.016, 0, 0.42, 0, PI / 2)],
    },
    armL: { at: [0.17, 0.55, 0], rest: -0.95, stone: arm(0.19, 0.04),
      trim: [tube(0.14, 0.14, 0.025, 0, -0.2, 0.05, 0.95 - PI / 2 + PI), ball(0.035, 0, -0.18, 0.075)] },
    armR: { at: [-0.17, 0.55, 0], rest: -1.0, stone: arm(0.19, 0.04) },
    weapon: { at: [0, -0.2, 0], rest: -0.35, trim: sword(0.36, 0.045) },
  }),

  // A castle tower.
  r: () => {
    const merlons = [], slits = [];
    for (let i = 0; i < 8; i++) {
      const a = i / 8 * PI * 2;
      merlons.push(box(0.13, 0.15, 0.09, Math.sin(a) * 0.27, 1.05, Math.cos(a) * 0.27, 0, a));
    }
    for (let i = 0; i < 4; i++) {
      const a = i / 4 * PI * 2 + PI / 4;
      slits.push(box(0.035, 0.15, 0.03, Math.sin(a) * 0.225, 0.68, Math.cos(a) * 0.225, 0, a));
    }
    return { body: {
      stone: [plinth(0.37),
        turned([[0, 0.12], [0.31, 0.12], [0.28, 0.22], [0.235, 0.4], [0.225, 0.76], [0.25, 0.8], [0.32, 0.9], [0.32, 0.98], [0.23, 0.98], [0.22, 0.9], [0, 0.9]]),
        ...merlons],
      trim: [box(0.17, 0.2, 0.04, 0, 0.24, 0.262, -0.15), tube(0.085, 0.085, 0.04, 0, 0.34, 0.245, PI / 2 - 0.15),
        ring(0.235, 0.018, 0, 0.5, 0, PI / 2), ...slits],
    } };
  },

  // A war horse, reared up with its front hooves in the air.
  n: () => {
    const outline = new THREE.Shape();
    outline.moveTo(-0.22, 0.1);
    outline.lineTo(0.17, 0.1);
    outline.bezierCurveTo(0.22, 0.3, 0.2, 0.45, 0.11, 0.62);   // chest
    outline.bezierCurveTo(0.1, 0.7, 0.13, 0.73, 0.18, 0.72);    // throat
    outline.bezierCurveTo(0.25, 0.7, 0.29, 0.66, 0.36, 0.68);   // jaw
    outline.bezierCurveTo(0.41, 0.72, 0.4, 0.79, 0.36, 0.83);   // muzzle
    outline.bezierCurveTo(0.25, 0.93, 0.2, 1.05, 0.08, 1.1);    // brow
    outline.bezierCurveTo(-0.1, 1.1, -0.2, 0.95, -0.2, 0.75);   // crest
    outline.bezierCurveTo(-0.2, 0.55, -0.28, 0.35, -0.22, 0.1); // back
    const horse = new THREE.ExtrudeGeometry(outline, { depth: 0.13, bevelEnabled: true, bevelSize: 0.045, bevelThickness: 0.06, bevelSegments: 4, curveSegments: 10 });
    horse.translate(0, 0, -0.065);
    horse.rotateY(-PI / 2); // drawn sideways, so turn the nose to +z
    const mane = [];
    for (let i = 0; i < 7; i++) {
      const t = i / 6;
      mane.push(box(0.07, 0.13, 0.09, 0, 1.12 - t * 0.55, -0.02 - Math.sin(t * PI * 0.62) * 0.24, 0.5 - t * 0.9));
    }
    const leg = () => [ball(0.075), tube(0.06, 0.045, 0.22, 0, -0.1, 0), ball(0.05, 0, -0.21, 0),
      tube(0.04, 0.035, 0.18, 0, -0.27, -0.06, 0.75), tube(0.045, 0.06, 0.07, 0, -0.34, -0.13, 0.75)];
    return {
      body: {
        stone: [plinth(0.36), horse, ...mane,
          place(new THREE.ConeGeometry(0.045, 0.15, 8), 0.06, 1.17, 0.05, -0.1), place(new THREE.ConeGeometry(0.045, 0.15, 8), -0.06, 1.17, 0.05, -0.1)],
        trim: [box(0.27, 0.03, 0.035, 0, 0.83, 0.27, 0.6), box(0.27, 0.035, 0.03, 0, 0.99, 0.12, 0.5),
          box(0.262, 0.028, 0.2, 0, 0.91, 0.19, 0.85), ball(0.028, 0.115, 0.95, 0.17), ball(0.028, -0.115, 0.95, 0.17),
          box(0.3, 0.06, 0.4, 0, 0.36, -0.01, -0.1)],
      },
      armL: { at: [0.1, 0.45, 0.17], rest: -1.25, stone: leg() },
      armR: { at: [-0.1, 0.45, 0.17], rest: -0.85, stone: leg() },
    };
  },

  // A robed bishop with a tall mitre and a crook.
  b: () => {
    const mitre = turned([[0.1, 0], [0.135, 0.1], [0.12, 0.2], [0.05, 0.31], [0, 0.35]]);
    mitre.scale(1, 1, 0.75);
    return {
      body: {
        stone: [plinth(0.33),
          turned([[0, 0.12], [0.26, 0.12], [0.22, 0.22], [0.15, 0.6], [0.14, 0.8], [0.17, 0.92], [0.08, 1.0], [0, 1.01]]),
          ball(0.1, 0, 1.07, 0), place(mitre, 0, 1.12, 0), tube(0.07, 0.015, 0.16, 0, 0.97, 0.075, 0.25)],
        trim: [box(0.055, 0.62, 0.02, 0, 0.56, 0.178, -0.13), ring(0.108, 0.016, 0, 1.13, 0, PI / 2),
          box(0.03, 0.22, 0.02, 0, 1.3, 0.085, -0.22), box(0.1, 0.03, 0.02, 0, 1.31, 0.085, -0.22), ring(0.165, 0.02, 0, 0.91, 0, PI / 2)],
      },
      armL: { at: [0.17, 0.88, 0], rest: -1.35, stone: arm(0.27, 0.05) },
      armR: { at: [-0.17, 0.88, 0], rest: -1.0, stone: arm(0.27, 0.05) },
      // Upright in the hand: its length runs along the hand's "forward".
      weapon: { at: [0, -0.28, 0], rest: 1.0 - PI / 2, trim: [
        tube(0.018, 0.018, 1.2, 0, 0, -0.08, PI / 2),
        place(new THREE.TorusGeometry(0.085, 0.018, 8, 20, PI * 1.45), 0, 0.075, 0.55, 0, PI / 2, -PI * 0.2),
        ball(0.035, 0, 0.07, 0.55)] },
    };
  },

  // A queen in a sweeping gown, with a long thin sword.
  q: () => {
    const points = [];
    for (let i = 0; i < 9; i++) {
      const a = i / 9 * PI * 2;
      points.push(place(new THREE.ConeGeometry(0.026, 0.15, 6), Math.sin(a) * 0.115, 1.42, Math.cos(a) * 0.115, Math.cos(a) * 0.22, 0, -Math.sin(a) * 0.22),
        ball(0.018, Math.sin(a) * 0.133, 1.5, Math.cos(a) * 0.133));
    }
    return {
      body: {
        stone: [plinth(0.36),
          turned([[0, 0.12], [0.31, 0.12], [0.27, 0.2], [0.19, 0.45], [0.1, 0.74], [0.105, 0.8], [0.15, 0.96], [0.14, 1.04], [0.05, 1.12], [0.05, 1.18], [0, 1.18]]),
          ball(0.095, 0, 1.24, 0), ball(0.075, 0, 1.24, -0.075),
          place(new THREE.CylinderGeometry(0.2, 0.13, 0.2, 18, 1, true, PI * 0.65, PI * 0.7), 0, 1.16, 0)],
        trim: [ring(0.11, 0.02, 0, 0.76, 0, PI / 2), tube(0.115, 0.1, 0.05, 0, 1.335, 0), ...points,
          ring(0.3, 0.014, 0, 0.16, 0, PI / 2), box(0.02, 0.13, 0.015, 0, 0.68, 0.125, -0.25)],
      },
      armL: { at: [0.16, 1.0, 0], rest: -0.45, stone: arm(0.3, 0.04) },
      armR: { at: [-0.16, 1.0, 0], rest: -0.85, stone: arm(0.3, 0.04) },
      weapon: { at: [0, -0.31, 0], rest: 0.95, trim: sword(0.62, 0.042) },
    };
  },

  // A heavy, bearded king who leans on a greatsword.
  k: () => {
    const crown = [];
    for (let i = 0; i < 6; i++) {
      const a = i / 6 * PI * 2;
      crown.push(box(0.06, 0.11, 0.022, Math.sin(a) * 0.118, 1.5, Math.cos(a) * 0.118, 0, a));
    }
    return {
      body: {
        stone: [plinth(0.37),
          turned([[0, 0.12], [0.3, 0.12], [0.28, 0.25], [0.21, 0.6], [0.2, 0.8], [0.25, 1.02], [0.23, 1.12], [0.08, 1.2], [0, 1.21]]),
          ball(0.11, 0, 1.31, 0), place(new THREE.ConeGeometry(0.095, 0.3, 10), 0, 1.16, 0.1, PI - 0.22),
          ball(0.105, 0.24, 1.08, 0), ball(0.105, -0.24, 1.08, 0)],
        trim: [tube(0.128, 0.115, 0.07, 0, 1.42, 0), ...crown, box(0.03, 0.17, 0.03, 0, 1.62, 0), box(0.11, 0.03, 0.03, 0, 1.64, 0),
          place(new THREE.SphereGeometry(0.105, 14, 8, 0, PI * 2, 0, PI / 2), 0, 1.45, 0), ring(0.21, 0.028, 0, 0.72, 0, PI / 2),
          ring(0.112, 0.016, 0.24, 1.09, 0, PI / 2), ring(0.112, 0.016, -0.24, 1.09, 0, PI / 2)],
      },
      armL: { at: [0.22, 1.05, 0.04], rest: -0.8, splay: -0.42, stone: arm(0.34, 0.06) },
      armR: { at: [-0.22, 1.05, 0.04], rest: -0.8, splay: 0.42, stone: arm(0.34, 0.06) },
      weapon: { at: [0.02, -0.36, 0.02], rest: 0.8 + PI / 2, trim: sword(0.72, 0.075) },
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

const light = stoneTexture('#c9bda6', 'rgba(110,90,70,.4)', 11);
const dark = stoneTexture('#5d5766', 'rgba(200,190,225,.25)', 29);
export const STONE = {
  w: {
    stone: new THREE.MeshStandardMaterial({ map: light, bumpMap: light, bumpScale: 1.2, roughness: 0.78 }),
    trim: new THREE.MeshStandardMaterial({ color: '#4f9c88', roughness: 0.42, metalness: 0.55 }), // weathered copper
  },
  b: {
    stone: new THREE.MeshStandardMaterial({ map: dark, bumpMap: dark, bumpScale: 1.2, roughness: 0.5 }),
    trim: new THREE.MeshStandardMaterial({ color: '#b8323a', roughness: 0.4, metalness: 0.5 }), // red iron
  },
};
export const boardTextures = { light, dark };

// ---------- putting a figure together ----------

const carved = {}; // each kind is carved once and its geometry shared

function carve(kind) {
  if (carved[kind]) return carved[kind];
  const parts = FIGURES[kind]();
  for (const part of Object.values(parts)) {
    for (const slot of ['stone', 'trim']) {
      if (part[slot]) part[slot] = mergeGeometries(part[slot].map(g => g.index ? g.toNonIndexed() : g));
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
    for (const slot of ['stone', 'trim']) {
      if (!spec[slot]) continue;
      const mesh = new THREE.Mesh(spec[slot], STONE[side][slot]);
      mesh.castShadow = mesh.receiveShadow = true;
      part.add(mesh);
    }
    if (spec.at) part.position.set(...spec.at);
    part.rotation.x = spec.rest ?? 0;
    part.rotation.z = spec.splay ?? 0;
    part.userData = { rest: spec.rest ?? 0, splay: spec.splay ?? 0 };
    parts[name] = part;
  }
  // Limbs belong to the body, so the whole figure can lean and rear.
  for (const name of ['armL', 'armR']) if (parts[name]) parts.body.add(parts[name]);
  if (parts.weapon) parts.armR.add(parts.weapon);
  piece.add(parts.body);
  piece.userData = { letter, kind, side, parts, 
    // Horses stand at a slant, because a knight seen from behind is hard to make out.
    home: (side === 'w' ? PI : 0) + (kind === 'n' ? (side === 'w' ? -0.75 : 0.75) : 0) };
  piece.scale.setScalar(SCALE);
  piece.rotation.y = piece.userData.home;
  return piece;
}
