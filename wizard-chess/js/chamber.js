// The castle hall around the board: block walls with brick arches and sunlit
// windows, a flagstone floor, and what has been left lying about in it.
import * as THREE from 'three';
import { mergeGeometries } from '../vendor/BufferGeometryUtils.js';
import { grain, shapes } from './pieces.js';

const { box, tube, ring, ball, spike, bone, place, flesh, turned, leg, helm, pauldron } = shapes;
const { PI, sin, cos } = Math;
export const FLOOR = -0.5;
const HALF = 10.5, HIGH = 7.5; // from the middle of the board to each wall, and floor to rafters

// ---------- textures ----------

const canvasOf = size => {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  return canvas;
};

// Mottled grey that repeats without a seam: large stains down to fine grit.
const weathered = (() => {
  const size = 512, canvas = canvasOf(size), c = canvas.getContext('2d'), image = c.createImageData(size, size), sum = new Float32Array(size * size);
  for (const [cells, weight] of [[8, 0.7], [24, 0.6], [64, 0.7], [170, 0.7], [512, 0.6]]) {
    const grid = Float32Array.from({ length: cells * cells }, () => Math.random() - 0.5), ease = t => t * t * (3 - 2 * t);
    for (let y = 0; y < size; y++) {
      const v = y / size * cells, y0 = Math.floor(v), fy = ease(v - y0), top = y0 * cells, low = (y0 + 1) % cells * cells;
      for (let x = 0; x < size; x++) {
        const u = x / size * cells, x0 = Math.floor(u), x1 = (x0 + 1) % cells, fx = ease(u - x0);
        sum[y * size + x] += weight * ((grid[top + x0] * (1 - fx) + grid[top + x1] * fx) * (1 - fy) + (grid[low + x0] * (1 - fx) + grid[low + x1] * fx) * fy);
      }
    }
  }
  sum.forEach((v, i) => { const g = 128 + v * 105; image.data.set([g, g, g, 255], i * 4); });
  c.putImageData(image, 0, 0);
  return canvas;
})();

// Rows of rough stones, as a picture and as a height map. It tiles.
function masonry({ rows, wide, hue, sat, light, joint, wander, seed }) {
  const size = 1024, face = canvasOf(size), relief = canvasOf(size);
  const c = face.getContext('2d'), r = relief.getContext('2d');
  let n = seed;
  const random = () => (n = (n * 16807) % 2147483647) / 2147483647;
  c.fillStyle = `hsl(${hue} ${sat}% ${light * 0.28}%)`;
  c.fillRect(0, 0, size, size);
  r.fillStyle = '#000';
  r.fillRect(0, 0, size, size);
  const stone = (x, y, w, h) => {
    const g = joint / 2, wob = () => (random() - 0.5) * wander;
    const at = [[x + g + wob(), y + g + wob()], [x + w / 2, y + g + wob()], [x + w - g + wob(), y + g + wob()], [x + w - g + wob(), y + h / 2],
      [x + w - g + wob(), y + h - g + wob()], [x + w / 2, y + h - g + wob()], [x + g + wob(), y + h - g + wob()], [x + g + wob(), y + h / 2]];
    const tone = light * (0.78 + random() * 0.4), tint = hue + (random() - 0.5) * 14, height = 130 + random() * 60;
    for (const shift of [0, -size]) { // stones that run off one side come back on the other
      if (shift && x + w <= size) continue;
      for (const [k, ink] of [[c, `hsl(${tint} ${sat}% ${tone}%)`], [r, `rgb(${height} ${height} ${height})`]]) {
        k.save();
        k.translate(shift, 0);
        k.beginPath();
        at.forEach(([px, py], i) => k[i ? 'lineTo' : 'moveTo'](px, py));
        k.closePath();
        k.fillStyle = ink;
        k.fill();
        k.clip();
        for (const [width, dark] of [[30, 0.1], [17, 0.14], [7, 0.22]]) { // edges worn round
          k.lineWidth = width;
          k.strokeStyle = `rgb(0 0 0 / ${dark})`;
          k.stroke();
        }
        k.restore();
      }
    }
  };
  for (let row = 0, y = 0; row < rows; row++) {
    const h = size / rows;
    let x = random() * 0.8 * size / wide;
    const end = x + size;
    while (x < end - 1) {
      let w = size / wide * (0.65 + random() * 0.75);
      if (end - x - w < size / wide * 0.5) w = end - x;
      stone(x, y, w, h);
      x += w;
    }
    y += h;
  }
  for (const [k, strength] of [[c, 0.85], [r, 0.6]]) { // weathering
    k.globalCompositeOperation = 'overlay';
    k.globalAlpha = strength;
    for (const x of [0, size / 2]) for (const y of [0, size / 2]) k.drawImage(weathered, x, y);
  }
  return [face, relief].map((canvas, i) => {
    const texture = new THREE.CanvasTexture(canvas);
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    texture.anisotropy = 8;
    if (!i) texture.colorSpace = THREE.SRGBColorSpace;
    return texture;
  });
}

