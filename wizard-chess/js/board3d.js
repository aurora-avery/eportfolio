// The chamber, the board and the pieces on it.
import * as THREE from 'three';
import { mergeGeometries } from '../vendor/BufferGeometryUtils.js';
import { OrbitControls } from '../vendor/OrbitControls.js';
import { Brazier } from './brazier.js';
import { reflectionsOf } from './armour.js';
import { Chamber, SHARP, repeating } from './chamber.js';
import { STONE, boardTextures, dress, makePiece, polish } from './pieces.js';
import { Effects, dotTexture } from './effects.js';
import { burn } from './fire.js';
import { castleRook, ease, moveTo, rise, salute, strike, surrender } from './animations.js';
import { sfx } from './sound.js';

const NEAREST = 3.2, FARTHEST = 32; // how close and how far the camera may zoom

export class Cancelled extends Error {} // thrown inside animations when the scene is reset

export const point = name =>
  new THREE.Vector3('abcdefgh'.indexOf(name[0]) - 3.5, 0, 4.5 - Number(name[1]));
const nameAt = (file, rank) => 'abcdefgh'[file] + (rank + 1);

export function readFen(fen) {
  const pieces = {};
  fen.split(' ')[0].split('/').forEach((row, i) => {
    let file = 0;
    for (const ch of row) {
      if (/\d/.test(ch)) file += Number(ch);
      else pieces[nameAt(file++, 7 - i)] = ch;
    }
  });
  return pieces;
}

// One square of the board with its top edge cut at a slant, so it catches the light.
function tile(x, z) {
  const w = 0.4925, cut = 0.016, low = -0.3, inner = w - cut;
  const loops = [[w, low], [w, -cut], [inner, 0]].map(([r, y]) => [[-r, y, r], [r, y, r], [r, y, -r], [-r, y, -r]]);
  const p = [], quad = (a, b, c, d) => p.push(...a, ...b, ...c, ...a, ...c, ...d);
  for (const [below, above] of [[loops[0], loops[1]], [loops[1], loops[2]]]) for (let i = 0; i < 4; i++) quad(below[i], below[(i + 1) % 4], above[(i + 1) % 4], above[i]);
  quad(...loops[2]);
  const g = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.computeVertexNormals();
  const u = Math.random(), v = Math.random(), turn = Math.floor(Math.random() * 4) * Math.PI / 2, part = 0.42, uv = [];
  for (let i = 0; i < p.length; i += 3) {
    const a = p[i] + p[i + 1] * 0.7, b = p[i + 2] + p[i + 1] * 0.7;
    uv.push(u + (a * Math.cos(turn) - b * Math.sin(turn)) * part, v + (a * Math.sin(turn) + b * Math.cos(turn)) * part);
  }
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  return g.translate(x, 0, z);
}

export class Board3D {
  constructor(host, { onSquare, onHover }) {
    this.host = host;
    this.speed = 1;          // 1 = full battles; higher is quicker
    this.pieces = new Map(); // square name -> figure
    this.leftovers = [];
    this.targets = [];
    this.stir = 1;
    this.tweens = new Set();
    this.side = 'w';
    this.fromAbove = false;

    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.localClippingEnabled = true; // for the queen's slice
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.autoUpdate = false; // see frame()
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    this.canvas = this.renderer.domElement;
    this.canvas.tabIndex = 0;
    this.canvas.setAttribute('role', 'application');
    this.canvas.setAttribute('aria-label', 'Chess board. Use the arrow keys to choose a square and Enter to select it.');
    host.append(this.canvas);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#050908');
    this.scene.fog = new THREE.Fog('#050908', 13, 34);
    this.root = new THREE.Group();
    this.scene.add(this.root);
    this.camera = new THREE.PerspectiveCamera(42, 1, 0.1, 80);
    this.controls = new OrbitControls(this.camera, this.canvas);
    Object.assign(this.controls, {
      enablePan: false, enableDamping: true, maxPolarAngle: 1.36,
      minDistance: NEAREST, maxDistance: FARTHEST,
      zoomToCursor: true, // the scroll wheel goes toward whatever is under the mouse
    });
    this.controls.target.set(0, 0.2, 0);

    this.reflections = reflectionsOf(this.renderer); // what polished steel and marble mirror
    polish(this.reflections);
    this.buildChamber();
    this.buildBoard();
    this.fx = new Effects(this.scene, STONE);
    this.buildMarks();
    this.listen(onSquare, onHover);
    new ResizeObserver(() => this.resize()).observe(host);
    this.resize();

    this.clock = new THREE.Clock();
    this.renderer.setAnimationLoop(() => this.frame());
  }

