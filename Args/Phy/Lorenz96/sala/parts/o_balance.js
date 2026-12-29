// Two balance wheels: two starts of Lorenz-63 (10, 28, 8/3) a thousandth apart in x, as in the annex of the showroom. The speed of each wheel is its x(t):
// one way on one wing of the butterfly, the other way on the other. The angles of the whole round are computed once and read from the clock.
import * as THREE from 'three';
import { joined, turned } from './matter.js';
import { together } from './o_dial.js';
import { WHEEL } from './o_light.js';
import { step63, UNITS, smooth } from '../js/data.js';

const STEP = .01, FIRST = 1401, TURN = 2 * Math.PI;    // the step, and the 1400 steps left out before the start
const GEAR = Math.PI / 6;                              // radians for each unit of x and of time. Where x is 12 a wheel makes one turn in a unit; at its fastest, x = 17.6, a turn and a half
export const COILS = 6;

export function twoStarts() {
  const start = new Float64Array([1, 1, 1]), n = Math.round(UNITS / STEP); for (let i = 0; i < FIRST; i++) step63(start, STEP);
  return [0, .001].map(apart => {
    const p = start.slice(), angle = new Float32Array(n + 1); p[0] += apart;
    for (let i = 1; i <= n; i++) { const x = p[0]; step63(p, STEP); angle[i] = angle[i - 1] + (x + p[0]) / 2 * STEP * GEAR; }
    return angle;
  });
}
// clockwise for who stands in the room. In the beat of rest both wind back to their common start
export function wound(angle, clock) {
  const u = clock.t / STEP, i = Math.min(Math.floor(u), angle.length - 2);
  return (angle[i] + (angle[i + 1] - angle[i]) * (u - i)) * (1 - smooth(clock.back));
}

const { x, y, z, r, spring } = WHEEL, lathe = (...profile) => turned(profile, 96).rotateX(Math.PI / 2); // turned, then its axis looks at the room

// the rim and its screws, a bar across, the hub
export async function wheels(breath) {
  const rim = lathe(...[[.115, -.05], [.118, 0], [.115, .05], [.115, .05], [.105, .062], [.063, .068], [.063, .068], [.059, .064], [.055, .069], [.055, .069], [.03, .066], [.008, .052], [0, .03], [0, -.03], [.008, -.052], [.03, -.066], [.115, -.066]].map(([inside, a]) => [r - inside, a]));
  await breath?.(); const screw = joined(new THREE.CylinderGeometry(.024, .026, .03, 16).translate(0, r + .028, 0), new THREE.CylinderGeometry(.013, .013, .03, 10).translate(0, r + .004, 0));
  const screws = [...Array(32).keys()].filter(i => i % 8).map(i => screw.clone().rotateZ(i / 32 * TURN));               // none at the ends of the bar, nor half way between them
  await breath?.(); const half = [[r - .1, .045], [.2, .075]], side = half.concat(half.map(([a, b]) => [-a, b]).reverse()), edge = [...side, ...side.map(([a, b]) => [-a, -b])].map(p => new THREE.Vector2(...p));
  const bar = new THREE.ExtrudeGeometry(new THREE.Shape(edge), { depth: .04, bevelThickness: .008, bevelSize: .008, bevelSegments: 1 }).translate(0, 0, -.02);
  await breath?.(); const hub = lathe([0, .16], [.04, .16], [.04, .16], [.05, .11], [.05, .11], [.15, .1], [.15, .1], [.16, .085], [.16, .085], [.16, -.09], [.16, -.09], [0, -.09]), one = joined(rim, bar, hub, ...screws); await breath?.();
  return together([[one, 0], [one.clone(), 1]]);
}
// the hairspring behind each wheel, a flat wire of four sides. x: from the staff (0) to the stud on the post (1); y, z: which corner; it is wound by the graphics card (o_look.js)
export async function springs(breath, n = 420) {
  const at = [], side = [], who = [], index = [], faces = [[[-1, 1], [1, 1]], [[1, -1], [-1, -1]], [[1, 1], [1, -1]], [[-1, -1], [-1, 1]]];
  for (const w of [0, 1]) for (const [a, b] of faces) { await breath?.(); for (let i = 0; i <= n; i++) {
    const k = who.length; at.push(i / n, ...a, i / n, ...b); for (const _ of [a, b]) { side.push((a[0] + b[0]) / 2, (a[1] + b[1]) / 2); who.push(w); }
    if (i < n) index.push(k, k + 1, k + 2, k + 2, k + 1, k + 3);
  } }
  const g = new THREE.BufferGeometry(); g.setIndex(index); for (const [name, list, size] of [['position', at, 3], ['side', side, 2], ['who', who, 1]]) g.setAttribute(name, new THREE.Float32BufferAttribute(list, size)); return g;
}
export async function stands(breath) {
  const foot = turned([[.33, 0], [.33, .03], [.33, .03], [.3, .05], [.3, .05], [0, .05]], 48), pole = new THREE.CylinderGeometry(.034, .055, y, 20).translate(0, y / 2, 0);
  const boss = lathe([0, .1], [.09, .1], [.09, .1], [.1, .08], [.1, .08], [.1, -.08], [.1, -.08], [0, -.08]).translate(0, y, 0), stud = new THREE.BoxGeometry(.1, .09, .2).translate(0, y - spring, .1);
  await breath?.(); const all = [-x, x].flatMap(a => [foot, pole, boss, stud].map(g => g.clone().translate(a, 0, z - .3))); await breath?.(); return joined(...all);
}