function material(look, across, extra) {
  const [map, bumpMap] = masonry(look);
  for (const t of [map, bumpMap]) t.repeat.set(1 / across, 1 / across); // `across` units to one tile
  return new THREE.MeshLambertMaterial({ map, bumpMap, bumpScale: 5, ...extra });
}

// Daylight through a leaded window: bright panes, soft at the edges.
function daylight() {
  const canvas = canvasOf(128), c = canvas.getContext('2d');
  c.filter = 'blur(3px)'; // where a browser lacks this, the edges are only sharper
  c.fillStyle = '#fff';
  for (let i = 0; i < 2; i++) for (let j = 0; j < 3; j++) c.fillRect(16 + i * 50, 12 + j * 36, 44, 30);
  return new THREE.CanvasTexture(canvas);
}
function beam() { // strong at the window, gone by the floor
  const canvas = canvasOf(64), c = canvas.getContext('2d'), g = c.createLinearGradient(0, 0, 0, 64);
  g.addColorStop(0, 'rgb(255 255 255 / 0.9)');
  g.addColorStop(1, 'rgb(255 255 255 / 0)');
  c.fillStyle = g;
  c.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(canvas);
}

// ---------- one wall, facing +z, its foot at y = 0 ----------

const ARCH = 2.6, SPRING = 1.4; // the archway: half its width, and where the curve begins
const WINDOWS = [-6.9, 6.9], SILL = 1.35;

const opening = (x, half, foot, spring) => {
  const path = new THREE.Path();
  path.moveTo(x - half, foot);
  path.lineTo(x - half, spring);
  path.absarc(x, spring, half, PI, 0, true);
  path.lineTo(x + half, foot);
  path.closePath();
  return path;
};

// Wedge-shaped bricks round an arch.
function archBricks(x, radius, spring, count, thick, z, deep) {
  return Array.from({ length: count }, (_, i) => {
    const a = (i + 0.5) / count * PI, w = PI * radius / count * 0.93;
    return box(w, thick * 0.94, deep, x + cos(a) * radius, spring + sin(a) * radius, z, 0, 0, a - PI / 2);
  });
}

