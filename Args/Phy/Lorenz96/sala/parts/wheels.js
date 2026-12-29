// The wheels: crown wheels, whose teeth stand up on the rim, and the escape wheel with its anchor.
import * as THREE from 'three';
import { joined, screw } from './matter.js';
import { engraved } from './engraved.js';
import { smooth } from '../js/data.js';

const flat = (s, depth, bevel, n = 1) => new THREE.ExtrudeGeometry(s, { depth: depth - 2 * bevel, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: 1, curveSegments: n }).translate(0, 0, bevel);
const lying = g => g.rotateX(-Math.PI / 2); // drawn on a sheet, then laid on the floor: up on the sheet is -z
const polar = (r, a) => new THREE.Vector2(r * Math.sin(a), r * Math.cos(a)); // clockwise from the top of the sheet, like a clock

// the openings between four straight arms, from the hub to the rim
function openings(shape, hub, rim, half, n = 24) {
  for (let q = 0; q < 4; q++) { const a = q * Math.PI / 2, lim = r => Math.asin(half / r), arc = (r, from, to) => [...Array(n + 1)].map((_, i) => polar(r, a + from + (to - from) * i / n)); shape.holes.push(new THREE.Path([...arc(rim, lim(rim), Math.PI / 2 - lim(rim)), ...arc(hub, Math.PI / 2 - lim(hub), lim(hub))])); }
  return shape;
}
const disc = (r, n) => new THREE.Shape([...Array(n)].map((_, i) => polar(r, -i / n * 2 * Math.PI)));

// a blade: an upright bar, rounded, so that the lamp runs along it as a line of light. On top it has an edge, or is cut straight; there is the number (the origin). x: along the rim, z: out of the circle; uv in metres, x from the middle of every face
const CUT = .007;
function blade(x, w, d, long, straight = false, n = 20) {
  const a = w / 2, b = d / 2, p = [], up = [], uv = [], pow = (v, e) => Math.sign(v) * Math.abs(v) ** e, on = i => { const t = i / n * 2 * Math.PI; return [a * pow(Math.cos(t), .5), b * pow(Math.sin(t), .5)]; };
  const out = ([X, Z]) => { const v = [1.6 * pow(X / a, 1.2) / a, 0, pow(Z / b, 1.2) / b], l = Math.hypot(...v); return v.map(c => c / l); }, high = Z => straight ? -CUT : -1.6 * Math.abs(Z), into = ([X, Z]) => [X * (1 - CUT / a), Z * (1 - CUT / b)], lean = P => { const v = out(P); return [.7 * v[0], .71, .7 * v[2]]; }, up1 = [0, 1, 0], put = ([X, Z], y, m, side) => { p.push(x + X, y, Z); up.push(...m); uv.push(side ? Z : X + x, y); };
  for (let i = 0; i < n; i++) {
    const A = on(i), B = on(i + 1), q = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2], side = Math.abs(q[0]) - a > Math.abs(q[1]) - b, roof = X => [.7 * X / a, .53, .848 * Math.sign(q[1])];
    for (const [P, y] of [[B, -long], [A, -long], [A, high(A[1])], [B, -long], [A, high(A[1])], [B, high(B[1])]]) put(P, y, out(P), side);
    if (straight) for (const [P, y, m] of [[B, -CUT, lean(B)], [A, -CUT, lean(A)], [into(A), 0, lean(A)], [B, -CUT, lean(B)], [into(A), 0, lean(A)], [into(B), 0, lean(B)], [into(B), 0, up1], [into(A), 0, up1], [[0, 0], 0, up1]]) put(P, y, m, false);
    else for (const [P, ridge] of [[B, 0], [A, 0], [A, 1], [B, 0], [A, 1], [B, 1]]) put(ridge ? [P[0], 0] : P, ridge ? 0 : high(P[1]), roof(P[0]), false);
  }
  const g = new THREE.BufferGeometry(); for (const [k, v, s] of [['position', p, 3], ['normal', up, 3], ['uv', uv, 2]]) g.setAttribute(k, new THREE.Float32BufferAttribute(v, s)); return g;
}
export const TOOTH = .3; // width; the truth is the middle blade and stands out, the imitation holds it on both sides: when they agree they are one tooth
export const truthAlone = () => blade(0, TOOTH, .13, 5), truth = () => blade(0, .13, .15, 5), copy = () => joined(blade(-.112, .072, .1, 112, true), blade(.112, .072, .1, 112, true));
// the glow in the teeth of a network: there while it follows the truth, gone within a quarter of a unit from the instant it leaves it; it comes back while all go back to the common start
export const holds = (clock, leaves) => Math.max(1 - smooth((clock.t - leaves) / .25), smooth((clock.back - .45) / .4));

