// How each kind of piece walks and fights. Every kind has its own way:
//
//            moving                          capturing
//   pawn     marches in short steps          two quick cuts, then a stab
//   rook     grinds along, shaking           backs up and rams, shield first
//   knight   leaps in an arc                 leaps, rears and stamps, mace swinging
//   bishop   glides, leaning on its crook    calls down a column of light
//   queen    sweeps round in a full turn     spins and slices clean through
//   king     strides heavily                 one overhead two-handed blow
//
// `stage` (js/board3d.js) supplies tween(ms, fn), the effects and the sounds.

import * as THREE from 'three';
import { HEIGHT, STONE } from './pieces.js';
import { sfx } from './sound.js';

const { PI, sin, cos, abs, min, max } = Math;
export const ease = {
  line: t => t,
  inOut: t => t < 0.5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2,
  in: t => t * t * t,
  out: t => 1 - (1 - t) ** 3,
  back: t => 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2,
};
const lerp = (a, b, t) => a + (b - a) * t;

// ---------- helpers ----------

// Turn limbs to new angles, e.g. pose(stage, piece, 200, { armR: -2.8 }).
function pose(stage, piece, ms, angles, curve = ease.inOut) {
  // A weapon that is swung lines up with the arm, whatever angle it rested at.
  if ('weapon' in angles) angles = { 'weapon.y': 0, 'weapon.z': 0, ...angles };
  const { parts } = piece.userData;
  const plan = Object.entries(angles).filter(([name]) => parts[name.split('.')[0]]).map(([name, to]) => {
    const [part, axis = 'x'] = name.split('.');
    return { target: parts[part].rotation, axis, from: parts[part].rotation[axis], to };
  });
  return stage.tween(ms, t => plan.forEach(p => { p.target[p.axis] = lerp(p.from, p.to, t); }), curve);
}

function relax(stage, piece, ms = 260) {
  const angles = { 'body.x': 0, 'body.y': 0, 'body.z': 0 };
  for (const name of ['armL', 'armR', 'weapon', 'riderArm']) {
    const part = piece.userData.parts[name];
    if (part) {
      angles[name] = part.userData.rest;
      angles[name + '.y'] = part.userData.yaw;
      angles[name + '.z'] = part.userData.splay;
    }
  }
  return pose(stage, piece, ms, angles);
}

function turn(stage, piece, angle, ms = 180) {
  const from = piece.rotation.y;
  let by = (angle - from) % (PI * 2); // the short way round
  if (by > PI) by -= PI * 2;
  if (by < -PI) by += PI * 2;
  if (abs(by) < 0.01) return Promise.resolve();
  return stage.tween(ms * (0.5 + abs(by) / PI), t => { piece.rotation.y = from + by * t; }, ease.inOut);
}
const heading = (from, to) => Math.atan2(to.x - from.x, to.z - from.z);

function slide(stage, piece, to, ms, extra, curve = ease.inOut) {
  const from = piece.position.clone();
  return stage.tween(ms, (t, raw) => {
    piece.position.x = lerp(from.x, to.x, t);
    piece.position.z = lerp(from.z, to.z, t);
    extra?.(raw);
  }, curve);
}

// Call `action` each time progress passes another 1/count.
function beats(count, action) {
  let last = 0;
  return t => { while (last < min(count, Math.floor(t * count + 1e-6))) action(++last); };
}

// ---------- moving ----------

