// An old wizard's globe: a hand-coloured map of the world, tilted in a bronze ring,
// standing in a round wooden table on four twisted legs.

import * as THREE from 'three';
import { mergeGeometries } from '../vendor/BufferGeometryUtils.js';
import { at, ball, lathe, plain, sheet } from './armour.js';

const { PI, sin, cos } = Math;
const R = 0.6, TILT = 0.41; // the size of the globe, and the lean of the Earth
const MIDDLE = 1.18;        // how high its centre is

// A leg twisted like a stick of barley sugar.
const twist = (x, z, from, to) => at(sheet((u, v) => {
  const a = u * 2 * PI, turn = v * PI * 5, r = 0.062 + 0.02 * cos(a * 2 - turn * 2);
  return [cos(a) * r + 0.014 * cos(turn), from + (to - from) * (1 - v), sin(a) * r + 0.014 * sin(turn)];
}, 18, 44, (u, v) => 0.6 + 0.55 * (0.5 + 0.5 * cos(u * 4 * PI - v * PI * 10))), x, 0, z);
const block = (w, h, d, ...where) => at(plain(new THREE.BoxGeometry(w, h, d)), ...where);
const hoop = (r, thick, flat = 1) => plain(new THREE.TorusGeometry(r, thick, 8, 64).scale(1, 1, flat));

let shared;
function build() {
  const wood = [], brass = [];
  // The table: a broad moulded ring that the globe sits down into.
  wood.push(at(lathe([[R + 0.05, -0.05], [R + 0.16, -0.06], [R + 0.23, -0.03], [R + 0.25, 0.01], [R + 0.23, 0.04], [R + 0.2, 0.05], [R + 0.05, 0.05], [R + 0.05, -0.05]], 56), 0, MIDDLE, 0));
  brass.push(at(hoop(R + 0.19, 0.008), 0, MIDDLE + 0.05, 0, PI / 2), at(hoop(R + 0.07, 0.008), 0, MIDDLE + 0.05, 0, PI / 2));
  for (let i = 0; i < 24; i++) { const a = i / 24 * 2 * PI; brass.push(block(0.09, 0.006, i % 6 ? 0.008 : 0.024, cos(a) * (R + 0.13), MIDDLE + 0.052, sin(a) * (R + 0.13), 0, -a)); }
  for (let i = 0; i < 4; i++) {
    const a = i * PI / 2 + PI / 4, x = cos(a) * (R + 0.1), z = sin(a) * (R + 0.1);
    wood.push(twist(x, z, 0.24, MIDDLE - 0.16), block(0.17, 0.1, 0.17, x, MIDDLE - 0.11, z, 0, -a), block(0.18, 0.12, 0.18, x, 0.18, z, 0, -a),
      at(lathe([[0.05, 0], [0.085, 0.03], [0.09, 0.06], [0.06, 0.1], [0.05, 0.12]], 16), x, 0, z), block(R + 0.1, 0.07, 0.09, x / 2, 0.17, z / 2, 0, -a));
  }
  wood.push(at(lathe([[0, 0], [0.34, 0], [0.38, 0.03], [0.36, 0.07], [0.28, 0.1], [0.14, 0.13], [0.07, 0.2], [0.05, 0.3], [0.08, 0.34], [0.06, 0.36], [0, 0.36]], 40), 0, 0.17, 0));
  // The bronze ring that holds the poles, marked off like a ruler.
  brass.push(at(hoop(R + 0.045, 0.02, 1.4), 0, MIDDLE, 0));
  for (let i = 0; i < 72; i++) { const a = i / 72 * 2 * PI, r = R + 0.062; brass.push(block(i % 3 ? 0.012 : 0.022, 0.006, 0.05, cos(a) * r, MIDDLE + sin(a) * r, 0, 0, 0, a)); }
  const x = -sin(TILT), y = cos(TILT);
  brass.push(at(lathe([[0.012, 0], [0.012, 0.03], [0.045, 0.05], [0.03, 0.08], [0.018, 0.1], [0.034, 0.13], [0.026, 0.16], [0.012, 0.2], [0.02, 0.22], [0, 0.29]], 16), x * (R + 0.01), MIDDLE + y * (R + 0.01), 0, 0, 0, TILT),
    ball(0.035, -x * (R + 0.06), MIDDLE - y * (R + 0.06), 0));
  return { wood: mergeGeometries(wood), brass: mergeGeometries(brass), ball: new THREE.SphereGeometry(R, 56, 36) };
}

export class Globe {
  constructor(brass, reflections) {
    shared ??= { ...build(), map: new THREE.TextureLoader().load(new URL('../textures/globe.webp', import.meta.url).href) };
    shared.map.colorSpace = THREE.SRGBColorSpace;
    shared.map.anisotropy = 8;
    const wood = new THREE.MeshStandardMaterial({ color: '#34190c', roughness: 0.36, vertexColors: true, side: THREE.DoubleSide, envMap: reflections, envMapIntensity: 0.9 });
    // Varnished paper: it shines a little, and holds a little light of its own so it can be read.
    const paper = new THREE.MeshStandardMaterial({ map: shared.map, color: '#cfc2ac', roughness: 0.4, envMap: reflections, envMapIntensity: 0.35, emissiveMap: shared.map, emissive: '#ffffff', emissiveIntensity: 0.07 });
    this.earth = new THREE.Mesh(shared.ball, paper);
    const axis = new THREE.Group();
    axis.position.y = MIDDLE;
    axis.rotation.z = TILT;
    axis.add(this.earth);
    this.group = new THREE.Group();
    this.group.add(axis, new THREE.Mesh(shared.wood, wood), new THREE.Mesh(shared.brass, brass));
  }
  // It has not stopped turning in a thousand years.
  update(now) { this.earth.rotation.y = now * 0.12 - 1.7; }
}
