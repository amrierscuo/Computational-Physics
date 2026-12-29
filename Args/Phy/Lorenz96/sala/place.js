// Inside a tall clock, at night: one lamp, one pendulum, three crown wheels. Through the open corner one walks onto the comb of time, through the brass ring to the other side of the dial.
import { openRoom, THREE } from './js/room.js';
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js';
import { smooth } from './js/data.js';
import { breath, level, hall } from './js/level.js';
import { grains, pixel } from './js/threads.js';
import { matter, coming, finer } from './parts/matter.js';
import { softShadows, lampLight } from './parts/soft.js';
import { theCase, keep, BOX } from './parts/case.js';
import { Lamp, BALL } from './parts/lamp.js';
import { Pendulum, hanger, scale, lengthOf, secondsOf, LOW, TOP } from './parts/pendulum.js';
import { crownWheels, truth, truthAlone, copy, holds } from './parts/wheels.js';
import { Dial, GLASS } from './parts/dial.js';
import { Comb, Night, BLUE } from './parts/comb.js';
import { Arcs } from './parts/arcs.js';
import { Above } from './parts/above.js';
import { Ring } from './parts/ring.js';
import { daylit } from './parts/o_light.js';
import { Plan } from './parts/plan.js';
import { Tour } from './parts/walk.js';
import { meet } from './parts/engraved.js';

const HANG = [0, 17.35, -8], LAMP = [0, 1.35, -12], BEAM = [1.55, .75, .55]; // the pivot of the pendulum; right behind the bob, the lamp; the beam: how high above the pivot, half its height and depth
const PACES = [1, 1.5, 2, 2.5, 3, 3.5, 4], NIGHT = .12;                       // seconds for one unit; how much of the day in the picture of the hall is left on the metals
const plain = color => new THREE.MeshBasicMaterial({ color }), bob = new THREE.Vector3(), feet = { x: HANG[0], z: HANG[2], r: 0 }; // feet: the pendulum, for who walks into it
let M, sky, house, land, pend, lamp, eye, dial, comb, arcs, above, night, ring, odd = false, goal = 0; // eye: for whom the bob hides the lamp.  goal: the length the bob is gliding to, 0 when it stays where it is

// what things are made of, and the picture of the hall that metals mirror. At half size every point of it is given four times: with another measure all the metals would have to be translated again
const light = async full => {
  const t = await new RGBELoader().loadAsync(hall(full)); t.mapping = THREE.EquirectangularReflectionMapping; if (full) return t;
  const { data, width: w, height: h } = t.image, d = new data.constructor(4 * data.length); for (let y = 0, i = 0; y < 2 * h; y++) for (let x = 0; x < 2 * w; x++) for (let c = 0, a = 4 * ((y >> 1) * w + (x >> 1)); c < 4; c++) d[i++] = data[a + c];
  t.image = { data: d, width: 2 * w, height: 2 * h }; return t;
};
const made = o => { if (M) return M; M = matter(o); if (o.drawn) (sky = light(level.full)).catch(() => { }); return M; };
const aim = clock => goal ? secondsOf(goal) : clock.seconds, go = seconds => { if (seconds) goal = lengthOf(seconds); };