const walk = {
  async p(stage, piece, to, distance) {
    const { body, armR } = piece.userData.parts, steps = max(2, Math.round(distance * 2)), rest = armR.userData.rest;
    const beat = beats(steps, () => { sfx.step(); stage.fx.puff(piece.position, 1, 0.25); });
    await slide(stage, piece, to, 210 * steps, t => {
      const s = t * steps * PI;
      piece.position.y = abs(sin(s)) * 0.07;
      body.rotation.z = sin(s) * 0.09;
      armR.rotation.x = rest + sin(s) * 0.35;
      beat(t);
    }, ease.line);
  },

  async r(stage, piece, to, distance) {
    const ms = 420 + distance * 190, { body } = piece.userData.parts;
    sfx.grind(ms / 1000 / stage.speed);
    const beat = beats(Math.ceil(distance * 4), () => stage.fx.puff(piece.position, 1, 0.4));
    await slide(stage, piece, to, ms, t => {
      const force = sin(t * PI);
      body.rotation.z = sin(t * ms * 0.09) * 0.014 * force;
      body.rotation.x = -0.05 * sin(t * PI * 2);
      stage.fx.shake = max(stage.fx.shake, 0.012 * force);
      beat(t);
    });
  },

  async n(stage, piece, to, distance, height = 1.5) {
    const { body, armL, armR } = piece.userData.parts;
    sfx.gallop();
    await pose(stage, piece, 200, { 'body.x': -0.28, armL: -1.9, armR: -1.6 }); // gather
    await slide(stage, piece, to, 380 + distance * 90, t => {
      piece.position.y = sin(t * PI) * height;
      body.rotation.x = lerp(-0.4, 0.42, t);
      armL.rotation.x = -1.9 + t * 1.5;
      armR.rotation.x = -1.6 + t * 1.5;
    }, ease.line);
    piece.position.y = 0;
    sfx.hooves();
    stage.fx.puff(to, 6, 0.6);
    stage.fx.shake = 0.05;
  },

  async b(stage, piece, to, distance) {
    const { body } = piece.userData.parts;
    await pose(stage, piece, 160, { armR: -1.55, weapon: -0.02 });
    sfx.grind(0.3);
    await slide(stage, piece, to, 380 + distance * 130, t => {
      const f = sin(t * PI);
      body.rotation.x = 0.2 * f;
      body.rotation.z = sin(t * PI * 2) * 0.07;
      piece.position.y = 0.07 * f;
    });
  },

  async q(stage, piece, to, distance) {
    const { body } = piece.userData.parts;
    sfx.swish();
    pose(stage, piece, 200, { armL: -0.9, 'armL.z': 0.9, 'armR.z': -0.8 }).catch(() => {});
    await slide(stage, piece, to, 460 + distance * 120, t => {
      const s = ease.inOut(t);
      body.rotation.y = s * PI * 2;
      piece.position.y = sin(t * PI) * 0.16;
      body.rotation.x = sin(t * PI) * 0.09;
    });
    body.rotation.y = 0;
  },

  async k(stage, piece, to, distance) {
    const { body } = piece.userData.parts, steps = max(2, Math.round(distance * 2));
    const beat = beats(steps, () => { sfx.thump(); stage.fx.puff(piece.position, 3, 0.4); stage.fx.shake = 0.035; });
    await slide(stage, piece, to, 330 * steps, t => {
      const s = t * steps * PI;
      piece.position.y = abs(sin(s)) * 0.1;
      body.rotation.z = sin(s) * 0.06;
      body.rotation.x = 0.07;
      beat(t);
    }, ease.line);
  },
};

// ---------- fighting ----------
// Each attack breaks `victim` by calling hit() exactly once.

// The queen's two slashes: she leans in and cuts down at pawns, and swings
// level at anyone taller. `meets` is how far round she is when the blade
// reaches the victim, `height` is where it lands and `slope` how steeply.
const SLASH = {
  low: { pose: { 'body.x': 0.3, armR: -0.5, 'armR.z': 0, weapon: 1 }, meets: 0.96, height: 0.59, slope: 0.9 },
  level: { pose: { 'body.x': 0.1, armR: -0.35, 'armR.z': -0.9, weapon: 1.1 }, meets: 0.82, height: 0.93, slope: 0.5 },
};

