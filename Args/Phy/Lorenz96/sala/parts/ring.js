// The ring: turned brass standing in the slate, the hole where the clock is wound. Through it one sees the other side of the dial, and walks in:
// the same place, another world. Position, step and gaze stay as they are; what is drawn, and what stops the feet, changes.
import * as THREE from 'three';
import { turned } from './matter.js';
import { Hole } from './o_hole.js';
import { BOARD, DISC } from './o_places.js';
import { RING, daylit, light } from './o_light.js';
import { breath, rest } from '../js/level.js';

const { hole, out, high } = RING, FAR = 5, NEAR = 8, PIECES = 35; // from how many metres the key E still works; from how many, with the ring in sight, one stands before it; how many pieces the other side is made of (for the hand on the glass)

// as thick as a hand: a chamfer towards the light, two grooves, a rounded edge outside
const HALF = [[0, 0], [0, .04], [0, .04], [.03, .068], [.03, .068], [.075, .072], [.075, .072], [.08, .06], [.092, .06], [.097, .074], [.097, .074], [.125, .074], [.155, .07], [.19, .048], [.206, .02], [out - hole, 0]].map(([r, a]) => [hole + r, a]);
function shape() {
  const g = turned([...HALF, ...HALF.slice(1, -1).reverse().map(([r, a]) => [r, -a]), HALF[0]], 180).rotateX(Math.PI / 2).translate(0, high, 0), { uv } = g.attributes;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getY(i) * .8, uv.getX(i) * 9); return g; // the scratches of the lathe go round
}

export class Ring extends THREE.Group {
  constructor(m, room) {
    super(); const { x, z, yaw } = room.plan.portal; this.position.set(x, 0, z); this.rotation.y = -yaw * Math.PI / 180; this.updateMatrixWorld(); light.uRoom.value.copy(this.matrixWorld).invert();
    Object.assign(this, { room, inside: false, there: null, last: null, glide: null, lost: 0, done: 0, hole: new Hole(room.renderer, this.matrixWorld, hole, high) });
    this.add(new THREE.Mesh(shape(), m.ring)); this.posts = [-1, 1].map(s => ({ ...this.place(s * 1.15, 0), r: .35 })); room.renderer.info.autoReset = false; // one frame, up to three pictures
    const { walker } = room, { keep } = walker; walker.keep = (x, z) => this.there ? keep(x, z) : this.shut(walker, keep(x, z));
  }
  // from the measures of the ring to those of the hall, and back
  place(x, z) { const v = new THREE.Vector3(x, 0, z).applyMatrix4(this.matrixWorld); return { x: v.x, z: v.z }; }
  from(v) { return v.clone().applyMatrix4(light.uRoom.value); }

  // The other place is asked for while the hall is still dark, and built as soon as the hall is lit, by itself: nobody has to come near. If the connection is gone it is tried again
  // kb: its stone, the rest comes in any case; when the place is built the stone is a step of its own
  finer = { kb: [36, 121], once: true, load: async () => { await this.load(); if (!this.there) throw Error('the other side'); } };
  ask() { if (!this.asked) (this.asked = Promise.all([import('./behind.js').then(m => ({ ...m, pictures: m.Behind.ask() })), this.room.runs.more()])).catch(() => { }); return this.asked; }
  load() { return this.coming ||= this.bring().catch(e => { console.warn('The other side did not arrive.', e); this.asked = null; this.done = 0; this.lost++; setTimeout(() => this.coming = null, 5000); }); }
  async bring() {
    const { room } = this, [{ Behind, POSTS, within, pictures }] = await this.ask(); if (this.lost) await pictures; await rest(); room.about(); await rest(); const there = new Behind(room.runs, room), some = n => this.done = Math.min(1, this.done + n / 3 / PIECES); await rest();
    // the graphics card translates the materials while the shapes are being made, two at a time: all together they would keep it from the pictures of the hall
    const lanes = [0, 1].map(() => Promise.resolve()), known = new Set(); let turn = 0; const learn = o => { const old = known.has(o.material); known.add(o.material); some(1); turn ^= 1; lanes[turn] = lanes[turn].then(() => old || rest()).then(() => room.renderer.compileAsync(o, room.camera, there.scene)).then(() => some(1)); lanes[turn].catch(() => { }); };
    await there.build(() => this.children[0].geometry, room.phone ? 512 : 1024, pictures, learn); this.finer.kb = [0, 0]; there.group.matrix.copy(this.matrixWorld);
    const keep = (x, z) => { const p = this.from(new THREE.Vector3(x, 0, z)), { x: a, z: b } = this.place(...within(p.x, p.z)); return [a, b]; };
    this.body = { ground: () => 0, keep, roof: 10, posts: [...POSTS.map(p => ({ ...this.place(p.x, p.z), r: p.r })), ...this.posts] };
    await rest(); there.update(room.clock); await Promise.all(lanes); await rest(); for (const o of there.group.children) { this.hole.warm(there.scene, o, room.camera); some(1); await breath(); }
    Object.assign(this, { there, lost: 0, done: 1 }); this.finer.full = true;
  }

  // As long as the other side is not there the hole is closed by a glass (o_hole.js), and one stands before it. Over the ring one flies as always
  shut(walker, [x, z]) {
    const eye = light.uEye.value, p = this.from(new THREE.Vector3(x, 0, z)), o = this.from(new THREE.Vector3(walker.x, 0, walker.z));
    return Math.abs(p.x) < 1.25 && eye.y < high + out && (p.z * o.z < 0 || Math.abs(p.z) < .8 && Math.abs(p.z) < Math.abs(o.z)) ? [walker.x, walker.z] : [x, z];
  }
  missing() { return this.lost > 0 && !this.there && this.towards(); }

