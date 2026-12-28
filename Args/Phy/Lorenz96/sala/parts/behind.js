// The other side of the dial: a white vault, a floor of pale stone, the window with its hands, two balance wheels, and the way back.
import * as THREE from 'three';
import { DIAL, HANDS, WHEEL, light, turn } from './o_light.js';
import { ROOM, looks } from './o_look.js';
import { arms, figures, frame, ironPicture, panes } from './o_dial.js';
import { COILS, springs, stands, twoStarts, wheels, wound } from './o_balance.js';
import { wip } from './wip.js';
import { clamp } from '../js/data.js';

const { wide, back } = ROOM, { r, high, wall, glass } = DIAL, TURN = 2 * Math.PI;
const rest = () => new Promise(r => setTimeout(r)); // lets the hall draw a picture between one piece and the next

// for the body of the visitor
export const POSTS = [-1, 1].map(s => ({ x: s * WHEEL.x, z: WHEEL.z - .15, r: .62 }));
export const within = (x, z) => [clamp(x, .6 - wide, wide - .6), clamp(z, wall + .7, back - .6)];

export class Behind {
  constructor(runs) {
    this.scene = new THREE.Scene(); this.group = new THREE.Group(); this.group.matrixAutoUpdate = false; this.scene.add(this.group);
    this.looks = looks(COILS); this.angles = twoStarts(); this.stops = HANDS.map(h => runs.leaves(h.run));
  }

  async build(ringShape, size) {
    const { looks } = this, { uStone } = looks.uniforms;
    const floor = () => new THREE.PlaneGeometry(2 * wide, back - wall).rotateX(-Math.PI / 2).translate(0, 0, (back + wall) / 2);
    const pieces = [[shell, 'plaster'], [floor, 'floor'], [() => new THREE.CircleGeometry(r, 96).translate(0, high, glass), 'milk'], [frame, 'black'], [figures, 'black'], [stands, 'black'], [arms, 'arms'], [panes, 'glass'], [wheels, 'wheels'], [springs, 'springs'], [ringShape, 'ring']];
    for (const [shape, look] of pieces) { const o = new THREE.Mesh(shape(), looks[look]); o.frustumCulled = false; this.group.add(o); await rest(); }
    const mark = await wip({ wide: 14, tall: 8.4, at: [0, 4.7, back - .02], facing: Math.PI }); mark.frustumCulled = false; this.group.add(mark); // the wall behind the ring is still bare
    light.uIron.value = ironPicture(size); uStone.value = await new THREE.TextureLoader().loadAsync(new URL('../tex/o_stone.webp', import.meta.url).href);
    Object.assign(uStone.value, { wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, anisotropy: 8 }); return this;
  }

  update(clock) {
    HANDS.forEach((h, k) => { const a = TURN * turn(clock, this.stops[k]); light.uHand.value[k].set(Math.cos(a), Math.sin(a)); }); // from behind, clockwise is the other way round
    this.angles.forEach((all, j) => { const a = -wound(all, clock); light.uWheel.value[j].set(Math.cos(a), Math.sin(a)); this.looks.uniforms.uCoil.value.setComponent(j, a); });
    this.looks.uniforms.uFog.value.set(clock.total * .004, clock.total * .0013);
  }
}

// the plaster: two walls and the vault they grow into, the wall of the window with its deep round opening, the wall behind the ring
function shell() {
  const points = [], normals = [], half = 48;
  const quad = (a, b, c, d, na, nb) => { points.push(...a, ...b, ...c, ...a, ...c, ...d); normals.push(...na, ...nb, ...nb, ...na, ...nb, ...na); };
  const round = [...Array(half + 1)].map((_, i) => i / half * Math.PI), arch = [[wide, 0], ...round.map(a => [wide * Math.cos(a), high + wide * Math.sin(a)]), [-wide, 0]];
  const inwards = ([x, y]) => { const v = [-x, -Math.max(0, y - high)], l = Math.hypot(...v); return [v[0] / l, v[1] / l, 0]; };
  for (let i = 0; i + 1 < arch.length; i++) { const [a, b] = [arch[i], arch[i + 1]]; quad([...a, wall], [...a, back], [...b, back], [...b, wall], inwards(a), inwards(b)); }
  for (let i = 0; i < 2 * half; i++) {
    const [a, b] = [i, i + 1].map(k => [Math.cos(k / half * Math.PI), Math.sin(k / half * Math.PI)]), at = ([x, y], z) => [r * x, high + r * y, z], n = ([x, y]) => [-x, -y, 0];
    quad(at(a, glass), at(a, wall), at(b, wall), at(b, glass), n(a), n(b));
  }
  const flat = (hole, z, n) => {
    const s = new THREE.Shape(arch.map(v => new THREE.Vector2(...v))); if (hole) s.holes.push(new THREE.Path().absarc(0, high, r, 0, TURN, true));
    const g = new THREE.ShapeGeometry(s, half).toNonIndexed().attributes.position;
    for (let i = 0; i < g.count; i += 3) for (const k of n > 0 ? [0, 1, 2] : [0, 2, 1]) { points.push(g.getX(i + k), g.getY(i + k), z); normals.push(0, 0, n); }
  };
  flat(true, wall, 1); flat(false, back, -1);
  return new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(points, 3)).setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
}