function wall() {
  const outline = new THREE.Shape([[-HALF - 0.8, 0], [HALF + 0.8, 0], [HALF + 0.8, HIGH], [-HALF - 0.8, HIGH]].map(p => new THREE.Vector2(...p)));
  outline.holes = [opening(0, ARCH, 0.001, SPRING), ...WINDOWS.map(x => opening(x, 0.55, SILL, SILL + 1.35))];
  const blocks = [place(new THREE.ExtrudeGeometry(outline, { depth: 0.9, bevelEnabled: false, curveSegments: 14 }), 0, 0, -0.9),
    box(ARCH * 2 + 2, HIGH, 0.3, 0, HIGH / 2, -4.2), // the passage behind the arch
    box(0.3, HIGH, 3.4, -ARCH - 0.5, HIGH / 2, -2.6), box(0.3, HIGH, 3.4, ARCH + 0.5, HIGH / 2, -2.6)];
  const dressed = [];
  for (const side of [-1, 1]) { // a kerb runs along the wall on either side of the arch
    const long = HALF - ARCH - 0.5, x = side * (ARCH + 0.5 + long / 2);
    dressed.push(box(long, 0.24, 1.5, x, 0.12, 0.75), box(long + 0.12, 0.09, 1.62, x, 0.285, 0.75));
    for (let i = 0; i < 4; i++) dressed.push(box(0.62 + (i % 2) * 0.12, SPRING / 4 - 0.03, 0.5, side * (ARCH + 0.3), (i + 0.5) * SPRING / 4, 0.02)); // jambs
  }
  for (const x of WINDOWS) {
    dressed.push(box(1.5, 0.16, 0.5, x, SILL - 0.06, 0.05), ...archBricks(x, 0.68, SILL + 1.35, 9, 0.25, 0, 0.22));
    for (const side of [-1, 1]) for (let i = 0; i < 4; i++) dressed.push(box(0.25 + (i % 2) * 0.09, 0.31, 0.22, x + side * 0.68, SILL + 0.17 + i * 0.335, 0));
  }
  const bricks = [...archBricks(0, ARCH + 0.13, SPRING, 34, 0.26, -0.18, 0.5), ...archBricks(0, ARCH + 0.4, SPRING, 38, 0.26, -0.08, 0.5), ...archBricks(0, ARCH + 0.67, SPRING, 42, 0.26, 0.02, 0.5)];
  return { blocks, dressed, bricks };
}

// Round columns in the corners, where the arches of the hall would meet.
const corner = () => [box(1.5, 0.35, 1.5, 0, 0.175, 0), turned([[0.68, 0], [0.7, 0.1], [0.56, 0.24], [0.52, 0.34]], 0, 0.35, 0), tube(0.5, 0.52, 4.6, 0, 2.95, 0),
  turned([[0.5, 0], [0.56, 0.06], [0.54, 0.16], [0.8, 0.5]], 0, 5.1, 0), box(1.7, 0.3, 1.7, 0, 5.75, 0), box(1.2, HIGH - 5.9, 1.2, 0, 5.9 + (HIGH - 5.9) / 2, 0)];

// ---------- what stands along the walls ----------

function suitOfArmour() {
  const head = helm(1.42, 0.01, 0.1);
  const arm = side => [bone([side * 0.2, 1.22, 0], [side * 0.27, 0.98, -0.02], 0.055, 0.045), ball(0.055, side * 0.27, 0.98, -0.02),
    bone([side * 0.27, 0.98, -0.02], [side * 0.24, 0.76, 0.08], 0.05, 0.036), ball(0.048, side * 0.24, 0.75, 0.085)];
  return [...leg([0.085, 0.72, 0], [0.1, 0.4, 0.04], [0.11, 0, 0], 0.062), ...leg([-0.085, 0.72, 0], [-0.1, 0.4, 0.04], [-0.11, 0, 0], 0.062),
    flesh([[0, 0.72, 0, 0.13, 0.1], [0, 0.86, 0, 0.115, 0.09], [0, 1.05, 0.015, 0.17, 0.135], [0, 1.2, 0, 0.165, 0.1], [0, 1.31, 0, 0.06, 0.055]], 12),
    turned([[0.13, 0.12], [0.2, 0], [0.18, 0]], 0, 0.7, 0), ...arm(1), ...arm(-1), ...pauldron(0.2, 1.22, 0, 0.1), ...pauldron(-0.2, 1.22, 0, 0.1),
    ...head.stone, ...head.trim, tube(0.016, 0.016, 1.9, -0.24, 0.95, 0.1), spike(0.035, 0.24, -0.24, 2.0, 0.1), box(0.02, 0.2, 0.17, -0.24, 1.75, 0.19)]
    .map(g => g.scale(1.45, 1.45, 1.45));
}