const BLOW = {
  async p(stage, piece, victim, hit) {
    sfx.swish();
    await pose(stage, piece, 170, { armR: -2.5, 'armR.z': -0.5, weapon: 0 });
    await pose(stage, piece, 110, { armR: -0.9, 'armR.z': 0.7, 'body.y': 0.4 }, ease.in);
    sfx.clang();
    stage.fx.puff(victim.position, 2, 0.35, 0.6);
    recoil(stage, victim);
    await pose(stage, piece, 150, { armR: -2.2, 'armR.z': 0.8 });
    await pose(stage, piece, 110, { armR: -0.9, 'armR.z': -0.5, 'body.y': -0.4 }, ease.in);
    sfx.clang();
    recoil(stage, victim);
    await pose(stage, piece, 160, { armR: -0.5, 'armR.z': 0, weapon: -0.5, 'body.y': 0, 'body.x': -0.12 });
    await pose(stage, piece, 100, { armR: -1.5, weapon: 1.45, 'body.x': 0.32 }, ease.in); // stab
    hit({ push: 1.3, up: 1.8, count: 40 });
    await stage.wait(200);
  },

  async r(stage, piece, victim, hit, dir) {
    const start = piece.position.clone();
    const back = start.clone().addScaledVector(dir, -0.35), crash = start.clone().addScaledVector(dir, 0.42);
    sfx.grind(0.5);
    await Promise.all([slide(stage, piece, back, 420), pose(stage, piece, 420, { 'body.x': -0.22, armR: -2.9, armL: -0.7 })]);
    await Promise.all([slide(stage, piece, crash, 150, null, ease.in), pose(stage, piece, 150, { 'body.x': 0.3, armR: -1.2, armL: -1.5 }, ease.in)]);
    stage.fx.shake = 0.14;
    hit({ push: 4.6, up: 2.2, spread: 1.1, count: 60 });
    await stage.wait(230);
  },

  async n(stage, piece, victim, hit) {
    // The leap itself is done by strike(); here the horse rears over its prey.
    await pose(stage, piece, 330, { 'body.x': -0.45, armL: -2.3, armR: -1.9, riderArm: -3.3 });
    await pose(stage, piece, 120, { armL: -1.7, armR: -2.4 });
    await pose(stage, piece, 120, { armL: -2.4, armR: -1.8 });
    const press = victim.scale, size = press.x;
    await Promise.all([
      pose(stage, piece, 130, { 'body.x': 0.38, armL: -0.7, armR: -0.6, riderArm: -1.1 }, ease.in),
      stage.tween(130, t => { press.y = size * (1 - 0.75 * max(0, t - 0.4) / 0.6); press.x = press.z = size * (1 + 0.25 * max(0, t - 0.4)); }),
    ]);
    sfx.hooves();
    stage.fx.shake = 0.15;
    stage.fx.shockwave(victim.position, '#d8cdbb', 1.3);
    hit({ push: 0, up: 1.1, spread: 3.2, height: 0.35, count: 56 });
    await stage.wait(200);
  },

  async b(stage, piece, victim, hit) {
    sfx.spell();
    const { beam } = stage.fx;
    beam.position.x = victim.position.x;
    beam.position.z = victim.position.z;
    await Promise.all([
      pose(stage, piece, 460, { armR: -2.7, weapon: 1.1, armL: -2.3, 'armL.z': 0.4, 'body.x': -0.12 }),
      stage.tween(460, t => { beam.material.opacity = t * 0.3; beam.scale.x = beam.scale.z = 1.5 - t * 0.5; }),
    ]);
    // The victim is lifted, trembling, and bursts in mid-air.
    await stage.tween(520, t => {
      victim.position.y = t * 0.55;
      victim.rotation.z = sin(t * 60) * 0.04 * t;
      victim.rotation.y += 0.06;
    });
    await pose(stage, piece, 90, { armR: -1.3, weapon: 0, 'body.x': 0.16 }, ease.in);
    sfx.fire();
    stage.fx.fire(victim.position, 1);
    stage.fx.shockwave(victim.position, '#ff8a3c', 2.4);
    hit({ push: 0, up: 4.6, spread: 1.8, height: 1.9, count: 60 });
    await stage.tween(320, t => { beam.material.opacity = 0.3 * (1 - t); });
  },

  async q(stage, piece, victim, hit, dir) {
    const { body } = piece.userData.parts, swing = victim.userData.kind === 'p' ? SLASH.low : SLASH.level;
    await pose(stage, piece, 260, { ...swing.pose, armL: -0.7, 'armL.z': 0.9 });
    sfx.swish();
    let cut = null;
    await stage.tween(470, t => {
      const turned = t * 1.2; // once round, and on through the stone
      body.rotation.y = -turned * PI * 2;
      if (turned >= swing.meets && !cut) {
        sfx.clang();
        cut = sliceInTwo(stage, victim, dir, swing);
      }
    }, ease.inOut);
    body.rotation.y += PI * 2;
    await cut;
    hit({ push: 0.7, up: 1.5, spread: 1.3, height: 0.8, count: 48 });
    await stage.wait(140);
  },

  async k(stage, piece, victim, hit) {
    await pose(stage, piece, 460, { armR: -2.9, armL: -2.9, weapon: -0.2, 'body.x': -0.22 }); // both hands
    await stage.wait(170);
    sfx.swish();
    await pose(stage, piece, 130, { armR: -0.75, armL: -0.75, weapon: 0.35, 'body.x': 0.3 }, ease.in);
    sfx.clang();
    stage.fx.shake = 0.2;
    stage.fx.shockwave(victim.position, '#ffd29a', 2.6);
    hit({ push: 1.2, up: 3.6, spread: 2.6, count: 64 });
    await stage.wait(320);
  },
};

function recoil(stage, victim) {
  const { body } = victim.userData.parts;
  stage.tween(220, t => { body.rotation.x = -0.2 * sin(t * PI); }).catch(() => {});
}

// Show the figure twice, each copy hiding one side of a slanted cut. Sliding
// the upper copy along the cut keeps the two faces together.
async function sliceInTwo(stage, victim, dir, { height, slope: steep }) {
  // The cut slopes down and away from the queen, so the top slides off backwards.
  const normal = new THREE.Vector3(0, 1, 0).addScaledVector(dir, steep).normalize();
  const point = victim.position.clone().setY(height);
  const materials = [];
  const half = facing => {
    const plane = new THREE.Plane().setFromNormalAndCoplanarPoint(normal.clone().multiplyScalar(facing), point);
    const { userData } = victim; // three.js would write all of this out as text, whole figures and all
    victim.userData = {};
    const copy = victim.clone();
    victim.userData = userData;
    copy.traverse(o => {
      if (!o.isMesh) return;
      o.material = o.material.clone();
      o.material.side = THREE.DoubleSide;
      o.material.clippingPlanes = [plane];
      materials.push(o.material);
    });
    victim.parent.add(copy);
    return copy;
  };
  const top = half(1), bottom = half(-1), start = top.position.clone();
  const slope = dir.clone().addScaledVector(normal, -dir.dot(normal)).normalize();
  victim.visible = false;
  stage.leftovers.push(top, bottom);
  try {
    await stage.wait(130);
    await stage.tween(480, t => { top.position.copy(start).addScaledVector(slope, t * 0.6); }, ease.in);
  } finally {
    top.removeFromParent();
    bottom.removeFromParent();
    materials.forEach(m => m.dispose());
  }
}

