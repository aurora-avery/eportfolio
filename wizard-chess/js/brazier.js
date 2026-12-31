// A torch pillar: clustered columns, carved owls and a stone basin of fire.
import * as THREE from 'three';
import { mergeGeometries } from '../vendor/BufferGeometryUtils.js';
import { dotTexture } from './effects.js';
import { grain, shapes } from './pieces.js';

const { box, tube, ring, turned, place, bone, ball, egg, spike, octagon, shield } = shapes;
const { PI, sin, cos } = Math;
const FLOOR = -0.5;
const FIRE = 1.62; // the height the flames rise from

const pebble = (rx, ry, rz, ...at) => place(new THREE.SphereGeometry(1, 8, 5).scale(rx, ry, rz), ...at);

// An owl carved in the round, perched at the origin and facing +z.
function owl() {
  const feathers = [];
  for (let row = 0; row < 4; row++) for (let i = -1; i <= 1; i++) {
    feathers.push(pebble(0.034, 0.04, 0.018, (i + (row % 2) * 0.5 - 0.25) * 0.056, 0.12 + row * 0.05, 0.098 - Math.abs(i) * 0.012, 0.25));
  }
  const pair = make => [make(1), make(-1)];
  return [egg(0.115, 0.17, 0.105, 0, 0.18, 0), egg(0.105, 0.09, 0.095, 0, 0.375, 0.015), ...feathers,
    ...pair(x => egg(0.04, 0.16, 0.085, x * 0.105, 0.175, -0.015, 0.15, 0, x * 0.1)), // folded wings
    ...pair(x => ring(0.036, 0.011, x * 0.042, 0.385, 0.098)), ...pair(x => ball(0.02, x * 0.042, 0.385, 0.096)),
    ...pair(x => spike(0.028, 0.08, x * 0.07, 0.465, 0.02, 0, 0, -x * 0.35)), // ear tufts
    place(new THREE.ConeGeometry(0.018, 0.055, 6), 0, 0.352, 0.112, PI - 0.35),
    ...pair(x => pebble(0.03, 0.022, 0.045, x * 0.045, 0.015, 0.075))];
}

// A cluster of columns with an owl on each, holding up a carved basin.
function stonework() {
  const stones = [box(1.5, 0.14, 1.5, 0, FLOOR + 0.07, 0), box(1.3, 0.1, 1.3, 0, FLOOR + 0.19, 0), box(1.14, 0.07, 1.14, 0, FLOOR + 0.275, 0)];
  const foot = FLOOR + 0.31, perch = 0.62;
  stones.push(octagon(0.27, 0.29, 1.5, foot + 0.75));
  for (let i = 0; i < 4; i++) {
    const a = i * PI / 2 + PI / 4, x = sin(a) * 0.55, z = cos(a) * 0.55;
    stones.push(turned([[0.17, 0], [0.17, 0.05], [0.125, 0.09], [0.135, 0.13], [0.1, 0.17]], x, foot, z), tube(0.095, 0.1, perch - foot - 0.2, x, (foot + perch) / 2, z),
      turned([[0.095, 0], [0.13, 0.03], [0.11, 0.06], [0.17, 0.13], [0.17, 0.16]], x, perch - 0.16, z),
      ...owl().map(g => place(g.scale(1.15, 1.15, 1.15), x, perch, z, 0, a)));
    stones.push(place(shield(0.17, 0.36, 0, 1.52, 0.735, 0.57)[0], 0, 0, 0, 0, a)); // a shield above each owl
    // A slim half column between each pair of owls.
    stones.push(place(tube(0.07, 0.075, 1.35, 0, foot + 0.67, 0.31), 0, 0, 0, 0, i * PI / 2));
  }
  // The basin flares out over the owls' heads.
  stones.push(octagon(0.5, 0.36, 0.14, 1.09), octagon(0.72, 0.5, 0.32, 1.32), octagon(0.76, 0.76, 0.07, 1.515),
    ring(0.66, 0.05, 0, 1.56, 0, PI / 2));
  return stones;
}

// The H on each shield, in dark iron so that it can be read from the board.
const letters = () => [0, 1, 2, 3].flatMap(i => [box(0.045, 0.19, 0.04, -0.06, -0.15, 0.02), box(0.045, 0.19, 0.04, 0.06, -0.15, 0.02), box(0.1, 0.04, 0.04, 0, -0.15, 0.02)]
  .map(g => place(place(g, 0, 1.52, 0.735, 0.57), 0, 0, 0, 0, i * PI / 2 + PI / 4)));

function firewood() {
  const logs = [tube(0.62, 0.62, 0.03, 0, 1.565, 0)]; // a bed of embers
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
function build(stone) {
  const flame = flameTexture();
  const glow = (map, color, opacity) => new THREE.SpriteMaterial({ map, color, opacity, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
  return {
    solid: [
      [stonework(), stone],
      [letters(), new THREE.MeshStandardMaterial({ color: '#2b2522', roughness: 0.6 })],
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
  constructor(x, z, phase, stone) {
    parts ??= build(stone);
    this.phase = phase;
    this.group = new THREE.Group();
    this.group.scale.setScalar(0.88);
    this.group.position.set(x, FLOOR * 0.12, z); // keeps its foot on the floor
    for (const [geometry, material] of parts.solid) this.group.add(new THREE.Mesh(geometry, material));
    this.lamp = new THREE.PointLight('#ffae70', 34, 12, 1.8);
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
    this.lamp.intensity = 33 + sin(t * 9) * 4 + sin(t * 23) * 4;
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