  // the same place, another world. body: what the feet meet in the world where one is not
  cross() { const { walker } = this.room, { ground, keep, roof, posts } = walker; Object.assign(walker, this.body); this.body = { ground, keep, roof, posts }; this.inside = !this.inside; }
  // through the ring by itself, from a few metres away; any step stops it
  enter() {
    const { walker, calm, camera } = this.room, p = this.from(camera.position), side = Math.sign(p.z) || 1, far = Math.hypot(p.x, p.z); if (!this.there || this.glide || Math.hypot(far, p.y - high) > FAR) return;
    const way = new THREE.CubicBezierCurve(...[[p.x, p.z], [p.x * .3, side * Math.max(1, Math.abs(p.z) * .55)], [0, side * .5], [0, -side * 1.6]].map(v => new THREE.Vector2(...v)));
    Object.assign(walker, { flying: false, v: [0, 0, 0] }); this.glide = { way, side, start: performance.now(), time: calm ? 0 : 1000 * Math.max(.7, (far + 1.6) / 3.2), air: walker.air };
  }
  glideOn() {
    const { glide: g, room: { walker } } = this; if (!g) return false; if (walker.stick || [...walker.keys].some(k => k !== 'KeyE')) { this.glide = null; return false; }
    const s = g.time ? Math.min(1, (performance.now() - g.start) / g.time) : 1, u = s * s * (3 - 2 * s), p = g.way.getPoint(u); if (p.y * g.side < 0) { g.side = -g.side; this.cross(); } if (s === 1) this.glide = null; // on the curve there is no doubt when, not even after a long pause
    Object.assign(walker, this.place(p.x, p.y), { air: g.air * Math.max(0, 1 - 2 * u) }); walker.place(); return true;
  }

  // once in every frame, after the steps of the visitor: did the eye go through the hole?
  update(dt) {
    const { camera, clock, beats } = this.room, led = this.glideOn(), o = led ? null : this.last, p = light.uEye.value.copy(camera.position).applyMatrix4(light.uRoom.value);
    if (o && this.there && o.z * p.z <= 0 && o.z !== p.z && o.distanceTo(p) < 2.5) { const at = o.lerp(p, o.z / (o.z - p.z)); if (Math.hypot(at.x, at.y - high) < hole) this.cross(); }
    this.last = p.clone(); this.there?.update(clock, this.inside || Math.hypot(p.x, p.z) < 16 && this.hole.inSight(camera), dt); this.hole.wait(this.done, !!this.there, this.room.calm ? 9 : dt); this.hear(beats, p);
  }
  draw() {
    const { renderer, scene, camera } = this.room, there = this.there?.scene, [here, other] = this.inside ? [there, scene] : [scene, there];
    renderer.info.reset(); renderer.render(here, camera); this.hole.draw(camera, light.uEye.value.z, other); if (this.room.whole) this.load(); // first the rest of the hall
  }
  towards() { const { x, z } = light.uEye.value, d = Math.hypot(x, z); return d < FAR || d < NEAR && this.hole.inSight(this.room.camera); }
  // which of the two is the visitor before, looking at it: the round glass, the leaderboard?
  before() { return Object.entries({ neighbours: DISC, first: BOARD }).find(([, { at }]) => this.sees(at))?.[0]; }
  sees([x, , z]) { const p = light.uEye.value, d = [x - p.x, z - p.z], a = this.room.walker.yaw - this.room.plan.portal.yaw * Math.PI / 180, l = Math.hypot(...d); return l < 13 && (d[0] * Math.sin(a) - d[1] * Math.cos(a)) / l > .9; }
  // does a ray from the eye end in the hall? Through the hole it goes over to the other world
  reaches({ ray }) { const o = this.from(ray.origin), d = ray.direction.clone().transformDirection(light.uRoom.value), t = -o.z / d.z; return this.inside === (t > 0 && Math.hypot(o.x + d.x * t, o.y + d.y * t - high) < hole); }
  // the beats of the hall go on, heard from the white room through the ring: the farther, the duller. In the hall they pass as they are
  hear(beats, p) {
    const c = beats.ctx; if (!c) return; const to = (gain, v) => gain.gain.setTargetAtTime(v, c.currentTime, .15);
    if (!beats.out) { const dull = c.createBiquadFilter(); dull.frequency.value = 420; [beats.out, this.near, this.far] = [1, 1, 0].map(v => new GainNode(c, { gain: v })); beats.out.connect(this.near).connect(beats.air); beats.out.connect(dull).connect(this.far).connect(beats.air); }
    const away = this.inside ? Math.min(1, Math.round(Math.hypot(p.x, p.z) * 2) / 12) : 0; if (away !== this.away) { this.away = away; to(this.near, 1 - away); to(this.far, .6 * away); }
  }

  // its daylight on what stands or lies near it in the hall
  shine(things, but = []) { // each material once: a thing can be lit as soon as it is made
    const near = new THREE.Box3(new THREE.Vector3(-3, -.2, -3), new THREE.Vector3(3, .3, 14)), done = this.shone ||= new Set(but), box = new THREE.Box3();
    for (const thing of things) { thing.updateMatrixWorld(); thing.traverse(o => { if (o.isMesh && o.material.isMeshStandardMaterial && !done.has(o.material) && box.setFromObject(o).applyMatrix4(light.uRoom.value).intersectsBox(near)) { done.add(o.material); daylit(o.material); } }); }
  }
}