// ---------- what the board calls ----------

export async function moveTo(stage, piece, to) {
  const { kind, home } = piece.userData, from = piece.position.clone(), distance = from.distanceTo(to);
  await turn(stage, piece, heading(from, to));
  await walk[kind](stage, piece, to, distance);
  piece.position.copy(to);
  await Promise.all([relax(stage, piece), turn(stage, piece, home)]);
}

export async function strike(stage, piece, victim, to, remove) {
  const { kind, home } = piece.userData, target = victim.position.clone(), from = piece.position.clone();
  // En passant: the victim is not on the square the pawn ends on.
  const distance = from.distanceTo(target), dir = target.clone().sub(from).normalize();
  await turn(stage, piece, heading(from, target));
  turn(stage, victim, heading(target, from)).catch(() => {}); // face the attacker
  const reach = kind === 'n' ? 0.72 : 0.85;
  if (distance > reach + 0.05) {
    const near = target.clone().addScaledVector(dir, -reach);
    await walk[kind](stage, piece, near, distance - reach);
  }
  let broken = false;
  const hit = ({ push, ...burst }) => {
    if (broken) return;
    broken = true;
    sfx.shatter();
    stage.fx.shatter(target, victim.userData.side, { height: HEIGHT[victim.userData.kind], push: [dir.x * push, dir.z * push], ...burst });
    remove(victim);
  };
  await BLOW[kind](stage, piece, victim, hit, dir);
  hit({ push: 0 });
  await relax(stage, piece, 220);
  await slide(stage, piece, to, 300);
  piece.position.copy(to);
  await turn(stage, piece, home);
}

export async function castleRook(stage, rook, to) { // the rook vaults over the king
  sfx.grind(0.4);
  await slide(stage, rook, to, 620, t => { rook.position.y = sin(t * PI) * 1.9; });
  rook.position.copy(to);
  sfx.thump();
  stage.fx.puff(to, 7, 0.6);
  stage.fx.shake = 0.08;
}

export async function rise(stage, piece) { // a promoted piece comes up through the floor
  sfx.spell();
  const height = HEIGHT[piece.userData.kind];
  stage.fx.shockwave(piece.position, '#a9f5da', 1.8);
  await stage.tween(800, t => {
    piece.position.y = -height * (1 - t);
    piece.rotation.y = piece.userData.home + (1 - t) * PI * 2;
    if (Math.random() < 0.3) stage.fx.puff(piece.position, 1, 0.4);
  }, ease.out);
  sfx.thump();
}

// Checkmate: the king's sword falls from his hands, and then he does.
export async function surrender(stage, king) {
  const { armL, armR, weapon, body } = king.userData.parts;
  await pose(stage, king, 350, { armR: -1.4, armL: -1.4, weapon: 1.4 + PI / 2 });
  stage.root.attach(weapon);
  stage.leftovers.push(weapon);
  const y = weapon.position.y, tilt = weapon.quaternion.clone();
  const flat = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, king.rotation.y + 0.9, 0));
  await stage.tween(420, t => {
    weapon.position.y = lerp(y, 0.05, t);
    weapon.quaternion.slerpQuaternions(tilt, flat, t);
  }, ease.in);
  sfx.clang();
  await stage.wait(300);
  await pose(stage, king, 600, { armR: -0.1, armL: -0.1, 'body.x': 0.3 });
  await stage.tween(700, t => { body.rotation.x = lerp(0.3, PI / 2, t); king.position.y = 0.3 * t; }, ease.in);
  sfx.shatter();
  stage.fx.puff(king.position, 12, 1);
  stage.fx.shake = 0.16;
}

export function salute(stage, piece) { // the winners raise their arms
  const wait = Math.random() * 300;
  return stage.wait(wait).then(() => pose(stage, piece, 450, piece.userData.kind === 'n'
    ? { 'body.x': -0.25, armL: -2.2, armR: -1.9, riderArm: -3 }
    : { armR: -2.9, weapon: piece.userData.kind === 'b' ? 1.3 : 1.4, 'armL.z': 0.3 }, ease.back));
}