// An empty picture frame leaning on the wall. x, how far out its foot is, size, turn.
function frame(x, out, w, h, turn = 0, y = 0.33) {
  const t = 0.09, parts = [box(w, t, 0.07, 0, t / 2, 0), box(w, t, 0.07, 0, h - t / 2, 0), box(t, h, 0.07, -w / 2 + t / 2, h / 2, 0), box(t, h, 0.07, w / 2 - t / 2, h / 2, 0),
    box(w - 0.1, 0.03, 0.1, 0, t + 0.02, 0), box(w - 0.1, 0.03, 0.1, 0, h - t - 0.02, 0)];
  return parts.map(g => place(place(g, 0, 0, 0, -0.2), x, y, out, 0, turn));
}

const globe = (x, z, y = 0.33) => ({
  wood: [ball(0.46, x, y + 1.72, z)],
  iron: [ring(0.55, 0.022, x, y + 1.72, z, 0, 0.5, 0.35), ring(0.52, 0.018, x, y + 1.72, z, PI / 2), tube(0.02, 0.02, 1.25, x, y + 1.72, z, 0, 0, 0.35), tube(0.03, 0.03, 0.75, x, y + 0.85, z),
    ...[0, 1, 2].map(i => bone([x, y + 0.6, z], [x + sin(i * 2.1) * 0.36, y, z + cos(i * 2.1) * 0.36], 0.028, 0.02))],
});

// Four different arrangements, one for each wall.
function furniture(which) {
  const iron = [], wood = [], gilt = [];
  const suit = (x, turn) => {
    wood.push(box(0.95, 0.16, 0.8, x, 0.41, 0.72), box(0.82, 0.08, 0.68, x, 0.53, 0.72));
    iron.push(...suitOfArmour().map(g => place(g, x, 0.57, 0.72, 0, turn)));
  };
  if (which === 0) {
    suit(-4.35, 0.2);
    suit(4.35, -0.2);
    gilt.push(...frame(8.75, 0.62, 1.25, 2.2, -0.1), ...frame(-9.1, 0.6, 1.1, 1.7, 0.12));
    wood.push(...frame(8.1, 1.0, 1.0, 1.35, 0.15), ...frame(-8.45, 0.95, 0.85, 1.1, -0.2));
  } else if (which === 1) {
    const g = globe(4.7, 0.8);
    wood.push(...g.wood, ...frame(-4.2, 0.75, 1.3, 1.9, 0.1));
    iron.push(...g.iron);
    gilt.push(...frame(-5.0, 1.05, 0.9, 1.25, 0.25));
    suit(8.9, -0.35);
  } else if (which === 2) {
    suit(4.5, 0);
    const g = globe(-4.6, 0.8);
    wood.push(...g.wood, ...frame(8.9, 0.7, 1.2, 1.6));
    iron.push(...g.iron);
  } else {
    suit(-8.9, 0.35);
    gilt.push(...frame(4.3, 0.65, 1.4, 2.1, -0.08), ...frame(-4.4, 0.65, 1.2, 1.7, 0.1));
    wood.push(...frame(5.1, 1.0, 0.9, 1.2, -0.25));
  }
  return { iron, wood, gilt };
}

// ---------- putting it together ----------

const PALETTE = {
  blocks: { rows: 7, wide: 4.5, hue: 62, sat: 9, light: 44, joint: 9, wander: 15, seed: 5 },
  dressed: { rows: 3, wide: 2, hue: 50, sat: 12, light: 56, joint: 6, wander: 5, seed: 23 },
  carved: { rows: 1, wide: 1, hue: 48, sat: 13, light: 60, joint: 0, wander: 0, seed: 7 },
  flags: { rows: 4, wide: 3, hue: 48, sat: 14, light: 35, joint: 6, wander: 5, seed: 41 },
};

