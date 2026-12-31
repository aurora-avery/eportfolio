// The castle dungeon around the board: damp block walls under a ribbed vault,
// barred arches, windows that look out into a dark lake, and what has been
// left lying about.
import * as THREE from 'three';
import { mergeGeometries } from '../vendor/BufferGeometryUtils.js';
import { dotTexture } from './effects.js';
import { grain, shapes } from './pieces.js';

const { box, tube, ring, ball, spike, bone, place, flesh, turned, leg, helm, pauldron } = shapes;
const { PI, sin, cos } = Math;
export const FLOOR = -0.5;
const HALF = 10.5, HIGH = 7.5; // from the middle of the board to each wall, and floor to vault

// ---------- textures ----------

// Twice as sharp on a computer as on a phone, which has less memory to spare.
const SHARP = Math.min(screen.width, screen.height) < 700 ? 1024 : 2048;

const canvasOf = size => {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  return canvas;
};

// Rough values that repeat without a seam, from broad stains down to fine grit.
const CLOUD = 512;
function cloud(octaves) {
  const size = CLOUD, sum = new Float32Array(size * size);
  for (const [cells, weight] of octaves) {
    const grid = Float32Array.from({ length: cells * cells }, () => Math.random() - 0.5), ease = t => t * t * (3 - 2 * t);
    for (let y = 0; y < size; y++) {
      const v = y / size * cells, y0 = Math.floor(v), fy = ease(v - y0), top = y0 * cells, low = (y0 + 1) % cells * cells;
      for (let x = 0; x < size; x++) {
        const u = x / size * cells, x0 = Math.floor(u), x1 = (x0 + 1) % cells, fx = ease(u - x0);
        sum[y * size + x] += weight * ((grid[top + x0] * (1 - fx) + grid[top + x1] * fx) * (1 - fy) + (grid[low + x0] * (1 - fx) + grid[low + x1] * fx) * fy);
      }
    }
  }
  return sum;
}
const stains = cloud([[5, 1], [13, 0.6], [37, 0.35]]);
const chips = cloud([[20, 0.6], [51, 0.7], [128, 0.6], [256, 0.5], [512, 0.4]]);

