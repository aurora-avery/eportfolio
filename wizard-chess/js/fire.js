// Living flames, drawn by the graphics card: tongues of fire that climb, tear and
// die away over the braziers, and small steady ones on the candles.
//
// Each flame is a flat card that turns to face the camera. All of them share one clock.

import * as THREE from 'three';

const clock = { value: 0 };
export const burn = now => { clock.value = now; };

const vertexShader = `
  attribute vec4 foot;  // where the flame stands, and a number that makes it its own
  attribute vec2 size;
  varying vec2 at;      // x from -1 to 1 across, y from 0 at the foot to 1 at the tip
  varying float seed;
  void main() {
    at = vec2(position.x * 2., position.y);
    seed = foot.w;
    vec3 across = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]);
    vec3 over = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
    vec3 up = normalize(mix(vec3(0., 1., 0.), over, .35)); // leaning, so it shows from above
    vec3 spot = (modelMatrix * vec4(foot.xyz, 1.)).xyz + across * position.x * size.x + up * position.y * size.y;
    gl_Position = projectionMatrix * viewMatrix * vec4(spot, 1.);
  }`;

const noise = `
  float hash(vec2 p) { p = fract(p * vec2(123.34, 345.45)); p += dot(p, p + 34.345); return fract(p.x * p.y); }
  float smoothNoise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3. - 2. * f);
    return mix(mix(hash(i), hash(i + vec2(1., 0.)), f.x), mix(hash(i + vec2(0., 1.)), hash(i + 1.), f.x), f.y);
  }
  float cloud(vec2 p) { return smoothNoise(p) * .54 + smoothNoise(p * 2.1 + 7.) * .29 + smoothNoise(p * 4.3 + 19.) * .17; }`;

const finish = `
  gl_FragColor = vec4(color * heat, heat * solid);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>`;

const shaders = {
  blaze: `
    float t = time * 1.25 + seed * 17.;
    vec2 p = at;
    // The air drags the fire about, more so the higher it gets.
    p.x += (cloud(vec2(p.x * 1.3 + seed * 5., p.y * 1.7 - t * 1.1)) - .5) * (.25 + 1.15 * p.y);
    // Separate tongues, each reaching its own height for a moment.
    float tongues = cloud(vec2(p.x * 2.6 + seed * 9., t * .55));
    float fine = cloud(vec2(p.x * 4.2 - seed * 3., p.y * 2.6 - t * 2.3));
    float reach = (1. - p.x * p.x * 1.15) * (.28 + 1.05 * tongues);
    float heat = (reach - p.y) * 2.6 + (fine - .5) * 1.75 - smoothstep(.45, 1., at.y) * 1.3;
    heat *= smoothstep(1.02, .7, abs(at.x)) * smoothstep(0., .1, at.y) * smoothstep(1., .8, at.y);
    heat = clamp(heat, 0., 1.);
    vec3 color = mix(vec3(1.0, .10, .01), vec3(1.6, .42, .05), smoothstep(.08, .5, heat));
    color = mix(color, vec3(2.3, 1.25, .35), smoothstep(.45, .95, heat) * smoothstep(.95, .15, at.y));
    heat = smoothstep(.02, .42, heat) * (1. - .3 * at.y);
    color *= .62;
    float solid = .82;`,
  candle: `
    float t = time + seed * 40.;
    vec2 p = at;
    p.x += (sin(t * 2.1) * .16 + sin(t * 5.3 + seed) * .08 + (cloud(vec2(t * 1.6, seed)) - .5) * .5) * p.y * p.y;
    p.y /= .86 + .12 * cloud(vec2(t * 2.4, seed * 3.));
    // A teardrop: round at the wick, drawn out to a point.
    float wide = .62 * pow(max(p.y, 0.), .42) * pow(max(1. - p.y, 0.), .8);
    float d = 1. - abs(p.x) / max(wide, .001);
    float heat = smoothstep(0., .5, d) * smoothstep(1., .93, p.y);
    vec3 color = mix(vec3(1.5, .42, .05), vec3(2.2, 1.5, .62), smoothstep(.15, .75, d));
    color = mix(color, vec3(.9, .36, .1), smoothstep(.22, .1, p.y) * .75);                       // the wick
    color = mix(color, vec3(.12, .25, 1.2), smoothstep(.16, .02, p.y) * smoothstep(.7, 0., d)); // blue at the root
    float solid = .55;`,
};

// `list` holds [x, y, z, width, height] for each flame.
export function flames(kind, list) {
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, 0, 0, 0.5, 0, 0, 0.5, 1, 0, -0.5, 1, 0], 3));
  g.setIndex([0, 1, 2, 0, 2, 3]);
  g.setAttribute('foot', new THREE.InstancedBufferAttribute(new Float32Array(list.flatMap(([x, y, z]) => [x, y, z, Math.random()])), 4));
  g.setAttribute('size', new THREE.InstancedBufferAttribute(new Float32Array(list.flatMap(f => [f[3], f[4]])), 2));
  g.instanceCount = list.length;
  const mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({
    uniforms: { time: clock }, vertexShader, side: THREE.DoubleSide, transparent: true, depthWrite: false,
    // Light adds to what is behind it, and the thick of the fire hides it a little.
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    fragmentShader: `uniform float time; varying vec2 at; varying float seed; ${noise} void main() { ${shaders[kind]} ${finish} }`,
  }));
  mesh.frustumCulled = false; // the cards move in the shader, where three.js cannot see it
  mesh.renderOrder = 3;
  return mesh;
}