export class Chamber {
  constructor() {
    this.group = new THREE.Group();
    this.group.position.y = FLOOR;
    const stuff = {
      blocks: material(PALETTE.blocks, 4.4), dressed: material(PALETTE.dressed, 2.6),
      bricks: null, iron: new THREE.MeshStandardMaterial({ color: '#6f7a86', roughness: 0.38, metalness: 0.3 }),
      wood: new THREE.MeshStandardMaterial({ color: '#5c4a33', roughness: 0.75 }),
      gilt: new THREE.MeshStandardMaterial({ color: '#b08a45', roughness: 0.5, metalness: 0.35 }),
    };
    stuff.bricks = stuff.dressed.clone();
    stuff.bricks.color.set('#b08066');
    this.stone = material(PALETTE.carved, 3.4, { bumpScale: 1.5 }); // for the torches, lifted a little where their own fire cannot reach
    Object.assign(this.stone, { emissiveMap: this.stone.map, emissiveIntensity: 0.16 });
    this.stone.emissive.set('#fff0dc');

    const flags = material(PALETTE.flags, 9);
    const floor = new THREE.Mesh(grain(new THREE.PlaneGeometry(HALF * 2 + 9, HALF * 2 + 9).rotateX(-PI / 2)), flags);
    floor.receiveShadow = true;
    this.group.add(floor);

    const mesh = (list, name) => new THREE.Mesh(mergeGeometries(list.map(grain)), stuff[name]);
    const fabric = Object.entries(wall()).map(([name, list]) => [mergeGeometries(list.map(grain)), stuff[name]]);
    const pane = new THREE.MeshBasicMaterial({ color: '#fff3d6', fog: false });
    const additive = (map, opacity) => new THREE.MeshBasicMaterial({ map, color: '#ffe9bd', opacity, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
    const patch = additive(daylight(), 0.5), shaft = additive(beam(), 0.13);

    this.walls = [0, 1, 2, 3].map(i => {
      const side = new THREE.Group(), turn = i * PI / 2;
      side.rotation.y = turn;
      side.position.set(-sin(turn) * HALF, 0, -cos(turn) * HALF);
      fabric.forEach(([geometry, stone]) => side.add(new THREE.Mesh(geometry, stone)));
      for (const [name, list] of Object.entries(furniture(i))) if (list.length) side.add(mesh(list, name));
      for (const x of WINDOWS) {
        const glass = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 2), pane);
        glass.position.set(x, SILL + 0.95, -0.7);
        side.add(glass);
        if (i % 2) continue; // the sun is on one side of the castle only
        const lit = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 2.6), patch);
        lit.rotation.set(-PI / 2, 0, 0.16);
        lit.position.set(x + 0.5, 0.012, 3.5);
        // The slanting light between the window and its patch on the floor.
        const from = [SILL + 1.9, 0], to = [0, 4.6], length = Math.hypot(from[0], to[1]);
        const ray = new THREE.Mesh(new THREE.PlaneGeometry(1.15, length), shaft);
        ray.position.set(x + 0.25, from[0] / 2, to[1] / 2);
        ray.rotation.x = -Math.atan2(to[1], from[0]);
        side.add(lit, ray);
      }
      this.group.add(side);
      return side;
    });

    const pillar = mergeGeometries(corner().map(grain));
    this.corners = [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([x, z]) => {
      const post = new THREE.Mesh(pillar, stuff.dressed);
      post.position.set(x * (HALF - 0.7), 0, z * (HALF - 0.7));
      this.group.add(post);
      return post;
    });

    // Rafters and boards overhead, for anyone who looks up from low down.
    const roof = [box(HALF * 2 + 2, 0.12, HALF * 2 + 2, 0, HIGH + 0.4, 0)];
    for (let i = -4; i <= 4; i++) roof.push(box(0.34, 0.5, HALF * 2 + 2, i * 2.4, HIGH + 0.1, 0));
    this.roof = mesh(roof, 'wood');
    this.group.add(this.roof);
  }

  // Whatever would stand between the camera and the board steps aside.
  update(eye) {
    const near = HALF - 1.8;
    const out = [eye.z < -near, eye.x < -near, eye.z > near, eye.x > near];
    this.walls.forEach((side, i) => { side.visible = !out[i]; });
    this.corners.forEach(({ position: p }, i) => {
      this.corners[i].visible = !(p.z < 0 ? out[0] : out[2]) && !(p.x < 0 ? out[1] : out[3]);
    });
    this.roof.visible = eye.y < HIGH + FLOOR - 0.6;
  }
}