openRoom({
  seconds: 4, about: ({ clock }) => ({ length: lengthOf(clock.seconds) }), map: Plan, tour: Tour,
  plan: o => ({
    pendulum: HANG, lamp: LAMP, startTall: { x: 0, z: 12, yaw: 0, pitch: 11 },
    crowns: [{ run: 'physical', x: -7, z: -20, truth: { geometry: truthAlone() } }, { run: 'mlp_next', x: 7, z: -20, copy: { material: made(o).orange } }, { run: 'cnn_tendency', x: -15, z: 13, copy: { material: made(o).violet } }],
  }),
  crowns: o => ({ truth: { geometry: truth(), material: made(o).blue }, copy: { geometry: copy() } }),
  land: o => ({ later: true, material: made(o).landing, fine: o.phone ? 4 : 8, glow: { color: BLUE, strength: 2 } }),
  butterfly: { y: 22, z: -2.4, shapeLook: plain(0xffffff), ball: { geometry: new THREE.SphereGeometry(.07, 20, 14), material: plain(0xfff0d8) }, drop: grains({ size: .045, color: 0xe09a48, opacity: .55, blending: THREE.AdditiveBlending }) },
  body: { keep: keep(() => land) },
  sound: { tic: 'b_cupo_tic.wav', tac: 'b_cupo_tac.wav', copyTic: 'b_tic.wav', copyTac: 'b_tac.wav' },

  // before the first picture only what is seen in the dark: the lamp
  async build(room) {
    const { scene, renderer, phone, walker } = room; land = room.land;
    softShadows(phone ? 6 : 16, phone ? 12 : 36); lampLight({ pivot: HANG, ball: BALL, beam: BEAM, box: BOX }); // before any material is compiled
    renderer.toneMapping = THREE.ACESFilmicToneMapping; Object.assign(renderer.shadowMap, { enabled: true, type: THREE.PCFSoftShadowMap, autoUpdate: !phone || room.still });
    scene.background = new THREE.Color(0x030201); scene.fog = new THREE.FogExp2(0x030201, .006);
    scene.environment = await sky; for (const m of Object.values(M)) if (m.isMaterial) m.envMapIntensity *= NIGHT;

    const size = phone ? 512 : 1024; lamp = new Lamp({ power: 112, decay: 1.2, size: level.full ? size : size / 2 }); lamp.position.set(...LAMP); eye = { y: walker.eye, z: innerWidth < innerHeight ? 12 : 0 };
    pend = new Pendulum(M, ...HANG); above = new Above(room.butterfly, { lamp, near: [M.wood, M.steel, M.brass] }); night = new Night(room.plan.land.heading); daylit(M.steel); // the ring lights it, see below: before it is translated
    scene.remove(room.crowns, land, room.butterfly); scene.add(lamp, new THREE.HemisphereLight(0xc4bfb4, 0x3a2c1e, .09)); Object.assign(room, { pend, lamp, above, M, pictures: coming });
    // what can be finer, in the order in which it grows; the ring comes before them all, the last, how many pixels, is of the room itself
    const { shadow } = lamp.light, shades = { kb: [0, 0], load: async full => () => { shadow.mapSize.setScalar(full ? size : size / 2); shadow.map?.dispose(); shadow.map = null; } };
    const sun = { kb: [27, 107], load: async full => { const t = await light(full); return () => { const old = scene.environment; scene.environment = t; old.dispose(); }; } };
    level.steps.unshift(...[...finer, sun, shades].map(s => Object.assign(s, { full: level.full })));
  },

  // the rest comes while the eye still gets used to it, a small piece for each picture
  async late(room, bring) {
    await bring(pend); await bring(lamp.plate); const { phone, crowns, walker } = room, own = [M.steel, M.plate, M.well, M.below, M.belowSteel, M.wood];
    ring = new Ring(M, room); const show = o => { ring.shine([o], own); return bring(o); }; // its daylight falls on what stands near it; not under the glass, not as far as the walls
    // each thing is given to the graphics card as soon as it is made, the slow oak and slate before all
    await show(room.walls = house = theCase(M, GLASS, phone)); await show(await crownWheels(M, crowns, breath)); await land.raise(breath); dial = await new Dial().build(M, breath); await show(dial);
    comb = new Comb(land, room.runs, M.comb, phone ? { sizes: [[2], [8, 16], [16, 4]] } : {}); land.mesh.geometry.setIndex(new THREE.BufferAttribute(land.mesh.geometry.index.array.slice(0, land.apron), 1)); land.mesh.castShadow = false; // of the ground only the landing is drawn, the rest is the comb
    await breath(); crowns.update(room.clock); arcs = room.arcs = new Arcs(crowns, pixel);
    comb.u.uFar.value.copy(night.far);
    walker.posts = [...crowns.posts(.1), feet, { x: LAMP[0], z: LAMP[2], r: .6 }, ...ring.posts];
    Object.assign(room, { dial, comb, ring }); room.about(); level.steps.unshift(Object.assign(ring.finer, { full: level.full })); if (room.still) { await ring.load(); ring.hole.wait(1, true, 9); } else ring.ask(); for (const s of [ring.hole.scene, ring.hole.glass]) await room.renderer.compileAsync(s, room.camera); for (const o of [hanger(M, ...HANG), scale(M, 0, 0, HANG[2]), comb, arcs, crowns, land, room.butterfly, above, night, ring]) await show(o); if (!room.still) await meet(breath);
  },

  // the bob glides to its new place, and the pace of the clock is always the one of its length
  keys: { KeyE: () => ring?.enter(), BracketLeft: ({ clock }) => go(PACES.find(s => s > aim(clock) + .01)), BracketRight: ({ clock }) => go(PACES.findLast(s => s < aim(clock) - .01)) },
  tap: (room, ray) => !!ring && !ring.reaches(ray), // through the ring one looks at another world: nothing of this one is touched there
  // the bob, or the rod above it: a finger needs more room than a mouse, and the bob stays under it; for a mouse, which has the whole window but not the whole table, it goes three times as far
  grab({ camera, clock, off }, ray, { x, y, wide }) {
    if (!ring?.reaches(ray)) return null;
    pend.bob.getWorldPosition(bob); const far = off(bob, x, y), metre = 2 * Math.tan(camera.fov * Math.PI / 360) * -bob.applyMatrix4(camera.matrixWorldInverse).z / innerHeight, gain = wide > 20 ? 1 : 3; let length = lengthOf(aim(clock));
    if (far > Math.max(.95 / metre, wide) && !ray.intersectObject(pend.reach).length) return null;
    return { move(dx, dy) { goal = length = Math.max(TOP, Math.min(LOW, length + dy * metre * gain)); }, drop() { } };
  },

  update({ clock, camera, renderer, runs, calm }, dt) {
    if (goal) { const now = lengthOf(clock.seconds), left = goal - now, there = Math.abs(left) < .002; clock.seconds = secondsOf(there ? goal : now + left * (1 - Math.exp(-3 * dt))); if (there) goal = 0; }
    pend.update(clock, camera); lamp.behind([0, HANG[1] - pend.length, HANG[2]], eye); dial?.update(clock);
    const down = smooth((3.6 - HANG[1] + pend.length) / 1.2); Object.assign(feet, { r: .08 + .87 * down, x: HANG[0] + Math.sin(pend.rotation.z) * (HANG[1] - 1.2 + down * (pend.length - HANG[1] + 1.2)) }); // the bob, or only its rod when the bob hangs higher than a head
    for (const [run, metal] of [['mlp_next', M.orange], ['cnn_tendency', M.violet]]) metal.holds.value = holds(clock, runs.leaves(run)); comb?.update(clock, camera); arcs?.update(clock, renderer, calm); above.update(clock); night.update(camera);
    if (!renderer.shadowMap.autoUpdate) renderer.shadowMap.needsUpdate = (odd = !odd) || !lamp.light.shadow.map; // a phone draws the shadows anew at every other frame
    ring?.update(dt); // last: did this step go through it?
  },
  draw: ({ renderer, scene, camera }) => ring?.parent && ring.visible ? ring.draw() : renderer.render(scene, camera),
});
