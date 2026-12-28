// The daylight of the other side: a round window of opal glass, five hands of coloured glass, and a sun so low that the upper half
// of the dial falls on the wall behind the ring, where one who turns back reads it the right way round.
// Whatever shines there, mirrors it or stands in its way asks these same functions: a hand, its light on the floor and its reflection cannot disagree.
// Metres, as seen by who comes in through the ring: x to the right, y up, z back towards the hall. The ring stands at z = 0.
import * as THREE from 'three';
import { COLORS, UNITS, smooth } from '../js/data.js';

const rad = Math.PI / 180, up = 12.5 * rad, side = -3.5 * rad;
export const SUN = [Math.sin(side) * Math.cos(up), Math.sin(up), -Math.cos(side) * Math.cos(up)]; // towards the sun
export const RING = { hole: 1.35, out: 1.56, high: 1.41 };              // radii, height of the middle: its lower edge is a threshold of 6 cm
export const DIAL = { r: 6.4, high: 6.75, wall: -27.9, glass: -28.5 };  // the window: radius, height of the middle, the wall it is in, its glass
export const WHEEL = { x: 6.9, y: 2.2, z: -10.4, r: 1.5, spring: .87 };   // the two balance wheels, left and right
export const SPAN = 13.2;                                               // metres covered by the picture of the ironwork

// One hand for each run. Its pane of glass goes from .. to .. metres from the middle, so that no colour ever covers another.
// half: half its width; BEVEL: the part of it that is ground away along the edge; off: how far from the opal glass it turns
export const HANDS = [
  { run: 'physical', from: 4.2, to: 6, half: .3, off: .46 },
  { run: 'cnn_tendency', from: 2.82, to: 4.3, half: .25, off: .4 },
  { run: 'cnn_next', from: 1.84, to: 3, half: .205, off: .34 },
  { run: 'mlp_tendency', from: .98, to: 2.02, half: .185, off: .28 },
  { run: 'mlp_next', from: .28, to: 1.14, half: .155, off: .22 },
];
export const BEVEL = .26;

// Where a hand stands, in turns, clockwise for who reads the dial from outside. In the beat of rest it goes to the top by the shorter way
export function turn(clock, stop) {
  const u = Math.min(clock.t, stop) / UNITS;
  return u + ((u > .5 ? 1 : 0) - u) * smooth(clock.back);
}

const nothing = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); nothing.needsUpdate = true;
export const light = {
  uRoom: { value: new THREE.Matrix4() },                               // from the measures of the hall to these
  uEye: { value: new THREE.Vector3() },                                // the eye of the visitor
  uIron: { value: nothing },                                           // the ironwork of the dial, drawn by o_dial.js
  uHand: { value: HANDS.map(() => new THREE.Vector2(1, 0)) },          // cosine and sine of the angle of each hand, and of each wheel
  uWheel: { value: [new THREE.Vector2(1, 0), new THREE.Vector2(1, 0)] },
  uGlass: { value: HANDS.map(h => new THREE.Color(COLORS[h.run])) },
};

