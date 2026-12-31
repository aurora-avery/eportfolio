// Rubble, dust, shockwaves and light: everything that flies off the board.
import * as THREE from 'three';

const RUBBLE = 260, DUST = 70;
const hidden = new THREE.Matrix4().makeScale(0, 0, 0);

function softDot(inner, outer) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 64;
  const c = canvas.getContext('2d'), g = c.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, inner);
  g.addColorStop(1, outer);
  c.fillStyle = g;
  c.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(canvas);
}
export const dotTexture = softDot('rgba(255,255,255,1)', 'rgba(255,255,255,0)');

export class Effects {
  constructor(scene, stone) {
    this.scene = scene;
    this.shake = 0;
    this.rubble = {};
    for (const side of ['w', 'b']) {
      const mesh = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1, 0), stone[side].rubble, RUBBLE);
      mesh.castShadow = true;
      mesh.frustumCulled = false;
      for (let i = 0; i < RUBBLE; i++) mesh.setMatrixAt(i, hidden);
      scene.add(mesh);
      this.rubble[side] = { mesh, bits: Array.from({ length: RUBBLE }, () => ({ life: 0 })), next: 0 };
    }
    this.dust = Array.from({ length: DUST }, () => {
      const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: dotTexture, transparent: true, depthWrite: false, color: '#a79c8f' }));
      sprite.visible = false;
      scene.add(sprite);
      return { sprite, life: 0 };
    });
    this.nextDust = 0;
    this.ring = new THREE.Mesh(new THREE.RingGeometry(0.86, 1, 48),
      new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide }));
    this.ring.rotation.x = -Math.PI / 2;
    this.ring.visible = false;
    this.beam = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 5, 24, 1, true),
      new THREE.MeshBasicMaterial({ color: '#ff9a4a', transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }));
    this.beam.position.y = 2.5;
    scene.add(this.ring, this.beam);
    this.flames = Array.from({ length: 36 }, () => {
      const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: dotTexture, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
      sprite.visible = false;
      scene.add(sprite);
      return { sprite, life: 0 };
    });
  }

  // Break a figure into pieces. push is the direction of the blow; up and
  // spread shape the burst, so each attack leaves rubble in its own way.
  shatter(at, side, { height = 1.2, push = [0, 0], up = 2.4, spread = 1.5, count = 46 } = {}) {
    const pool = this.rubble[side];
    for (let i = 0; i < count; i++) {
      const bit = pool.bits[pool.next];
      pool.next = (pool.next + 1) % RUBBLE;
      const a = Math.random() * Math.PI * 2, r = Math.random() * 0.24;
      bit.p = new THREE.Vector3(at.x + Math.cos(a) * r, 0.08 + Math.random() * height, at.z + Math.sin(a) * r);
      bit.v = new THREE.Vector3(Math.cos(a) * Math.random() * spread + push[0], Math.random() * up, Math.sin(a) * Math.random() * spread + push[1]);
      bit.r = new THREE.Euler(Math.random() * 6, Math.random() * 6, 0);
      bit.w = (Math.random() - 0.5) * 14;
      bit.size = 0.025 + Math.random() ** 2 * 0.11;
      bit.life = 2.1 + Math.random() * 1.1;
    }
    this.puff(at, 9, 0.9);
  }

  puff(at, count = 4, size = 0.45, y = 0.1) {
    for (let i = 0; i < count; i++) {
      const d = this.dust[this.nextDust];
      this.nextDust = (this.nextDust + 1) % DUST;
      d.life = d.total = 0.6 + Math.random() * 0.7;
      d.size = size * (0.6 + Math.random() * 0.8);
      d.v = [(Math.random() - 0.5) * size * 1.6, 0.15 + Math.random() * 0.4, (Math.random() - 0.5) * size * 1.6];
      d.sprite.position.set(at.x + (Math.random() - 0.5) * 0.4, y + Math.random() * 0.2, at.z + (Math.random() - 0.5) * 0.4);
      d.sprite.visible = true;
    }
  }

  // A blast of flame that bursts outwards and curls up.
  fire(at, y = 0.7) {
    for (const f of this.flames) {
      const a = Math.random() * Math.PI * 2, force = 0.6 + Math.random() * 2.2;
      f.life = f.total = 0.45 + Math.random() * 0.6;
      f.size = 0.35 + Math.random() * 0.6;
      f.v = [Math.cos(a) * force, 0.5 + Math.random() * 2, Math.sin(a) * force];
      f.sprite.position.set(at.x, y, at.z);
      f.sprite.visible = true;
    }
  }

  shockwave(at, color = '#ffe2b8', size = 1.6) {
    this.ring.position.set(at.x, 0.05, at.z);
    this.ring.material.color.set(color);
    this.ringLife = 1;
    this.ringSize = size;
    this.ring.visible = true;
  }

  update(dt) {
    for (const { mesh, bits } of Object.values(this.rubble)) {
      let changed = false;
      const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3();
      bits.forEach((bit, i) => {
        if (bit.life <= 0) return;
        changed = true;
        bit.life -= dt;
        bit.v.y -= 9.8 * dt;
        bit.p.addScaledVector(bit.v, dt);
        // Land on the board, or on the chamber floor beyond its edge.
        const floor = Math.max(Math.abs(bit.p.x), Math.abs(bit.p.z)) < 4.6 ? 0 : -0.5;
        if (bit.p.y < floor + bit.size * 0.6) {
          bit.p.y = floor + bit.size * 0.6;
          bit.v.y *= -0.3;
          bit.v.x *= 0.7;
          bit.v.z *= 0.7;
          bit.w *= 0.6;
        }
        bit.r.x += bit.w * dt;
        bit.r.y += bit.w * dt * 0.6;
        s.setScalar(bit.life <= 0 ? 0 : bit.size * Math.min(1, bit.life * 2));
        mesh.setMatrixAt(i, m.compose(bit.p, q.setFromEuler(bit.r), s));
      });
      if (changed) mesh.instanceMatrix.needsUpdate = true;
    }
    for (const d of this.dust) {
      if (d.life <= 0) continue;
      d.life -= dt;
      const t = Math.max(0, d.life / d.total);
      d.sprite.position.x += d.v[0] * dt;
      d.sprite.position.y += d.v[1] * dt;
      d.sprite.position.z += d.v[2] * dt;
      d.sprite.scale.setScalar(d.size * (1.7 - t));
      d.sprite.material.opacity = t * 0.36;
      d.sprite.visible = d.life > 0;
    }
    for (const f of this.flames) {
      if (f.life <= 0) continue;
      f.life -= dt;
      const t = Math.max(0, f.life / f.total), { position, scale, material } = f.sprite;
      position.set(position.x + f.v[0] * dt, position.y + f.v[1] * dt, position.z + f.v[2] * dt);
      f.v[0] *= 1 - 3 * Math.min(dt, 0.3);
      f.v[2] *= 1 - 3 * Math.min(dt, 0.3);
      scale.setScalar(f.size * (1.5 - t));
      material.color.setHSL(0.02 + t * 0.09, 1, 0.3 + t * 0.4); // from yellow to deep red
      material.opacity = t * 0.8;
      f.sprite.visible = f.life > 0;
    }
    if (this.ring.visible) {
      this.ringLife -= dt * 2;
      this.ring.scale.setScalar(this.ringSize * (1.1 - this.ringLife));
      this.ring.material.opacity = Math.max(0, this.ringLife) * 0.8;
      this.ring.visible = this.ringLife > 0;
    }
    this.shake = Math.max(0, this.shake - dt * 0.4);
  }

  clear() {
    for (const { mesh, bits } of Object.values(this.rubble)) {
      bits.forEach((bit, i) => { bit.life = 0; mesh.setMatrixAt(i, hidden); });
      mesh.instanceMatrix.needsUpdate = true;
    }
    for (const f of this.flames) { f.life = 0; f.sprite.visible = false; }
    this.beam.material.opacity = 0;
    this.shake = 0;
  }
}
