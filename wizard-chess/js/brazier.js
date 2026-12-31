// A tapered brick pillar carrying an iron fire bowl ringed with spearheads.
import * as THREE from 'three';
import { mergeGeometries } from '../vendor/BufferGeometryUtils.js';
import { dotTexture } from './effects.js';
import { boardTextures, grain, shapes } from './pieces.js';

const { box, tube, ring, turned, place, bone, ball } = shapes;
const { PI, sin, cos } = Math;
const FLOOR = -0.5;
const FIRE = 1.62; // the height the flames rise from

function stonework() {
  const stones = [box(1.62, 0.17, 1.62, 0, FLOOR + 0.085, 0), box(1.36, 0.12, 1.36, 0, FLOOR + 0.23, 0), box(1.18, 0.11, 1.18, 0, FLOOR + 0.345, 0)];
  const courses = 5, height = 0.205, foot = FLOOR + 0.4;
  for (let i = 0; i < courses; i++) {
    const half = 0.5 - i * 0.036, y = foot + (i + 0.5) * height;
    stones.push(box(half * 1.86, height, half * 1.86, 0, y, 0)); // the dark joints between bricks
    const split = [0.12, -0.16, 0.06, -0.1, 0.18][i] * half * 2; // where each course breaks
    for (let side = 0; side < 4; side++) {
      // Each brick starts at one corner, so the courses lock round the pillar.
      const left = half + split * (side % 2 ? 1 : -1), right = half * 2 - left;
      for (const [w, x] of [[left, -half + left / 2], [right, half - right / 2]]) {
        const bulge = 0.012 * ((i * 7 + side * 3 + (x > 0 ? 1 : 0)) % 3);
        stones.push(place(box(w - 0.03, height - 0.03, 0.09, x, y, half - 0.045 + bulge, -0.17), 0, 0, 0, 0, side * PI / 2));
      }
    }
  }
  return stones;
}

function ironwork() {
  const top = FLOOR + 0.4 + 5 * 0.205; // where the pillar ends
  const iron = [box(1.0, 0.09, 1.0, 0, top + 0.045, 0), box(0.8, 0.05, 0.8, 0, top + 0.11, 0),
    turned([[0.34, 0], [0.27, 0.05], [0.22, 0.12], [0.21, 0.2], [0.27, 0.26], [0, 0.26]], 0, top + 0.13, 0),
    ring(0.25, 0.03, 0, top + 0.2, 0, PI / 2), ring(0.235, 0.026, 0, top + 0.29, 0, PI / 2),
    // The bowl: up the outside, over the lip and down the inside.
    turned([[0.2, 0], [0.42, 0.06], [0.63, 0.16], [0.78, 0.3], [0.81, 0.33], [0.76, 0.33], [0.6, 0.22], [0, 0.18]], 0, top + 0.37, 0),
    ring(0.79, 0.03, 0, top + 0.7, 0, PI / 2),
    // The band above it, held up by the spears.
    turned([[0.85, 0], [0.87, 0], [0.89, 0.1], [0.87, 0.1], [0.85, 0]], 0, top + 0.83, 0)];
  for (let side = 0; side < 4; side++) for (let i = 0; i < 5; i++) iron.push(place(ball(0.018, -0.4 + i * 0.2, top + 0.045, 0.503), 0, 0, 0, 0, side * PI / 2));
  for (let i = 0; i < 8; i++) {
    const a = (i + 0.5) * PI / 4, tall = i % 2 === 0, turnTo = g => place(g, 0, 0, 0, 0, a);
    iron.push(turnTo(bone([0, top + 0.46, 0.5], [0, top + 0.72, 0.84], 0.035, 0.03)));
    if (tall) { // a spear standing up
      iron.push(turnTo(bone([0, top + 0.66, 0.82], [0, top + 1.06, 0.92], 0.034, 0.026)), turnTo(box(0.13, 0.04, 0.06, 0, top + 0.99, 0.905, 0.24)),
        turnTo(place(new THREE.ConeGeometry(0.085, 0.27, 4).scale(1, 1, 0.45), 0, top + 1.17, 0.95, 0.24)));
    } else { // a horn curving outward
      iron.push(turnTo(bone([0, top + 0.68, 0.8], [0, top + 0.82, 0.98], 0.05, 0.036)), turnTo(bone([0, top + 0.82, 0.98], [0, top + 1.0, 1.04], 0.036, 0.004)));
    }
  }
  return iron;
}

function firewood() {
  const logs = [];
  for (let i = 0; i < 7; i++) {
    const a = i * 2.4, r = 0.5;
    logs.push(bone([sin(a) * r, 1.6 + (i % 3) * 0.03, cos(a) * r], [-sin(a + 0.5) * r * 0.6, 1.68 + (i % 2) * 0.09, -cos(a + 0.5) * r * 0.6], 0.06, 0.05));
  }
  return logs;
}