export const f = v => v.toFixed(5), v3 = a => `vec3(${a.map(f)})`;
export const glsl = `
uniform mat4 uRoom; uniform vec3 uEye, uGlass[5]; uniform sampler2D uIron; uniform vec2 uHand[5], uWheel[2];
const vec3 SUN = ${v3(SUN)};
const float SPREAD = .0019;                       // every edge is softer the farther it falls. The true sun is twice as wide: on the far wall nobody could read the figures
const float GLASS = ${f(DIAL.glass)}, WIDE = ${f(DIAL.r)}, SPAN = ${f(SPAN)};
const vec2 MIDDLE = vec2(0., ${f(DIAL.high)});
const vec4 HAND[5] = vec4[5](${HANDS.map(h => `vec4(${[(h.from + h.to) / 2, (h.to - h.from) / 2, h.half, h.off].map(f)})`)});

// a stripe of half width w, out of focus by s
float band(float x, float w, float s) { return (clamp(x + w, -s, s) - clamp(x - w, -s, s)) / (2. * s); }

// distance from the edge of a pane: an almond, half length a, half width b
float almond(vec2 p, float a, float b) {
  p = abs(p); float d = (a * a - b * b) / (2. * b);
  return (p.y - a) * d > p.x * a ? length(p - vec2(0., a)) : length(p + vec2(d, 0.)) - d - b;
}

// how much iron covers q, metres from the middle of the dial. From inside the dial is reversed
float iron(vec2 q, float s) {
  vec2 c = .5 + vec2(-q.x, q.y) / SPAN, d = vec2(.6, .25) * s / SPAN, e = vec2(-d.y, d.x);
  float l = log2(max(1., s * float(textureSize(uIron, 0).x) / SPAN));
  return (textureLod(uIron, c + d, l).r + textureLod(uIron, c - d, l).r + textureLod(uIron, c + e, l).r + textureLod(uIron, c - e, l).r) / 4.;
}

// what hand k lets through at q: white around it, its colour, nothing where it is iron
vec3 hand(int k, vec2 q, float s) {
  vec4 h = HAND[k]; vec2 u = uHand[k], p = vec2(dot(q, u), dot(q, vec2(-u.y, u.x))); // across, along
  if (abs(p.x) > h.z + s) return vec3(1.);
  float d = almond(vec2(p.x, p.y - h.x), h.y, h.z), arm = band(p.x, .024, s) * step(-.42, p.y) * step(p.y, h.x - h.y);
  return mix(vec3(1.), uGlass[k], smoothstep(s, -s, d)) * (1. - band(d - .007, .007, s)) * (1. - arm);
}

// the sun that comes to p through the window: white, coloured by a hand, or none
vec3 window(vec3 p) {
  float far = (GLASS - p.z) / SUN.z, s = .004 + far * SPREAD;
  vec2 q = p.xy + SUN.xy * far - MIDDLE; float edge = length(q) - WIDE;
  if (far < 0. || edge > s) return vec3(0.);
  vec3 c = vec3(smoothstep(s, -s, edge) * (1. - iron(q, s)));
  for (int k = 0; k < 5; k++) c *= hand(k, q + SUN.xy / SUN.z * HAND[k].w, s); // each hand turns in its own plane
  return c;
}
`;

// The same daylight on the things of the hall that stand near the ring: added to a material of three.js, after the light of the lamp
const IN_THE_HALL = `{
  vec3 at = (uRoom * vec4(cameraPosition - vViewPosition * mat3(viewMatrix), 1.)).xyz;
  if (max(abs(at.x), abs(at.z)) < 14. && at.y < 4.) {
    vec3 up = normalize(mat3(uRoom) * (mix(normalize(vNormal), normal, .4) * mat3(viewMatrix))), // of the grain, less than by the lamp: in full daylight it would look like sand
       see = normalize(at - uEye), day = vec3(0.);
    const vec2 HOLE = vec2(0., ${f(RING.high)}); const float R = ${f(RING.hole)};

    // the pale glow of the white room: the hole as a lamp, a disc
    vec3 l = vec3(HOLE, 0.) - at; float d = dot(l, l), sky = R * R / (R * R + d), wrap = .5 * sqrt(sky); l /= sqrt(d);
    day += vec3(1.20, 1.35, 1.50) * sky * abs(l.z) * max(0., (dot(up, l) + wrap) / (1. + wrap));

    // the sun, through the window and then through the hole
    float far = -at.z / SUN.z, s = .004 + far * SPREAD;
    if (at.z > 0.) day += vec3(6.8, 7.1, 7.4) * smoothstep(s, -s, length(at.xy + SUN.xy * far - HOLE) - R) * window(at) * max(dot(up, SUN), 0.);
    outgoingLight += diffuseColor.rgb * day * (1. - .6 * metalnessFactor);

    // the bright hole, mirrored
    vec3 r = reflect(see, up); far = -at.z / r.z; s = .01 + max(far, 0.) * roughnessFactor * .8;
    vec3 shine = mix(vec3(.04 + .35 * pow(1. - max(dot(-see, up), 0.), 5.)), diffuseColor.rgb, metalnessFactor);
    if (far > 0.) outgoingLight += vec3(.9, .96, 1.) * shine * smoothstep(s, -s, length(at.xy + r.xy * far - HOLE) - R) * R / (R + s);
  }
}`;
export function daylit(material) {
  const before = material.onBeforeCompile, key = material.customProgramCacheKey();
  material.onBeforeCompile = (shader, renderer) => {
    before.call(material, shader, renderer); Object.assign(shader.uniforms, light);
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\n' + glsl)
      .replace('#include <opaque_fragment>', IN_THE_HALL + '\n#include <opaque_fragment>');
  };
  material.customProgramCacheKey = () => 'daylit ' + key; material.needsUpdate = true;
}