  // ---------- scenery ----------

  buildChamber() {
    const s = this.scene;
    s.add(new THREE.HemisphereLight('#9fb4b0', '#2e3029', 1.25));
    const moon = new THREE.DirectionalLight('#dfe9e4', 1.9); // a cold light from somewhere above the board
    moon.position.set(-5, 12, 4);
    moon.castShadow = true;
    moon.shadow.mapSize.set(2048, 2048);
    moon.shadow.bias = -0.0006;
    moon.shadow.normalBias = 0.02;
    Object.assign(moon.shadow.camera, { left: -6.5, right: 6.5, top: 6.5, bottom: -6.5, near: 2, far: 24 });
    s.add(moon);

    this.chamber = new Chamber(this.reflections);
    s.add(this.chamber.group);

    this.braziers = [[-6.4, -6.4], [6.4, -6.4], [-6.4, 6.4], [6.4, 6.4]].map(([x, z], i) => new Brazier(x, z, i, this.chamber.stone));
    this.braziers.forEach(b => s.add(b.group));

    const spots = new Float32Array(160 * 3).map((_, i) => i % 3 === 1 ? Math.random() * 7 : (Math.random() - 0.5) * 18);
    const motes = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(spots, 3));
    this.motes = new THREE.Points(motes, new THREE.PointsMaterial({ map: dotTexture, color: '#ffcf9a', size: 0.055, transparent: true, opacity: 0.55, depthWrite: false }));
    s.add(this.motes);
  }

  buildBoard() {
    // Polished marble. Every square is cut from a different part of the slab, as real tiles are.
    const marble = (name, stand, color) => {
      const material = new THREE.MeshStandardMaterial({ map: stand, color, roughness: 0.2, envMap: this.reflections, envMapIntensity: 0.9 });
      loader.load(new URL(`../textures/${name}-marble-${name === 'rim' ? 1024 : SHARP}.webp`, import.meta.url).href, map => {
        Object.assign(material, { map: repeating(map, 1, true), needsUpdate: true });
        material.color.set('#ffffff');
        if (name !== 'rim') dress(name === 'pale' ? 'w' : 'b', map); // the pieces are cut from the same quarry
      });
      return material;
    };
    const loader = new THREE.TextureLoader();
    const slabs = [[], []];
    for (let file = 0; file < 8; file++) {
      for (let rank = 0; rank < 8; rank++) {
        const { x, z } = point(nameAt(file, rank));
        slabs[(file + rank) % 2].push(tile(x, z));
      }
    }
    [marble('black', boardTextures.dark, '#a59fae'), marble('pale', boardTextures.light, '#d5cdc0')].forEach((material, i) => {
      const mesh = new THREE.Mesh(mergeGeometries(slabs[i]), material);
      mesh.receiveShadow = true;
      this.scene.add(mesh);
    });
    // A black marble rim with a gold line and gold letters let into it.
    const size = 2048, canvas = document.createElement('canvas');
    canvas.width = canvas.height = size;
    const c = canvas.getContext('2d'), unit = size / 9.2, face = new THREE.CanvasTexture(canvas);
    face.colorSpace = THREE.SRGBColorSpace;
    face.anisotropy = 8;
    const engrave = stone => {
      c.fillStyle = '#26232b';
      c.fillRect(0, 0, size, size);
      if (stone) for (const x of [0, 1]) for (const y of [0, 1]) c.drawImage(stone, x * size / 2, y * size / 2, size / 2, size / 2);
      c.strokeStyle = '#a9854a';
      for (const [inset, wide] of [[0.075, 5], [0.525, 9]]) {
        c.lineWidth = wide;
        c.strokeRect(inset * unit, inset * unit, size - 2 * inset * unit, size - 2 * inset * unit);
      }
      c.fillStyle = '#e3c88e';
      c.font = '600 76px "Grenze Gotisch", Georgia, serif';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      for (let i = 0; i < 8; i++) {
        const along = (1.1 + i) * unit;
        for (const edge of [0.3, 8.9]) {
          c.fillText('abcdefgh'[i], along, edge * unit);
          c.fillText(8 - i, edge * unit, along);
        }
      }
      face.needsUpdate = true;
    };
    engrave();
    const side = marble('rim', boardTextures.dark, '#8f8b9c');
    const top = new THREE.MeshStandardMaterial({ map: face, roughness: 0.25, envMap: this.reflections, envMapIntensity: 0.9 });
    const rim = new THREE.Mesh(new THREE.BoxGeometry(9.2, 0.48, 9.2), [side, side, top, side, side, side]);
    loader.load(new URL('../textures/rim-marble-1024.webp', import.meta.url).href, async map => {
      await document.fonts.load('600 76px "Grenze Gotisch"').catch(() => {});
      engrave(map.image);
    });
    rim.position.y = -0.26;
    rim.receiveShadow = true;
    this.scene.add(rim);
  }

  buildMarks() {
    const flat = (geometry, color, opacity) => {
      const mesh = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false }));
      mesh.rotation.x = -Math.PI / 2;
      mesh.visible = false;
      this.scene.add(mesh);
      return mesh;
    };
    const square = new THREE.PlaneGeometry(0.97, 0.97), dot = new THREE.CircleGeometry(0.15, 24);
    const hoop = new THREE.RingGeometry(0.39, 0.47, 32);
    const star = new THREE.Shape();
    for (let i = 0; i < 16; i++) {
      const r = i % 2 ? 0.16 : 0.4, a = i / 16 * Math.PI * 2;
      star[i ? 'lineTo' : 'moveTo'](Math.sin(a) * r, Math.cos(a) * r);
    }
    const starShape = new THREE.ShapeGeometry(star);
    this.kinds = {
      last: Array.from({ length: 2 }, () => flat(square, '#d9b45a', 0.32)),
      selected: [flat(square, '#7fe0c0', 0.55)],
      check: [flat(square, '#ff3b30', 0.6)],
      move: Array.from({ length: 28 }, () => flat(dot, '#7fe0c0', 0.85)),
      capture: Array.from({ length: 16 }, () => flat(hoop, '#ff5a4a', 0.95)),
      goal: Array.from({ length: 8 }, () => flat(starShape, '#ffc85a', 0.9)),
      hint: Array.from({ length: 2 }, () => flat(hoop, '#ffc85a', 0.95)),
      cursor: [flat(new THREE.RingGeometry(0.62, 0.68, 4, 1, Math.PI / 4), '#ffffff', 0.9)],
    };
    Object.keys(this.kinds).forEach((kind, i) => this.kinds[kind].forEach(mesh => { mesh.position.y = 0.006 + i * 0.002; }));
  }

  // Show marks of one kind on the given squares, and nowhere else.
  mark(kind, squares = []) {
    this.kinds[kind].forEach((mesh, i) => {
      mesh.visible = i < squares.length;
      if (mesh.visible) {
        const p = point(squares[i]);
        mesh.position.x = p.x;
        mesh.position.z = p.z;
      }
    });
  }
  clearMarks() {
    this.targets = [];
    for (const kind of Object.keys(this.kinds)) if (kind !== 'cursor') this.mark(kind);
  }

  // ---------- pointing at squares ----------

  listen(onSquare, onHover) {
    const ray = new THREE.Raycaster(), pointer = new THREE.Vector2();
    const ground = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), hit = new THREE.Vector3();
    const find = e => {
      const r = this.canvas.getBoundingClientRect();
      pointer.set((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2);
      ray.setFromCamera(pointer, this.camera);
      let floor = null;
      if (ray.ray.intersectPlane(ground, hit)) {
        const file = Math.floor(hit.x + 4), rank = Math.floor(4 - hit.z);
        if (file >= 0 && file < 8 && rank >= 0 && rank < 8) floor = nameAt(file, rank);
      }
      // Tall figures hide squares behind them, so a square the piece can go to wins.
      if (floor && this.isTarget(floor)) return floor;
      const touched = ray.intersectObjects([...this.pieces.values()], true)[0];
      if (touched) {
        let o = touched.object;
        while (o && !o.userData.letter) o = o.parent;
        for (const [name, piece] of this.pieces) if (piece === o) return name;
      }
      return floor;
    };
    let down = null;
    this.canvas.addEventListener('pointerdown', e => { down = [e.clientX, e.clientY]; });
    this.canvas.addEventListener('pointerup', e => {
      if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 8) return; // that was a drag
      this.mark('cursor');
      const name = find(e);
      if (name) onSquare(name);
    });
    this.canvas.addEventListener('pointermove', e => {
      if (e.pointerType === 'mouse' && !e.buttons) {
        const name = find(e);
        this.canvas.style.cursor = name && onHover(name) ? 'pointer' : 'grab';
      }
    });
    this.canvas.addEventListener('wheel', () => { this.goal = null; }, { passive: true });
    let cursor = [4, 1];
    this.canvas.addEventListener('keydown', e => {
      const step = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key];
      if (step) {
        e.preventDefault();
        const flip = this.side === 'w' ? 1 : -1;
        cursor = cursor.map((v, i) => Math.max(0, Math.min(7, v + step[i] * flip)));
        this.mark('cursor', [nameAt(...cursor)]);
        this.onCursor?.(nameAt(...cursor));
      } else if ('+=-'.includes(e.key)) {
        this.zoom(e.key === '-' ? -1 : 1);
      } else if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        onSquare(nameAt(...cursor));
      }
    });
    this.canvas.addEventListener('blur', () => this.mark('cursor'));
  }

  // `targets` holds where the selected piece may go, whether or not it is shown.
  isTarget(name) { return this.targets.includes(name); }

  // ---------- camera ----------

  resize() {
    const { clientWidth: w, clientHeight: h } = this.host;
    if (!w || !h) return;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, w < 700 ? 1.75 : 2));
    this.renderer.setSize(w, h);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    if (this.away) return;
    // Keep the player's own angle and zoom when the window changes shape.
    const { camera, controls } = this, offset = camera.position.clone().sub(controls.target);
    const aim = controls.target.clone(), zoom = this.usual ? offset.length() / this.usual : 0;
    this.look();
    if (zoom) {
      controls.target.copy(aim);
      camera.position.copy(aim).addScaledVector(offset.normalize(), this.clampZoom(this.usual * zoom));
      controls.update();
    }
  }

  clampZoom(distance) { return Math.max(NEAREST, Math.min(FARTHEST, distance)); }
  get distance() { return this.camera.position.distanceTo(this.controls.target); }

  // The + and - buttons: direction is 1 to come closer, -1 to back away.
  zoom(direction) {
    if (this.away) return;
    this.goal = this.clampZoom((this.goal ?? this.distance) * (direction > 0 ? 0.78 : 1 / 0.78));
  }

  // Runs every frame: glide to the zoom the buttons asked for, keep the view
  // over the board, and let nothing in the chamber get in the way.
  settleCamera(dt) {
    const { camera, controls } = this, aim = controls.target;
    if (this.goal) {
      const now = this.distance, next = now + (this.goal - now) * (this.calm ? 1 : Math.min(1, dt * 9));
      camera.position.sub(aim).setLength(next).add(aim);
      if (Math.abs(next - this.goal) < 0.02) this.goal = null;
    }
    // Zoomed in, the view may wander over the board; zoomed out, it recentres.
    const close = Math.max(0, Math.min(1, (1 - this.distance / this.usual) * 2.5)), roam = 3.5 * close;
    const clamp = v => Math.max(-roam, Math.min(roam, v));
    const shift = new THREE.Vector3(clamp(aim.x), this.aimHeight + (0.25 - this.aimHeight) * close * (this.fromAbove ? 0 : 1), clamp(aim.z)).sub(aim).multiplyScalar(Math.min(1, dt * 8));
    aim.add(shift);
    camera.position.add(shift);
    this.onZoom?.(this.distance < NEAREST + 0.05, this.distance > FARTHEST - 0.05);
  }

  // Stand behind one army, far enough back to see the whole board.
  look(side = this.side, fromAbove = this.fromAbove) {
    this.side = side;
    this.fromAbove = fromAbove;
    const aspect = this.camera.aspect, tall = aspect < 1.15;
    const angle = fromAbove ? 0.02 : tall ? 0.7 : 0.94;
    const half = Math.tan(19 * Math.PI / 180); // a little inside the true view, for a margin
    const forWidth = (fromAbove ? 4.75 : 4.75) / (half * aspect) + (fromAbove ? 0 : 3.1);
    const forHeight = (fromAbove ? 4.8 : 4.0) / half;
    const far = Math.min(26, Math.max(forWidth, forHeight));
    this.goal = null;
    const flip = side === 'w' ? 1 : -1;
    // High enough to see the pawns over the back row, aimed high enough to see the hall.
    this.aimHeight = fromAbove ? 0 : tall ? 1.8 : 1.3;
    this.controls.target.set(0, this.aimHeight, 0);
    this.camera.position.set(0, Math.cos(angle) * far, Math.sin(angle) * far * flip);
    this.usual = this.distance;
    this.controls.update();
  }

  // Swoop in beside a fight so both figures are seen from the side, and hand
  // back a function that returns the camera to where the player left it.
  async closeUp(from, to) {
    const { camera, controls } = this, home = { eye: camera.position.clone(), aim: controls.target.clone() };
    const dir = to.clone().sub(from).normalize(), beside = new THREE.Vector3(dir.z, 0, -dir.x);
    // Keep to the player's own side of the board; it is less of a jolt.
    if (beside.dot(home.eye) < 0 || (Math.abs(beside.dot(home.eye)) < 1 && to.x * beside.x > 0)) beside.negate();
    const aim = to.clone().addScaledVector(dir, -0.4).setY(0.75);
    const back = camera.aspect < 1 ? 6 : 4.6;
    const eye = aim.clone().addScaledVector(beside, back).addScaledVector(dir, -back * 0.3).setY(2.7);
    const fly = (a, b, ms) => this.tween(ms, t => {
      camera.position.lerpVectors(a.eye, b.eye, t);
      controls.target.lerpVectors(a.aim, b.aim, t);
    }, ease.inOut);
    this.away = true;
    controls.enabled = false;
    controls.minDistance = 1;
    this.goal = null;
    await fly(home, { eye, aim }, 650);
    return async () => {
      await fly({ eye, aim }, home, 650);
      this.comeHome();
      if (this.fromAbove) this.look();
    };
  }
  comeHome() {
    this.away = false;
    this.controls.enabled = true;
    this.controls.minDistance = NEAREST;
  }

  // ---------- time ----------

  tween(ms, step, curve = ease.line) {
    return new Promise((resolve, reject) => {
      this.tweens.add({ ms: Math.max(1, ms), at: 0, step, curve, resolve, reject });
    });
  }
  wait(ms) { return this.tween(ms, () => {}); }

  frame() {
    const dt = Math.min(0.05, this.clock.getDelta()), now = this.clock.elapsedTime;
    for (const t of [...this.tweens]) {
      t.at = Math.min(1, t.at + dt * 1000 * this.speed / t.ms);
      t.step(t.curve(t.at), t.at);
      if (t.at === 1) {
        this.tweens.delete(t);
        t.resolve();
      }
    }
    this.fx.update(dt);
    // Shadows are redrawn only while something moves, and until the rubble settles.
    this.stir = this.tweens.size ? 3.5 : this.stir - dt;
    if (this.stir > 0) this.renderer.shadowMap.needsUpdate = true;
    burn(now);
    this.braziers.forEach(b => b.update(now));
    this.motes.rotation.y = now * 0.012;
    const glow = 0.7 + Math.sin(now * 4) * 0.25;
    for (const kind of ['goal', 'hint', 'check']) this.kinds[kind].forEach(m => { m.material.opacity = glow; });
    this.controls.update();
    if (!this.away) this.settleCamera(dt);
    const eye = this.camera.position, back = this.distance;
    this.scene.fog.near = back + 1;
    this.scene.fog.far = back + 22;
    this.chamber.update(eye, now);
    const shake = this.calm ? 0 : this.fx.shake;
    const jolt = [Math.random() - 0.5, Math.random() - 0.5].map(v => v * shake);
    this.camera.position.x += jolt[0];
    this.camera.position.y += jolt[1];
    this.renderer.render(this.scene, this.camera);
    this.camera.position.x -= jolt[0];
    this.camera.position.y -= jolt[1];
  }

  // ---------- pieces ----------

  // Put the pieces where a position says, stopping any animation under way.
  setPosition(fen) {
    const running = [...this.tweens];
    this.tweens.clear();
    running.forEach(t => t.reject(new Cancelled()));
    this.leftovers.forEach(o => o.removeFromParent());
    this.leftovers = [];
    this.pieces.forEach(p => p.removeFromParent());
    this.pieces.clear();
    this.fx.clear();
    if (this.away) { // interrupted in the middle of a close-up
      this.comeHome();
      this.look();
    }
    for (const [name, letter] of Object.entries(readFen(fen))) this.add(name, letter);
    this.stir = 0.5;
  }

  add(name, letter) {
    const piece = makePiece(letter);
    piece.position.copy(point(name));
    this.root.add(piece);
    this.pieces.set(name, piece);
    return piece;
  }

  // Act out one move, as described by engine/game.py.
  async act(event) {
    const piece = this.pieces.get(event.from), to = point(event.to);
    if (!piece) return;
    if (this.calm) return this.actCalmly(event, piece, to);
    if (event.captured) {
      const victim = this.pieces.get(event.capturedAt);
      this.pieces.delete(event.capturedAt);
      const cinematic = this.speed === 1 && !this.fromAbove;
      const comeBack = cinematic && await this.closeUp(piece.position, victim.position);
      await strike(this, piece, victim, to, v => v.removeFromParent());
      victim.removeFromParent();
      if (comeBack) await comeBack();
    } else {
      await moveTo(this, piece, to);
    }
    this.pieces.delete(event.from);
    this.pieces.set(event.to, piece);
    if (event.castle) {
      const rook = this.pieces.get(event.castle.from);
      await castleRook(this, rook, point(event.castle.to));
      this.pieces.delete(event.castle.from);
      this.pieces.set(event.castle.to, rook);
    }
    if (event.promotion) await rise(this, this.promote(event, piece));
  }

  // For people who ask their device for less motion: plain sliding moves.
  async actCalmly(event, piece, to) {
    const slide = (p, end) => {
      const from = p.position.clone();
      return this.tween(320, t => p.position.lerpVectors(from, end, t), ease.inOut);
    };
    await slide(piece, to);
    if (event.captured) {
      this.pieces.get(event.capturedAt)?.removeFromParent();
      this.pieces.delete(event.capturedAt);
    }
    sfx.step();
    this.pieces.delete(event.from);
    this.pieces.set(event.to, piece);
    if (event.castle) {
      const rook = this.pieces.get(event.castle.from);
      await slide(rook, point(event.castle.to));
      this.pieces.delete(event.castle.from);
      this.pieces.set(event.castle.to, rook);
    }
    if (event.promotion) this.promote(event, piece);
  }

  promote(event, pawn) {
    pawn.removeFromParent();
    const white = event.piece === 'P';
    return this.add(event.to, white ? event.promotion.toUpperCase() : event.promotion);
  }

  async finale(winner) {
    if (this.calm || !winner) return;
    const pieces = [...this.pieces.values()];
    const king = pieces.find(p => p.userData.kind === 'k' && p.userData.side !== winner);
    if (king) await surrender(this, king);
    sfx.chime();
    await Promise.all(pieces.filter(p => p.userData.side === winner).map(p => salute(this, p)));
  }
}
