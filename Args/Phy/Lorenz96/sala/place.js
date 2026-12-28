// Inside a tall clock, at night: one lamp, one pendulum, three crown wheels. Through the open corner one walks onto the comb of time, through the brass ring to the other side of the dial.
import { openRoom, THREE } from './js/room.js';
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js';
import { smooth } from './js/data.js';
import { grains, pixel } from './js/threads.js';
import { matter, arrived } from './parts/matter.js';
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
import { Plan } from './parts/plan.js';
import { Tour } from './parts/walk.js';

const HANG = [0, 17.35, -8], LAMP = [0, 1.35, -12], BEAM = [1.55, .75, .55]; // the pivot of the pendulum; right behind the bob, the lamp; the beam: how high above the pivot, half its height and depth
const PACES = [1, 1.5, 2, 2.5, 3, 3.5, 4], NIGHT = .12;                       // seconds for one unit; how much of the day in the picture of the hall is left on the metals
const plain = color => new THREE.MeshBasicMaterial({ color }), bob = new THREE.Vector3(), feet = { x: HANG[0], z: HANG[2], r: 0 }; // feet: the pendulum, for who walks into it
let M, sky, land, pend, lamp, eye, dial, comb, arcs, above, night, ring, odd = false, goal = 0; // eye: for whom the bob hides the lamp.  goal: the length the bob is gliding to, 0 when it stays where it is

// what things are made of, and the picture of the hall that metals mirror
const made = o => { if (M) return M; M = matter(o); if (o.drawn) (sky = new RGBELoader().loadAsync(new URL('tex/hall.hdr', import.meta.url).href)).catch(() => { }); return M; };
const aim = clock => goal ? secondsOf(goal) : clock.seconds, go = seconds => { if (seconds) goal = lengthOf(seconds); };

