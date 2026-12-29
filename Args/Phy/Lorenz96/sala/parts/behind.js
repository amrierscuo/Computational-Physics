// The other side of the dial: a white vault in the shade, a floor of stone, the window with its hands, two balance wheels, and the way back.
import * as THREE from 'three';
import { DIAL, HANDS, WHEEL, light, turn } from './o_light.js';
import { ROOM, looks } from './o_look.js';
import { arms, figures, frame, ironPicture, names, panes } from './o_dial.js';
import { COILS, springs, stands, twoStarts, wheels, wound } from './o_balance.js';
import { clamp, smooth } from '../js/data.js';
import { loadPanels } from '../js/panels.js';
import { letters } from './o_ink.js';
import { BOARD, aside } from './o_places.js';
import { Deviation, butterfly } from './o_deviation.js';
import { Writing, scales, sheets } from './o_boards.js';
import * as map from './o_plan.js';
import { brass, hoop, iron, pen, plates } from './o_stands.js';
import { listeners } from '../words.js';
import { breath, level } from '../js/level.js';

const { wide, back } = ROOM, { r, high, wall, glass } = DIAL, TURN = 2 * Math.PI;
// the stone, opened away from the main thread
const stone = async full => { const r = await fetch(new URL(`../tex/o_stone${full ? '' : '_half'}.webp`, import.meta.url)); if (!r.ok) throw Error('o_stone ' + r.status); return createImageBitmap(await r.blob()); };

// for the body of the visitor
export const POSTS = [-1, 1].map(s => ({ x: s * WHEEL.x, z: WHEEL.z - .15, r: WHEEL.r })); // nobody walks through a wheel
export const within = (...at) => { const [x, z] = aside(...at, light.uEye.value.y); return [clamp(x, .6 - wide, wide - .6), clamp(z, wall + .7, back - .6)]; };

export class Behind {
  // what has to come through the network; the building can begin before
  static ask() { const fine = level.full, all = Promise.all([stone(fine), loadPanels()]).then(([rock, panels]) => ({ fine, rock, panels })); all.catch(() => { }); return all; }
  constructor(runs, { phone, still }) {
    Object.assign(this, { runs, phone, still, map });
    this.scene = new THREE.Scene(); this.group = new THREE.Group(); this.group.matrixAutoUpdate = false; this.scene.add(this.group);
    this.looks = looks(COILS); this.angles = twoStarts(); this.stops = HANDS.map(h => runs.leaves(h.run));
  }

  // step(object or nothing): a piece more is done
  async build(ringShape, size, asked, step) {
    const { looks } = this, { uStone } = looks.uniforms;
    const floor = () => new THREE.PlaneGeometry(2 * wide, back - wall).rotateX(-Math.PI / 2).translate(0, 0, (back + wall) / 2);
    const pieces = [[shell, 'plaster'], [floor, 'floor'], [() => new THREE.CircleGeometry(r, 96).translate(0, high, glass), 'milk'], [frame, 'black'], [figures, 'black'], [stands, 'black'], [arms, 'arms'], [panes, 'glass'], [wheels, 'wheels'], [springs, 'springs'], [ringShape, 'ring']];
    for (const [shape, look] of pieces) { const o = new THREE.Mesh(await shape(breath), looks[look]); o.frustumCulled = false; this.group.add(o); step(o); await breath(); }
    light.uIron.value = ironPicture(size); await breath(); looks.uniforms.uNames.value = await names(size, breath);
    const signs = await letters(size, breath), { fine, rock, panels } = await asked, floors = uStone.value = Object.assign(new THREE.Texture(rock), { needsUpdate: true, format: THREE.RedFormat, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, anisotropy: 8 }); // grey, as all the pictures here: one channel is enough
    // the butterfly and what is written
    const add = o => { o.frustumCulled = false; this.group.add(o); step(o); return breath(); }; looks.uniforms.uSigns.value = signs;
    for (const [shape, look] of [[plates, 'plates'], [hoop, 'brass'], [brass, 'brass'], [iron, 'black'], [pen, 'pen']]) await add(new THREE.Mesh(await shape(breath), looks[look]));
    for await (const g of butterfly(this.phone ? 2400 : 3600, breath)) await add(new THREE.Mesh(g, looks.wires));
    this.deviation = new Deviation(looks.wires); for (const s of this.deviation.steps) { s(); await breath(); } for (const m of this.deviation.meshes) await add(m);
    const writing = new Writing(this.runs, panels, signs.signs, looks.ink); await breath(); for (const s of writing.steps) { s(); await breath(); } this.writing = writing; for (const m of this.writing.meshes) await add(m); listeners.add(() => this.writing.speak());
    level.steps.splice(1, 0, { kb: [36, 121], full: fine, load: async full => { const i = await stone(full); return r => { floors.dispose(); floors.image.close(); floors.image = i; floors.needsUpdate = true; r.initTexture(floors); }; } });
    return this;
  }

  // near: does anybody look at it? From the far side of the hall only the light is kept right
  update(clock, near = true, dt = null) {
    HANDS.forEach((h, k) => { const a = TURN * turn(clock, this.stops[k]); light.uHand.value[k].set(Math.cos(a), Math.sin(a)); }); // from behind, clockwise is the other way round
    this.angles.forEach((all, j) => { const a = -wound(all, clock); light.uWheel.value[j].set(Math.cos(a), Math.sin(a)); this.looks.uniforms.uCoil.value.setComponent(j, a); });
    this.looks.uniforms.uFog.value.set(clock.total * .004, clock.total * .0013); if (!this.writing || !near) return;
    const { writing, deviation, looks: { uniforms: u } } = this, now = deviation.update(clock, writing.leaders(deviation.rounds.at(clock).n)); if (this.still) dt = null;
    writing.update(clock, now, dt); writing.rows.forEach((r, k) => { const i = Math.min(2, Math.floor(r)); u.uRow.value[k].set(BOARD.rows[i] + (BOARD.rows[i + 1] - BOARD.rows[i]) * (r - i), writing.lane[k]); });
    u.uNow.value.set(clock.mark, clock.light); (this.step ||= new THREE.Matrix4()).makeTranslation(scales.dayAt(clock.t * (1 - smooth(clock.back))), 0, 0); u.uPen.value.copy(sheets.apart.m).multiply(this.step);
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