const LAWS = { physical: 'dx[k]/dt = (x[k+1] - x[k-2]) x[k-1] - x[k] + 8', mlp_next: 'x = model(x)', cnn_tendency: 'x = x + dt * model(x)' }; // as written in June
const RIM = .064;

// the wheels: brass rims with a slot for every tooth, a figure at every fifth one (40 is also 0, as 60 on a clock) and, between two figures, in front of who comes from the middle of the hall, the law
export async function crownWheels(m, crowns, breath) {
  const g = new THREE.Group(), at = new THREE.Matrix4(), R = crowns.radius, rim = joined(lying(flat(openings(disc(R + .34, 160), .62, R - .4, .13), .06, .014)), screw(.34, .1, 40).translate(0, .06, 0)), words = []; await breath?.();
  const wheels = new THREE.Mesh(joined(...crowns.list.map(c => rim.clone().translate(c.x, 0, c.z))), m.brass), slots = new THREE.InstancedMesh(new THREE.BoxGeometry(TOOTH + .025, .004, .175), m.dark, crowns.list.length * 40); await breath?.();
  crowns.list.forEach((c, i) => {
    for (let k = 0; k < 40; k++) { const [x, , z] = crowns.foot(c, k); slots.setMatrixAt(40 * i + k, at.makeRotationY(Math.PI - crowns.angle(k)).setPosition(x, .061, z)); }
    const word = (text, k, size) => words.push({ text, size, x: c.x, z: c.z, r: R - .3, angle: crowns.angle(k) }), way = (Math.atan2(c.x, -c.z) / 2 / Math.PI + 1) * 40;
    for (let k = 5; k <= 40; k += 5) word(String(k), k, .15); word(LAWS[c.run], 5 * Math.floor(way / 5) + 2.5, .13);
  });
  await breath?.(); wheels.receiveShadow = true; g.add(wheels, slots, await engraved(words, RIM)); return g;
}

// 15 teeth, like the one of the free escapement of Furtwangen: long, thin, hollow behind; it turns clockwise seen from above
export const TEETH = 15;
export function escapeWheel(r) {
  const deg = Math.PI / 180, p = [], root = r * .75; for (let i = 0; i < TEETH; i++) for (const [q, a] of [[root, -17], [r * .775, -13], [r * .835, -8], [r * .91, -4], [r, -.9], [r, 0], [root, -2.4]]) p.push(polar(q, (i * 360 / TEETH + a) * deg));
  return lying(flat(openings(new THREE.Shape(p.reverse()), r * .16, r * .66, r * .035), .05, .006));
}
// the anchor spans two teeth and a half: when one side lets a tooth go the other takes the next, half a tooth later. Origin: its pivot.
export function anchor(r) {
  const a = Math.PI / 6, d = r / Math.cos(a), x = r * Math.sin(a), y = r * Math.cos(a) - d, s = new THREE.Shape();
  s.moveTo(x - .012, y - .01); s.lineTo(x + .045, y + .06); s.lineTo(x + .03, y + .16); s.quadraticCurveTo(x * .7, .12, 0, .12); s.quadraticCurveTo(-x * .7, .12, -x - .03, y + .16); s.lineTo(-x - .045, y + .06); s.lineTo(.012 - x, y - .01);
  s.lineTo(.03 - x, y + .06); s.lineTo(.045 - x, y + .13); s.quadraticCurveTo(-x * .55, .02, 0, .02); s.quadraticCurveTo(x * .55, .02, x - .045, y + .13); s.lineTo(x - .03, y + .06);
  return { shape: joined(lying(flat(s, .06, .006, 14)), screw(.05, .1, 20)), pivot: [0, -d] };
}