// Rows of rough stones: a picture, and a normal map that gives them relief. It
// tiles. `moss` is how much grows in the damp places.
function masonry({ rows, wide, hue, sat, light, joint, wander, seed, moss, sharp = SHARP }) {
  const size = 1024, face = canvasOf(sharp), relief = canvasOf(sharp); // drawn as if 1024 wide
  const [c, r] = [face, relief].map(canvas => canvas.getContext('2d', { willReadFrequently: true }));
  for (const k of [c, r]) k.scale(sharp / size, sharp / size);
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
        for (const [width, dark] of k === c ? [[14, 0.12], [5, 0.2]] : [[40, 0.07], [30, 0.08], [21, 0.1], [14, 0.13], [8, 0.17], [4, 0.22]]) { // edges worn round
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

  // Now pixel by pixel: chips and stains, dirt in the hollows, moss where it is damp.
  const image = c.getImageData(0, 0, sharp, sharp), raised = r.getImageData(0, 0, sharp, sharp), px = image.data;
  const heights = new Float32Array(sharp * sharp), mask = CLOUD - 1;
  for (let y = 0, i = 0; y < sharp; y++) {
    for (let x = 0; x < sharp; x++, i++) {
      // Two sizes of chip, so that neither pattern is seen to repeat.
      const chip = chips[(y & mask) * CLOUD + (x & mask)] + chips[((y >> 2) & mask) * CLOUD + ((x >> 2) & mask)];
      const stain = stains[((y * CLOUD / sharp) | 0) * CLOUD + ((x * CLOUD / sharp) | 0)];
      const h = raised.data[i * 4] / 255;
      heights[i] = h + chip * 0.09;
      const shade = Math.max(0.12, (0.42 + h * 0.8) * (1 + chip * 0.55 + stain * 0.55));
      const green = Math.max(0, Math.min(1, (stain * 1.5 + chip * 0.5 + 0.5 - h) * 2.2)) * moss;
      for (let k = 0; k < 3; k++) {
        const stone = px[i * 4 + k] * shade;
        px[i * 4 + k] = stone + ([34, 46, 24][k] * (1 + chip * 0.8) - stone) * green;
      }
    }
  }
  const slope = sharp / 1024 * 5, wrap = sharp - 1;
  for (let y = 0, i = 0; y < sharp; y++) {
    const up = ((y - 1) & wrap) * sharp, down = ((y + 1) & wrap) * sharp;
    for (let x = 0; x < sharp; x++, i++) {
      const nx = (heights[y * sharp + ((x - 1) & wrap)] - heights[y * sharp + ((x + 1) & wrap)]) * slope;
      const ny = (heights[down + x] - heights[up + x]) * slope, long = 127 / Math.sqrt(nx * nx + ny * ny + 1);
      raised.data[i * 4] = 128 + nx * long;
      raised.data[i * 4 + 1] = 128 + ny * long;
      raised.data[i * 4 + 2] = 128 + long;
    }
  }
  c.putImageData(image, 0, 0);
  r.putImageData(raised, 0, 0);
  return [face, relief].map((canvas, i) => {
    const texture = new THREE.CanvasTexture(canvas);
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    texture.anisotropy = 8;
    if (!i) texture.colorSpace = THREE.SRGBColorSpace;
    return texture;
  });
}

// `across` is how many units one tile covers. Wet stone shines, the rest is dull.
function material(look, across, wet) {
  const [map, normalMap] = masonry(look);
  for (const t of [map, normalMap]) t.repeat.set(1 / across, 1 / across);
  return wet ? new THREE.MeshStandardMaterial({ map, normalMap, roughness: 0.5 }) : new THREE.MeshLambertMaterial({ map, normalMap });
}

// A leaded window with the lake behind it: murky green, a little lighter above.
function lakeWindow() {
  const w = 256, h = 448, canvas = canvasOf(w), c = canvas.getContext('2d');
  canvas.height = h;
  const water = c.createLinearGradient(0, 0, 0, h);
  water.addColorStop(0, '#2c5a50');
  water.addColorStop(0.5, '#123530');
  water.addColorStop(1, '#05100f');
  c.fillStyle = water;
  c.fillRect(0, 0, w, h);
  c.lineWidth = 5;
  const step = 43;
  for (let y = -1; y < h / step + 1; y++) for (let x = -1; x < w / step + 1; x++) {
    const cx = (x + (y % 2 ? 0.5 : 0)) * step, cy = y * step * 0.8, v = Math.random();
    c.beginPath();
    for (const [dx, dy] of [[0, -0.8], [0.5, 0], [0, 0.8], [-0.5, 0]]) c.lineTo(cx + dx * step, cy + dy * step);
    c.closePath();
    c.fillStyle = v < 0.5 ? `rgb(0 0 0 / ${v * 0.6})` : `rgb(130 210 180 / ${(v - 0.5) * 0.22})`;
    c.fill();
    c.strokeStyle = '#030605';
    c.stroke();
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

// ---------- one wall, facing +z, its foot at y = 0 ----------

const RIB = 5.55, CAPITAL = 4.7; // where the vault's ribs stand, and how high they start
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
  // Slim shafts between the arch and the windows, which carry the vault.
  for (const x of [-RIB, RIB]) {
    dressed.push(box(0.95, 0.5, 0.8, x, 0.55, 0.3), box(0.8, 0.12, 0.7, x, 0.86, 0.3), box(0.85, 0.16, 0.75, x, CAPITAL, 0.3), box(0.7, 0.14, 0.6, x, CAPITAL - 0.15, 0.3));
    for (const [dx, z, r] of [[0, 0.38, 0.17], [-0.24, 0.22, 0.11], [0.24, 0.22, 0.11]]) dressed.push(tube(r, r, CAPITAL - 1.1, x + dx, (CAPITAL + 0.7) / 2, z), ring(r + 0.02, 0.035, x + dx, 2.4, z, PI / 2));
  }
  // An iron gate closes the arch.
  const bars = [];
  for (let x = -ARCH + 0.32; x < ARCH; x += 0.42) {
    const top = SPRING + Math.sqrt(ARCH * ARCH - x * x);
    bars.push(tube(0.04, 0.04, top - 0.12, x, top / 2 + 0.06, -0.75), spike(0.06, 0.18, x, 0.1, -0.75, PI));
  }
  for (const y of [0.55, 1.4, 2.25, 3.1]) {
    const half = y < SPRING ? ARCH : Math.sqrt(ARCH * ARCH - (y - SPRING) ** 2);
    bars.push(box(half * 2, 0.07, 0.05, 0, y, -0.72));
  }
  return { blocks, dressed, bricks, bars };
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

// A few half-burnt candles standing together, their wax and their flames.
function candles(x, z, y = 0.33) {
  const wax = [], flame = [];
  [[0, 0, 0.42], [0.17, 0.08, 0.27], [-0.15, 0.1, 0.33], [0.05, 0.2, 0.17], [-0.06, -0.14, 0.22]].forEach(([dx, dz, tall]) => {
    wax.push(tube(0.05, 0.058, tall, x + dx, y + tall / 2, z + dz), tube(0.08, 0.1, 0.025, x + dx, y + 0.012, z + dz));
    flame.push(place(new THREE.SphereGeometry(0.026, 6, 5).scale(1, 2.3, 1), x + dx, y + tall + 0.065, z + dz));
  });
  return { wax, flame };
}

// Four different arrangements, one for each wall.
function furniture(which) {
  const iron = [], wood = [], gilt = [], wax = [], flame = [], lit = [[-3.35, 0.95], [3.35, 0.95], [which % 2 ? -7.9 : 7.7, 1.0]];
  for (const [x, z] of lit) {
    const some = candles(x, z);
    wax.push(...some.wax);
    flame.push(...some.flame);
  }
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
  return { lit, parts: { iron, wood, gilt, wax, flame } };
}

// ---------- putting it together ----------

const PALETTE = {
  blocks: { rows: 7, wide: 4.5, hue: 95, sat: 6, light: 33, joint: 9, wander: 15, seed: 5, moss: 0.75 },
  dressed: { rows: 3, wide: 2, hue: 80, sat: 6, light: 42, joint: 6, wander: 5, seed: 23, moss: 0.45, sharp: 1024 },
  carved: { rows: 1, wide: 1, hue: 60, sat: 8, light: 56, joint: 0, wander: 0, seed: 7, moss: 0.25, sharp: 1024 },
  flags: { rows: 4, wide: 3, hue: 110, sat: 5, light: 27, joint: 6, wander: 5, seed: 41, moss: 0.35 },
};

export class Chamber {
  constructor() {
    this.group = new THREE.Group();
    this.group.position.y = FLOOR;
    const stuff = {
      blocks: material(PALETTE.blocks, 4.4), dressed: material(PALETTE.dressed, 2.6),
      bricks: null, bars: new THREE.MeshStandardMaterial({ color: '#23211f', roughness: 0.55, metalness: 0.4 }),
      wax: new THREE.MeshStandardMaterial({ color: '#d9c9a0', emissive: '#8a4a14', emissiveIntensity: 0.55, roughness: 0.6 }),
      flame: new THREE.MeshBasicMaterial({ color: '#ffb84a', fog: false }),
      iron: new THREE.MeshStandardMaterial({ color: '#6f7a86', roughness: 0.38, metalness: 0.3 }),
      wood: new THREE.MeshStandardMaterial({ color: '#5c4a33', roughness: 0.75 }),
      gilt: new THREE.MeshStandardMaterial({ color: '#b08a45', roughness: 0.5, metalness: 0.35 }),
    };
    stuff.bricks = stuff.dressed.clone();
    stuff.bricks.color.set('#a8846e');
    this.stone = material(PALETTE.carved, 3.4); // for the torches, lifted a little where their own fire cannot reach
    Object.assign(this.stone, { emissiveMap: this.stone.map, emissiveIntensity: 0.16 });
    this.stone.emissive.set('#fff0dc');

    const flags = material(PALETTE.flags, 9, true);
    const floor = new THREE.Mesh(grain(new THREE.PlaneGeometry(HALF * 2 + 9, HALF * 2 + 9).rotateX(-PI / 2)), flags);
    floor.receiveShadow = true;
    this.group.add(floor);

    const mesh = (list, name) => new THREE.Mesh(mergeGeometries(list.map(grain)), stuff[name]);
    const fabric = Object.entries(wall()).map(([name, list]) => [mergeGeometries(list.map(grain)), stuff[name]]);
    const pane = new THREE.MeshBasicMaterial({ map: lakeWindow(), fog: false });
    const glow = (color, opacity) => new THREE.SpriteMaterial({ map: dotTexture, color, opacity, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
    const candleGlow = glow('#ff9a3c', 0.55), lakeGlow = glow('#3f9c86', 0.16), farGlow = glow('#3f9c86', 0.2);
    const shine = (material, size, ...at) => {
      const sprite = new THREE.Sprite(material);
      sprite.scale.setScalar(size);
      sprite.position.set(...at);
      return sprite;
    };

    this.walls = [0, 1, 2, 3].map(i => {
      const side = new THREE.Group(), turn = i * PI / 2;
      side.rotation.y = turn;
      side.position.set(-sin(turn) * HALF, 0, -cos(turn) * HALF);
      fabric.forEach(([geometry, stone]) => side.add(new THREE.Mesh(geometry, stone)));
      const { lit, parts } = furniture(i);
      for (const [name, list] of Object.entries(parts)) if (list.length) side.add(mesh(list, name));
      for (const [x, z] of lit) side.add(shine(candleGlow, 1.9, x, 0.75, z));
      side.add(shine(farGlow, 5, 0, 1.8, -3.4)); // something is alight down the passage
      for (const x of WINDOWS) {
        const glass = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 2.1), pane);
        glass.position.set(x, SILL + 0.97, -0.45);
        side.add(glass, shine(lakeGlow, 3, x, SILL + 1, 0.1));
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

    // The vault: stone ribs from shaft to shaft, for anyone who looks up from low down.
    const vault = [box(HALF * 2 + 2, 0.2, HALF * 2 + 2, 0, HIGH + 0.6, 0)];
    for (const x of [-RIB, RIB]) for (const turn of [0, PI / 2]) for (let i = 0; i < 26; i++) {
      const at = k => [-cos(k / 26 * PI) * (HALF - 0.3), CAPITAL + sin(k / 26 * PI) ** 0.8 * (HIGH + 0.4 - CAPITAL)];
      const [z0, y0] = at(i), [z1, y1] = at(i + 1);
      vault.push(place(box(0.5, 0.42, Math.hypot(z1 - z0, y1 - y0) + 0.06, x, (y0 + y1) / 2, (z0 + z1) / 2, Math.atan2(y0 - y1, z1 - z0)), 0, 0, 0, 0, turn));
    }
    this.roof = mesh(vault, 'dressed');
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