openRoom({
  seconds: 4, about: ({ clock }) => ({ length: lengthOf(clock.seconds) }), map: Plan, tour: Tour,
  plan: o => ({
    pendulum: HANG, lamp: LAMP, startTall: { x: 0, z: 12, yaw: 0, pitch: 11 },
    crowns: [{ run: 'physical', x: -7, z: -20, truth: { geometry: truthAlone() } }, { run: 'mlp_next', x: 7, z: -20, copy: { material: made(o).orange } }, { run: 'cnn_tendency', x: -15, z: 13, copy: { material: made(o).violet } }],
  }),
  crowns: o => ({ truth: { geometry: truth(), material: made(o).blue }, copy: { geometry: copy() } }),
  land: o => ({ material: made(o).landing, fine: o.phone ? 4 : 8, glow: { color: BLUE, strength: 2 } }),
  butterfly: { y: 22, z: -2.4, shapeLook: plain(0xffffff), ball: { geometry: new THREE.SphereGeometry(.07, 20, 14), material: plain(0xfff0d8) }, drop: grains({ size: .045, color: 0xe09a48, opacity: .55, blending: THREE.AdditiveBlending }) },
  body: { keep: keep(() => land) },
  sound: { tic: 'b_cupo_tic.wav', tac: 'b_cupo_tac.wav', copyTic: 'b_tic.wav', copyTac: 'b_tac.wav' },

  async build(room) {
    const { scene, renderer, phone, crowns, walker } = room; land = room.land;
    softShadows(phone ? 6 : 16, phone ? 12 : 36); lampLight({ pivot: HANG, ball: BALL, beam: BEAM, box: BOX }); // before any material is compiled
    renderer.toneMapping = THREE.ACESFilmicToneMapping; Object.assign(renderer.shadowMap, { enabled: true, type: THREE.PCFSoftShadowMap, autoUpdate: !phone || room.still });
    scene.background = new THREE.Color(0x030201); scene.fog = new THREE.FogExp2(0x030201, .006);
    const [seen, wheels] = await Promise.all([sky, crownWheels(M, crowns)]); seen.mapping = THREE.EquirectangularReflectionMapping; scene.environment = seen; for (const m of Object.values(M)) if (m.isMaterial) m.envMapIntensity *= NIGHT;

    lamp = new Lamp({ power: 112, decay: 1.2, size: phone ? 512 : 1024 }); lamp.position.set(...LAMP); eye = { y: walker.eye, z: innerWidth < innerHeight ? 12 : 0 };
    pend = new Pendulum(M, ...HANG); dial = new Dial(M);
    comb = new Comb(land, room.runs, M.comb, phone ? { sizes: [[2], [8, 16], [16, 4]] } : {}); land.mesh.geometry.setDrawRange(0, land.apron); land.mesh.castShadow = false; // of the ground only the landing is drawn, the rest is the comb
    crowns.update(room.clock); arcs = room.arcs = new Arcs(crowns, pixel);
    above = new Above(room.butterfly, { lamp, near: [M.wood, M.steel, M.brass] }); night = new Night(room.plan.land.heading); comb.u.uFar.value.copy(night.far);
    scene.add(theCase(M, GLASS, phone), wheels, pend, hanger(M, ...HANG), scale(M, 0, 0, HANG[2]), dial, comb, arcs, above, night, lamp, new THREE.HemisphereLight(0xc4bfb4, 0x3a2c1e, .09));

    ring = new Ring(M, room); scene.add(ring); ring.shine(scene, [M.plate, M.well, M.below, M.belowSteel, M.wood]);                                       // its daylight falls on what is already there; not under the glass, not as far as the walls
    walker.posts = [...crowns.posts(.1), feet, { x: LAMP[0], z: LAMP[2], r: .6 }, ...ring.posts];
    Object.assign(room, { pend, lamp, dial, comb, above, ring, M }); room.pictures = await arrived(); if (room.still) await ring.load();
  },

  late: ({ phone }) => [comb, land, ring, ...phone ? [] : [dial]], // not in sight from the door; with a phone one stands farther back, and sees the well in the floor

  // the bob glides to its new place, and the pace of the clock is always the one of its length
  keys: { KeyE: () => ring.enter(), BracketLeft: ({ clock }) => go(PACES.find(s => s > aim(clock) + .01)), BracketRight: ({ clock }) => go(PACES.findLast(s => s < aim(clock) - .01)) },
  tap: (room, ray) => !ring.reaches(ray), // through the ring one looks at another world: nothing of this one is touched there
  // the bob, or the rod above it: a finger needs more room than a mouse, and the bob stays under it; for a mouse, which has the whole window but not the whole table, it goes three times as far
  grab({ camera, clock, off }, ray, { x, y, wide }) {
    if (!ring.reaches(ray)) return null;
    pend.bob.getWorldPosition(bob); const far = off(bob, x, y), metre = 2 * Math.tan(camera.fov * Math.PI / 360) * -bob.applyMatrix4(camera.matrixWorldInverse).z / innerHeight, gain = wide > 20 ? 1 : 3; let length = lengthOf(aim(clock));
    if (far > Math.max(.95 / metre, wide) && !ray.intersectObject(pend.reach).length) return null;
    return { move(dx, dy) { goal = length = Math.max(TOP, Math.min(LOW, length + dy * metre * gain)); }, drop() { } };
  },

  update({ clock, camera, renderer, runs, calm }, dt) {
    if (goal) { const now = lengthOf(clock.seconds), left = goal - now, there = Math.abs(left) < .002; clock.seconds = secondsOf(there ? goal : now + left * (1 - Math.exp(-3 * dt))); if (there) goal = 0; }
    pend.update(clock, camera); lamp.behind([0, HANG[1] - pend.length, HANG[2]], eye); dial.update(clock);
    const down = smooth((3.6 - HANG[1] + pend.length) / 1.2); Object.assign(feet, { r: .08 + .87 * down, x: HANG[0] + Math.sin(pend.rotation.z) * (HANG[1] - 1.2 + down * (pend.length - HANG[1] + 1.2)) }); // the bob, or only its rod when the bob hangs higher than a head
    for (const [run, metal] of [['mlp_next', M.orange], ['cnn_tendency', M.violet]]) metal.holds.value = holds(clock, runs.leaves(run)); comb.update(clock, camera); arcs.update(clock, renderer, calm); above.update(clock); night.update(camera);
    if (!renderer.shadowMap.autoUpdate) renderer.shadowMap.needsUpdate = odd = !odd; // a phone draws the shadows anew at every other frame
    ring.update(dt); // last: did this step go through it?
  },
  draw: () => ring.draw(),
});