// One lick of flame: wide near the bottom and drawn out to a bent tip.
function flameTexture() {
  const w = 64, h = 128, canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const c = canvas.getContext('2d'), image = c.createImageData(w, h);
  for (let j = 0; j < h; j++) {
    const up = 1 - (j + 0.5) / h, half = 0.8 * up ** 0.45 * (1 - up) ** 0.85, bend = 0.2 * sin(up * 5.5) * up;
    for (let i = 0; i < w; i++) {
      const across = Math.abs((i + 0.5) / w * 2 - 1 - bend), edge = Math.max(0, 1 - across / Math.max(half, 0.001));
      image.data.set([255, 255, 255, 255 * Math.min(1, edge * 1.7) * Math.min(1, up * 7) * (1 - up * 0.35)], (j * w + i) * 4);
    }
  }
  c.putImageData(image, 0, 0);
  return new THREE.CanvasTexture(canvas);
}

let parts;
function build() {
  const flame = flameTexture();
  const glow = (map, color, opacity) => new THREE.SpriteMaterial({ map, color, opacity, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
  return {
    solid: [
      [stonework(), new THREE.MeshStandardMaterial({ map: boardTextures.dark, bumpMap: boardTextures.dark, bumpScale: 1.5, color: '#ffffff', emissive: '#3a3644', emissiveIntensity: 0.55, roughness: 0.9 })],
      [ironwork(), new THREE.MeshStandardMaterial({ map: boardTextures.dark, color: '#c9a98a', emissive: '#3b2a1c', emissiveIntensity: 0.6, roughness: 0.45, metalness: 0.3, side: THREE.DoubleSide })],
      [firewood(), new THREE.MeshStandardMaterial({ color: '#4a2413', emissive: '#c23c08', emissiveIntensity: 0.55, roughness: 1 })],
    ].map(([shapes, material]) => [mergeGeometries(shapes.map(grain)), material]),
    // From the outside in: red, orange, yellow, nearly white.
    fire: [
      ...[0, 1, 2, 3, 4].map(i => ({ r: 0.34, a: i * 1.257, wide: 1.05, tall: 1.5, material: glow(flame, '#e8420c', 0.6) })),
      ...[0, 1, 2].map(i => ({ r: 0.18, a: i * 2.09 + 0.6, wide: 1.05, tall: 2.0, material: glow(flame, '#ff7416', 0.6) })),
      ...[0, 1].map(i => ({ r: 0.1, a: i * PI, wide: 0.8, tall: 1.35, material: glow(flame, '#ffc04a', 0.7) })),
      { r: 0, a: 0, wide: 0.6, tall: 0.9, material: glow(flame, '#fff0c0', 0.8) },
    ],
    halo: glow(dotTexture, '#ff7a28', 0.3),
    spark: glow(dotTexture, '#ffb45a', 0.9),
  };
}

export class Brazier {
  constructor(x, z, phase) {
    parts ??= build();
    this.phase = phase;
    this.group = new THREE.Group();
    this.group.scale.setScalar(0.88);
    this.group.position.set(x, FLOOR * 0.12, z); // keeps its foot on the floor
    for (const [geometry, material] of parts.solid) this.group.add(new THREE.Mesh(geometry, material));
    this.lamp = new THREE.PointLight('#ff8a3d', 42, 13, 1.8);
    this.lamp.position.y = 2.6;
    const halo = new THREE.Sprite(parts.halo);
    halo.position.y = FIRE + 0.6;
    halo.scale.setScalar(3);
    this.group.add(this.lamp, halo);
    this.licks = parts.fire.map((shape, i) => {
      const sprite = new THREE.Sprite(shape.material);
      sprite.center.set(0.5, 0); // it grows from its foot
      sprite.renderOrder = i;
      this.group.add(sprite);
      return { sprite, ...shape };
    });
    this.sparks = Array.from({ length: 6 }, () => {
      const sprite = new THREE.Sprite(parts.spark);
      this.group.add(sprite);
      return sprite;
    });
  }

  update(now) {
    const t = now + this.phase * 7;
    this.lamp.intensity = 40 + sin(t * 9) * 5 + sin(t * 23) * 4;
    this.licks.forEach(({ sprite, r, a, wide, tall }, i) => {
      const flicker = 0.84 + 0.13 * sin(t * (6 + i % 4) + i * 2.1) + 0.08 * sin(t * 17 + i * 5);
      sprite.position.set(sin(a) * r + 0.03 * sin(t * 5 + i), FIRE - 0.14, cos(a) * r);
      sprite.scale.set((i % 2 ? -1 : 1) * wide * (1.12 - flicker * 0.15), tall * flicker, 1);
    });
    this.sparks.forEach((sprite, i) => {
      const life = (t * 0.45 + i / 6) % 1, drift = i * 2.4 + t * 0.8;
      sprite.position.set(sin(drift) * (0.12 + life * 0.35), FIRE + 0.6 + life * 1.8, cos(drift) * (0.12 + life * 0.35));
      sprite.scale.setScalar(0.07 * (1 - life));
    });
  }
}
